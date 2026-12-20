"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ChevronLeft,
  Gift,
  Loader2,
  RotateCcw,
  Scissors,
  Settings2,
  Sparkles,
} from "lucide-react";
import { ClientAvatar } from "@/components/admin/client-avatar";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { AnimatedNumber } from "@/components/admin/animated-number";
import { staggerIndex } from "@/lib/motion";
import { tick } from "@/lib/gestures";
import { cn } from "@/lib/utils";
import { loyaltyEarn, loyaltyRedeem } from "@/lib/loyalty/actions";
import { ReviewAsk, ReviewAskSetup, type ReviewAskData } from "./review-ask";
import { LevelBadge, LevelPill } from "@/components/club/level-badge";
import type { ClubStatus, LevelDef } from "@/lib/club/levels";

export type { ReviewAskData };
import type {
  ClientRow,
  LoyaltyRewardRow,
  LoyaltyServiceRow,
  LoyaltyTransactionRow,
} from "@/types/database.types";

type Mode = "earn" | "redeem";
type UnitOption = { id: string; name: string };

/**
 * Tempo para desfazer um lançamento (ms).
 *
 * O lançamento só vai para a base depois disto. É a forma de ter "desfazer"
 * sem apagar nada: tocar no serviço errado ao balcão acontece, e o barbeiro
 * não tem permissão para ajustes. Se a app fechar ou o ecrã mudar antes do
 * fim, o lançamento é enviado logo — nunca se perde.
 */
const UNDO_MS = 4000;

type PendingEarn = {
  clientId: string;
  unitId: string;
  serviceId: string;
  name: string;
  pts: number;
  timer: number;
  toastId: string | number;
};

const shortDate = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  day: "numeric",
  month: "short",
});

export function OperacaoCliente({
  client,
  unitId,
  units,
  canConfigure,
  balance,
  transactions,
  services,
  rewards,
  review,
  canSetReviewLink,
  club,
}: {
  client: ClientRow;
  unitId: string;
  units: UnitOption[];
  canConfigure: boolean;
  balance: number;
  transactions: LoyaltyTransactionRow[];
  services: LoyaltyServiceRow[];
  rewards: LoyaltyRewardRow[];
  review: ReviewAskData | null;
  canSetReviewLink: boolean;
  /** Nível do Club, contado em todas as unidades. */
  club: ClubStatus;
}) {
  const router = useRouter();
  const [reviewOpen, setReviewOpen] = useState(false);
  /** O pedido de avaliação abriu sozinho depois de um lançamento. */
  const [reviewAfterEarn, setReviewAfterEarn] = useState(false);
  const reviewAutoOpened = useRef(false);
  const pathname = usePathname();
  const [mode, setMode] = useState<Mode>("earn");
  const [pending, startTransition] = useTransition();
  /** Botão com pedido ao servidor em curso (spinner só nesse). */
  const [busyId, setBusyId] = useState<string | null>(null);
  /** Botão que acabou de confirmar (check verde por um instante). */
  const [doneId, setDoneId] = useState<string | null>(null);
  /** Lançamento à espera do fim do tempo de desfazer. */
  const [graceId, setGraceId] = useState<string | null>(null);
  const [toRedeem, setToRedeem] = useState<LoyaltyRewardRow | null>(null);

  // Saldo optimista: o número sobe no toque, não quando o servidor responde.
  const [optimistic, setOptimistic] = useState(0);
  const pendingRef = useRef<PendingEarn | null>(null);
  const toastSeq = useRef(0);
  /** Pontos já confirmados que o `balance` do servidor ainda não inclui. */
  const awaitingRef = useRef(0);

  // Chegou saldo novo do servidor: o que estava à espera dele deixa de ser
  // optimista. Layout effect para não pintar um frame com os pontos a dobrar.
  useLayoutEffect(() => {
    if (awaitingRef.current) {
      const confirmed = awaitingRef.current;
      awaitingRef.current = 0;
      setOptimistic((o) => o - confirmed);
    }
  }, [balance]);

  // O Club conta uma visita por dia. O estado com que o ecrã abriu diz se a
  // de hoje já contou; o primeiro lançamento confirmado desta visita pode
  // fazer o cliente subir de nível — e o barbeiro dá-lhe os parabéns na hora.
  const clubAtOpen = useRef(club);
  const visitCounted = useRef(club.visitedToday);
  const [levelUp, setLevelUp] = useState<LevelDef | null>(null);
  const shownLevel = levelUp ?? club.level;

  const shownBalance = balance + optimistic;
  const unitName = units.find((u) => u.id === unitId)?.name ?? "Of Brothers";

  const flashDone = useCallback((id: string) => {
    setDoneId(id);
    window.setTimeout(() => setDoneId((d) => (d === id ? null : d)), 1600);
  }, []);

  /** Envia o lançamento à base. Usa só o que vem em `p` — nunca props. */
  const commit = useCallback(
    (p: PendingEarn) => {
      window.clearTimeout(p.timer);
      if (pendingRef.current === p) pendingRef.current = null;
      setGraceId((g) => (g === p.serviceId ? null : g));
      setBusyId(p.serviceId);
      // A action devolve o erro em vez de o lançar: exceções de Server
      // Actions são redigidas em produção e o motivo real ficava escondido.
      loyaltyEarn(p.clientId, p.unitId, p.serviceId)
        .then((res) => {
          if (!res.ok) {
            setOptimistic((o) => o - p.pts);
            toast.error(res.error, { id: p.toastId });
            return;
          }
          awaitingRef.current += p.pts;
          flashDone(p.serviceId);
          if (!visitCounted.current) {
            visitCounted.current = true;
            const before = clubAtOpen.current;
            if (before.next && before.visitsYear + 1 >= before.next.level.minVisits) {
              setLevelUp(before.next.level);
              tick(20);
            }
          }
          // Uma vez por visita: depois do serviço é a altura de pedir a avaliação.
          if (!reviewAutoOpened.current) {
            reviewAutoOpened.current = true;
            setReviewAfterEarn(true);
            setReviewOpen(true);
          }
          toast.success(`+${p.pts} pts · ${p.name}`, {
            id: p.toastId,
            description: "Lançado no cartão.",
            action: undefined,
            duration: 2500,
          });
          startTransition(() => router.refresh());
        })
        .catch((err) => {
          setOptimistic((o) => o - p.pts);
          toast.error(err instanceof Error ? err.message : "Falhou.", { id: p.toastId });
        })
        .finally(() => setBusyId((b) => (b === p.serviceId ? null : b)));
    },
    [flashDone, router],
  );

  /** Desfaz o lançamento pendente: nada chegou a ir para a base. */
  const undo = useCallback(() => {
    const p = pendingRef.current;
    if (!p) return;
    window.clearTimeout(p.timer);
    pendingRef.current = null;
    setGraceId(null);
    setOptimistic((o) => o - p.pts);
    tick(10);
    toast(`Cancelado: ${p.name}`, {
      id: p.toastId,
      description: "Nada foi lançado.",
      action: undefined,
      duration: 2000,
    });
  }, []);

  // Sair do ecrã, mudar de app ou bloquear o telemóvel durante o tempo de
  // desfazer: envia já, para o lançamento nunca ficar perdido.
  useEffect(() => {
    const flush = () => {
      if (pendingRef.current) commit(pendingRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [commit]);

  function earn(service: LoyaltyServiceRow) {
    // Tocar outra vez no mesmo serviço durante o tempo de desfazer = desfazer.
    if (pendingRef.current?.serviceId === service.id) return undo();
    if (busyId) return;
    // Outro serviço pendente: confirma-o já e começa o novo.
    if (pendingRef.current) commit(pendingRef.current);

    tick(8);
    const toastId = `earn-${service.id}-${++toastSeq.current}`;
    const p: PendingEarn = {
      clientId: client.id,
      unitId,
      serviceId: service.id,
      name: service.name,
      pts: service.points_value,
      timer: 0,
      toastId,
    };
    p.timer = window.setTimeout(() => commit(p), UNDO_MS);
    pendingRef.current = p;
    setGraceId(service.id);
    setOptimistic((o) => o + p.pts);
    // Sem toast nesta fase: o próprio botão diz "A lançar… toque para
    // desfazer" e mostra o tempo a esgotar. Um toast em baixo tapava
    // precisamente a lista de serviços onde o barbeiro está a tocar.
  }

  /** Troca a unidade de operação — o RSC recarrega saldo, serviços e resgates. */
  function switchUnit(next: string) {
    if (next === unitId) return;
    if (pendingRef.current) commit(pendingRef.current);
    startTransition(() => {
      router.replace(`${pathname}?unidade=${next}`, { scroll: false });
    });
  }

  function confirmRedeem() {
    if (!toRedeem) return;
    const reward = toRedeem;
    setBusyId(reward.id);
    startTransition(async () => {
      try {
        const res = await loyaltyRedeem(client.id, unitId, reward.id);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        tick(12);
        toast.success(`Resgatado: ${reward.name}`);
        setToRedeem(null);
        flashDone(reward.id);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falhou.");
      } finally {
        setBusyId(null);
      }
    });
  }

  // Próxima recompensa — orientação no momento certo: o barbeiro vê logo se
  // o cliente já pode trocar pontos, sem ter de abrir o separador.
  const sortedRewards = [...rewards].sort((a, b) => a.points_cost - b.points_cost);
  const affordable = sortedRewards.filter((r) => r.points_cost <= shownBalance);
  const next = sortedRewards.find((r) => r.points_cost > shownBalance);

  const serviceName = new Map(services.map((s) => [s.id, s.name]));
  const rewardName = new Map(rewards.map((r) => [r.id, r.name]));

  return (
    <div className="mx-auto max-w-md">
      <Link
        href="/admin/operacao"
        className="-ml-2 mb-3 inline-flex min-h-11 items-center rounded-lg pl-1 pr-2 text-[15px] font-medium text-brand transition-opacity duration-150 active:opacity-60"
      >
        <ChevronLeft className="h-5 w-5" /> Operação
      </Link>

      {/* ── Cliente + saldo ── */}
      <section className="relative mb-4 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface p-5">
        {/* Halo quente atrás do saldo: profundidade sem cor chapada. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/15 blur-3xl"
        />

        {/* Com várias unidades, a unidade de operação é escolha explícita.
         * Botões em vez de `<select>`: duas casas cabem lado a lado, e a
         * escolhida lê-se sem abrir nada. */}
        {units.length > 1 ? (
          <div
            role="radiogroup"
            aria-label="Unidade de operação"
            className="relative -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 no-scrollbar"
          >
            {units.map((u) => {
              const active = u.id === unitId;
              return (
                <button
                  key={u.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={pending}
                  onClick={() => switchUnit(u.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-[12.5px] font-semibold",
                    "transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.95] disabled:opacity-60",
                    active
                      ? "bg-foreground text-background"
                      : "bg-background text-muted-foreground ring-1 ring-border",
                  )}
                >
                  {u.name.replace(/^barbearia\s+/i, "")}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="relative mb-4 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            {unitName}
          </p>
        )}

        {/* Foto ao lado do nome: é o que confirma, sem ler, que se está no
         * cartão da pessoa que está à frente. */}
        <div className="relative flex items-center gap-3">
          <ClientAvatar name={client.name} url={client.avatar_url ?? null} size="lg" />
          <div className="min-w-0">
            <h1 className="truncate font-heading text-[24px] font-bold leading-tight tracking-[-0.02em]">
              {client.name}
            </h1>
            <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
              {client.phone ?? client.email ?? "sem contacto"}
            </p>
            <p className="mt-1.5 flex items-center gap-2">
              <LevelPill level={shownLevel.key} />
              <span className="text-[12px] tabular-nums text-muted-foreground">
                {club.visitsYear} {club.visitsYear === 1 ? "visita" : "visitas"} / ano
              </span>
            </p>
          </div>
        </div>

        {levelUp && (
          <div
            role="status"
            className="relative mt-4 flex animate-badge-pop items-center gap-3 rounded-xl bg-ink px-3.5 py-3 text-white"
          >
            <span className="animate-crown-rise">
              <LevelBadge level={levelUp.key} size={34} title={`Nível ${levelUp.label}`} />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">Subiu para {levelUp.label} 🎉</span>
              <span className="block text-[12.5px] text-white/70">Dá-lhe os parabéns!</span>
            </span>
          </div>
        )}

        <div className="relative mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Saldo
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              {/* Conta até ao novo valor no toque — é a confirmação visual do
               * que acabou de acontecer. */}
              <span className="font-heading text-[52px] font-bold leading-none tracking-[-0.03em] tabular-nums text-brand">
                <AnimatedNumber value={shownBalance} />
              </span>
              <span className="text-[15px] font-semibold text-muted-foreground">pts</span>
            </p>
          </div>

          {affordable.length > 0 && mode === "earn" && (
            <button
              type="button"
              onClick={() => setMode("redeem")}
              className="animate-pop-in inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-500/12 px-3 text-[12.5px] font-semibold text-emerald-700 transition-transform duration-150 ease-out-strong active:scale-[0.95]"
            >
              <Gift aria-hidden className="h-3.5 w-3.5" />
              {affordable.length === 1 ? "1 prémio" : `${affordable.length} prémios`}
            </button>
          )}
        </div>

        {next && (
          <div className="relative mt-4">
            <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="truncate text-muted-foreground">
                Próximo: <span className="font-medium text-foreground">{next.name}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                faltam {next.points_cost - shownBalance}
              </span>
            </div>
            <div
              aria-hidden
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out-strong"
                style={{
                  width: `${Math.max(3, Math.round((shownBalance / next.points_cost) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* ── Separadores: controlo segmentado com polegar deslizante ── */}
      <div
        role="tablist"
        aria-label="Acção"
        className="relative mb-4 grid grid-cols-2 rounded-lg bg-muted p-[3px]"
      >
        <span
          aria-hidden
          className="absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-md bg-background shadow-[0_1px_2px_rgba(15,23,42,0.08),0_3px_10px_rgba(15,23,42,0.06)] transition-transform duration-[380ms] ease-drawer"
          style={{ transform: `translateX(${mode === "earn" ? 0 : 100}%)` }}
        />
        {(
          [
            ["earn", "Lançar serviço", Scissors],
            ["redeem", "Resgatar", Gift],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "relative z-10 flex min-h-11 items-center justify-center gap-1.5 rounded-md text-[14px] font-semibold",
              "transition-[color,transform] duration-200 ease-out-strong active:scale-[0.97]",
              mode === value ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <Icon aria-hidden className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {mode === "earn" && (
        <div key="earn" className="stagger space-y-2">
          {services.length === 0 ? (
            <ActionEmpty
              icon={<Scissors className="h-5 w-5" />}
              text={`Sem serviços configurados para ${unitName}.`}
              action={canConfigure ? "/admin/fidelidade/servicos" : null}
              actionLabel="Configurar serviços"
            />
          ) : (
            <>
              {services.map((s, i) => (
                <ActionButton
                  key={s.id}
                  index={i}
                  label={s.name}
                  value={`+${s.points_value}`}
                  state={
                    doneId === s.id
                      ? "done"
                      : busyId === s.id
                        ? "busy"
                        : graceId === s.id
                          ? "grace"
                          : "idle"
                  }
                  doneLabel="Lançado"
                  disabled={!!busyId && busyId !== s.id}
                  onClick={() => earn(s)}
                />
              ))}
              <p className="px-1 pt-1 text-center text-[12px] text-muted-foreground">
                Tocou no serviço errado? Toque outra vez para desfazer.
              </p>
            </>
          )}
        </div>
      )}

      {mode === "redeem" && (
        <div key="redeem" className="stagger space-y-2">
          {rewards.length === 0 ? (
            <ActionEmpty
              icon={<Gift className="h-5 w-5" />}
              text={`Sem recompensas configuradas para ${unitName}.`}
              action={canConfigure ? "/admin/fidelidade/recompensas" : null}
              actionLabel="Configurar recompensas"
            />
          ) : (
            sortedRewards.map((r, i) => {
              const enough = shownBalance >= r.points_cost;
              return (
                <ActionButton
                  key={r.id}
                  index={i}
                  label={r.name}
                  sub={
                    enough
                      ? (r.description ?? undefined)
                      : `Faltam ${r.points_cost - shownBalance} pts`
                  }
                  value={`${r.points_cost}`}
                  icon={<Gift aria-hidden className="h-4 w-4 shrink-0 text-brand" />}
                  state={
                    doneId === r.id ? "done" : busyId === r.id ? "busy" : "idle"
                  }
                  doneLabel="Resgatado"
                  disabled={pending || !enough || !!graceId}
                  dimmed={!enough}
                  onClick={() => setToRedeem(r)}
                />
              );
            })
          )}
        </div>
      )}

      {review ? (
        <ReviewAsk
          data={review}
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          justEarned={reviewAfterEarn}
        />
      ) : (
        canSetReviewLink && <ReviewAskSetup />
      )}

      {/* ── Histórico curto ── */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
        <h2 className="px-5 pb-2 pt-4 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Últimas visitas nesta unidade
        </h2>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border-t border-border/70 px-6 py-8 text-center">
            <Sparkles aria-hidden className="h-5 w-5 text-muted-foreground" />
            <p className="text-[13px] text-muted-foreground">
              Primeira visita nesta unidade. Lance o serviço acima para começar o cartão.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60 border-t border-border/70">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">
                    {t.type === "earn"
                      ? (t.service_id && serviceName.get(t.service_id)) || "Serviço"
                      : t.type === "redeem"
                        ? (t.reward_id && rewardName.get(t.reward_id)) || "Resgate"
                        : t.note || (t.type === "bonus" ? "Bónus" : "Ajuste")}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {shortDate.format(new Date(t.created_at)).replace(".", "")}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 font-mono text-[13.5px] font-semibold tabular-nums",
                    t.points > 0 ? "text-emerald-600" : "text-destructive",
                  )}
                >
                  {t.points > 0 ? "+" : ""}
                  {t.points} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Resgatar gasta pontos e não se desfaz: confirmação a sério. */}
      <ConfirmDialog
        open={!!toRedeem}
        onOpenChange={(open) => {
          if (!open && !pending) setToRedeem(null);
        }}
        variant="default"
        title="Confirmar resgate"
        description={
          toRedeem
            ? `Resgatar "${toRedeem.name}" por ${toRedeem.points_cost} pts? O saldo de ${client.name} passa a ${shownBalance - toRedeem.points_cost} pts.`
            : ""
        }
        confirmLabel="Resgatar"
        loadingLabel="A resgatar…"
        onConfirm={confirmRedeem}
        loading={pending}
      />
    </div>
  );
}

type ActionState = "idle" | "grace" | "busy" | "done";

/**
 * Botão de serviço/recompensa com os quatro estados de uma microinteracção:
 *
 * - **idle** — nome e pontos;
 * - **grace** — "A lançar…", com uma barra a esgotar o tempo de desfazer;
 * - **busy** — spinner só neste botão, não na lista toda;
 * - **done** — fica verde e o check desenha-se; volta sozinho ao normal.
 *
 * As transições de cor e o check são CSS: o JS só troca o estado.
 */
function ActionButton({
  label,
  sub,
  value,
  icon,
  state,
  doneLabel,
  disabled,
  dimmed,
  index,
  onClick,
}: {
  label: string;
  sub?: string;
  value: string;
  icon?: React.ReactNode;
  state: ActionState;
  doneLabel: string;
  disabled?: boolean;
  dimmed?: boolean;
  index: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      {...staggerIndex(index)}
      disabled={disabled}
      onClick={onClick}
      aria-live="polite"
      className={cn(
        "relative flex min-h-[60px] w-full items-center justify-between gap-3 overflow-hidden rounded-lg border px-4 py-3 text-left",
        "transition-[border-color,background-color,transform,opacity] duration-200 ease-out-strong active:scale-[0.98]",
        state === "done"
          ? "border-emerald-500/40 bg-emerald-500/10"
          : state === "grace"
            ? "border-brand/50 bg-brand/[0.07]"
            : "border-border/70 bg-bg-surface hover-fine:hover:border-brand/50",
        dimmed && "opacity-50",
        disabled && !dimmed && "opacity-60",
      )}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        {state === "done" ? (
          <CheckDraw />
        ) : (
          icon
        )}
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">
            {state === "done" ? doneLabel : label}
          </span>
          {state === "grace" ? (
            <span className="block text-[12px] font-medium text-brand">
              A lançar… toque para desfazer
            </span>
          ) : state === "done" ? (
            <span className="block truncate text-[12px] text-emerald-700">{label}</span>
          ) : (
            sub && <span className="block truncate text-[12px] text-muted-foreground">{sub}</span>
          )}
        </span>
      </span>

      <span
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[13px] font-bold tabular-nums",
          state === "done"
            ? "bg-emerald-500/15 text-emerald-700"
            : "bg-brand/12 text-brand",
        )}
      >
        {state === "busy" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {state === "grace" && <RotateCcw className="h-3.5 w-3.5" />}
        {value} pts
      </span>

      {/* Tempo para desfazer, a esgotar-se: progress feedback. */}
      {state === "grace" && (
        <span
          aria-hidden
          className="undo-countdown absolute inset-x-0 bottom-0 h-[3px] bg-brand"
          style={{ "--undo-ms": `${UNDO_MS}ms` } as React.CSSProperties}
        />
      )}
    </button>
  );
}

/** Check que se desenha — confirmação sem ser só uma troca de ícone. */
function CheckDraw() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white animate-pop-in">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          pathLength={1}
          style={{ strokeDasharray: 1, animation: "check-draw 360ms var(--ease-out-strong) 80ms both" }}
        />
      </svg>
    </span>
  );
}

function ActionEmpty({
  icon,
  text,
  action,
  actionLabel,
}: {
  icon: React.ReactNode;
  text: string;
  /** Caminho de configuração, ou null para quem não tem permissão. */
  action?: string | null;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-bg-surface px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm text-muted-foreground">{text}</p>
      {action ? (
        <Link
          href={action}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-[13px] font-medium transition-colors duration-150 hover-fine:hover:border-brand/60 hover-fine:hover:text-brand"
        >
          <Settings2 className="h-4 w-4" /> {actionLabel}
        </Link>
      ) : (
        <p className="text-[12px] text-muted-foreground/80">
          Peça a quem gere o painel para os configurar.
        </p>
      )}
    </div>
  );
}
