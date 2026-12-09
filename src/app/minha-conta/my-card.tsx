"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Gift, Camera, Loader2, Ticket } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { AccountSettings } from "@/components/cliente/account-settings";
import { CardStats } from "@/components/cliente/card-stats";
import { CouponCode } from "@/components/cliente/coupon-code";
import { EarnList } from "@/components/cliente/earn-list";
import { LoyaltyCard, type NextReward } from "@/components/cliente/loyalty-card";
import { LoyaltyHistory } from "@/components/cliente/loyalty-history";
import { formatRewardValue, rewardKindIcon } from "@/lib/loyalty/rewards";
import type { CardStats as CardStatsData, HistoryEntry } from "@/lib/loyalty/history";
import { staggerIndex } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { grantBonus, selfRedeem, setMyDisplayName } from "@/lib/loyalty/client-actions";
import { normalizeInstagramHandle } from "@/lib/loyalty/instagram";
import type { ClientAccount } from "@/lib/loyalty/client-actions";
import { unitShortName } from "@/lib/unit-media";
import type { LoyaltyCouponRow, LoyaltyRewardRow, UnitRow } from "@/types/database.types";

/** "Desconto 3 €" já diz "3 €": comparar sem ligar ao tipo de espaço. */
const sameText = (name: string, value: string) =>
  name.replace(/\s+/g, " ").includes(value.replace(/\s+/g, " "));

/** "Fátima" em vez de "Barbearia Of Brothers": o nome não distingue as duas casas. */
function unitLabel(unit: UnitRow) {
  return unitShortName(unit, unit.name);
}

export function MyCard({
  account,
  qrDataUrl,
  history,
  stats,
  memberSince,
}: {
  account: ClientAccount;
  /** Gerado no servidor — é o que o barbeiro lê para abrir este cliente. */
  qrDataUrl?: string;
  /** Movimentos já traduzidos e datados no fuso de Lisboa. */
  history: HistoryEntry[];
  stats: CardStatsData;
  /** "agosto de 2026" */
  memberSince: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toRedeem, setToRedeem] = useState<LoyaltyRewardRow | null>(null);
  /** O cupom acabado de emitir, mostrado em destaque antes de ir para a lista. */
  const [fresh, setFresh] = useState<LoyaltyCouponRow | null>(null);
  /** Conta os resgates desta sessão: faz o brilho passar no cartão, uma vez. */
  const [celebrations, setCelebrations] = useState(0);
  /** @ de Instagram escrito pelo cliente, exigido antes de dar o bónus. */
  const [igHandle, setIgHandle] = useState("");
  /**
   * Como quer ser tratado. Perguntado uma vez, logo depois do cartão nascer:
   * o nome vem do Google ou da parte do email antes do @, e nenhum dos dois é
   * necessariamente como a pessoa se apresenta. Depois disso, muda-se em
   * "A minha conta" — antes o popup era a única oportunidade da vida.
   *
   * Só `false` explícito pergunta: se a coluna ainda não existe na base vem
   * `undefined`, e aí perguntar levaria a um popup que reaparece sempre e cuja
   * gravação falha — a RPC que o grava chega na mesma migração.
   */
  const [askName, setAskName] = useState(account.client.name_confirmed === false);
  const [displayName, setDisplayName] = useState(account.client.name);

  const { client, unit, balance, rewards, services, coupons, claimedBonuses, bonuses } =
    account;

  // Todos os cupões, por usar primeiro. Antes só se mostravam os activos:
  // quem resgatava e usava perdia o registo de vista e ficava sem prova
  // nenhuma de que aquilo existiu.
  const isExpired = (c: LoyaltyCouponRow) =>
    c.status === "expired" ||
    (c.status === "active" && !!c.expires_at && new Date(c.expires_at) < new Date());
  const isUsable = (c: LoyaltyCouponRow) => c.status === "active" && !isExpired(c);
  const sortedCoupons = [...coupons].sort(
    (a, b) => Number(isUsable(b)) - Number(isUsable(a)),
  );

  const upcoming = rewards.find((r) => r.points_cost > balance);
  const nextReward: NextReward | null = upcoming
    ? {
        name: upcoming.name,
        cost: upcoming.points_cost,
        missing: upcoming.points_cost - balance,
        pct: Math.min(100, Math.round((balance / upcoming.points_cost) * 100)),
      }
    : null;

  function confirmRedeem() {
    if (!toRedeem) return;
    const reward = toRedeem;
    setBusyId(reward.id);
    startTransition(async () => {
      const result = await selfRedeem(reward.id, client.unit_id);
      setBusyId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setToRedeem(null);
      setFresh(result.data);
      setCelebrations((n) => n + 1);
      toast.success("Resgatado! Guarda o código.");
      router.refresh();
    });
  }

  function saveName() {
    const name = displayName.trim();
    if (!name) return;
    setBusyId("name");
    startTransition(async () => {
      const result = await setMyDisplayName(name);
      setBusyId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setAskName(false);
      toast.success(`Olá, ${name}!`);
      router.refresh();
    });
  }

  function claimInstagram() {
    const handle = normalizeInstagramHandle(igHandle);
    if (!handle) {
      toast.error("Escreve o teu nome de Instagram.");
      return;
    }
    setBusyId("instagram");
    startTransition(async () => {
      const result = await grantBonus("instagram", client.unit_id, handle);
      setBusyId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`+${bonuses.instagram.points} pontos. Obrigado!`);
      router.refresh();
    });
  }

  return (
    <div className="page-enter mx-auto w-full max-w-xl px-5 py-8 sm:py-12">
      <LoyaltyCard
        name={displayName.trim() || client.name}
        unitName={unit ? unitLabel(unit) : null}
        balance={balance}
        qrDataUrl={qrDataUrl ?? null}
        nextReward={nextReward}
        bookingUrl={unit?.buk_url ?? null}
        celebrateKey={celebrations}
      />

      <CardStats stats={stats} memberSince={memberSince} className="mt-5" />

      {/* Cupom acabado de emitir — o momento de recompensa do fluxo.
       * É a única tela que o cliente vê raramente e com expectativa, por
       * isso é onde a animação se justifica. */}
      {fresh && (
        <section className="mt-6 animate-[enter-up_320ms_var(--ease-out-strong)_both] rounded-[28px] border-2 border-brand bg-white p-5">
          <div className="flex items-center gap-2 text-brand-ink">
            <Ticket className="h-5 w-5" />
            <p className="text-base font-semibold tracking-[-0.01em]">
              {fresh.reward_label}
            </p>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Mostra ou diz este código ao barbeiro.
          </p>
          <CouponCode code={fresh.code} className="mt-4" />
          {client.email && (
            <p className="mt-3 text-center text-[12px] text-muted-foreground">
              Enviámos também para {client.email}
            </p>
          )}
        </section>
      )}

      {/* Cupons */}
      {sortedCoupons.length > 0 && (
        <section className="mt-10">
          <h2 className="display-3">
            Os meus cupões
          </h2>
          <div className="stagger mt-4 grid gap-3">
            {sortedCoupons.map((c, i) => {
              const usable = isUsable(c);
              const expired = isExpired(c);
              return (
                <div
                  key={c.id}
                  {...staggerIndex(i)}
                  className={`surface min-w-0 p-4 min-[380px]:p-5 ${
                    usable
                      ? ""
                      : "opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold tracking-[-0.01em] leading-tight">
                      {c.reward_label}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        usable
                          ? "bg-good/12 text-good-ink"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {usable
                        ? "Por usar"
                        : expired
                          ? "Expirado"
                          : `Usado${
                              c.used_at
                                ? ` em ${new Date(c.used_at).toLocaleDateString("pt-PT", {
                                    day: "2-digit",
                                    month: "short",
                                  })}`
                                : ""
                            }`}
                    </span>
                  </div>

                  {usable ? (
                    <>
                      <CouponCode code={c.code} className="mt-3" />
                      {c.expires_at && (
                        <p className="mt-2 text-center text-[11.5px] text-muted-foreground">
                          Válido até{" "}
                          {new Date(c.expires_at).toLocaleDateString("pt-PT", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 font-mono text-[13px] text-muted-foreground">
                      {c.code}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recompensas */}
      <section className="mt-10">
        <h2 className="display-3">
          Resgatar pontos
        </h2>
        {rewards.length === 0 ? (
          <p className="mt-4 surface border-dashed p-8 text-center text-sm text-muted-foreground">
            Recompensas em preparação.
          </p>
        ) : (
          <div className="stagger mt-4 grid gap-3">
            {rewards.map((r, i) => {
              const enough = balance >= r.points_cost;
              const busy = busyId === r.id;
              const Icon = rewardKindIcon(r.kind);
              const value = formatRewardValue(r.kind, r.value_cents, r.percent);
              const pct = Math.min(100, Math.round((balance / r.points_cost) * 100));
              return (
                <button
                  key={r.id}
                  {...staggerIndex(i)}
                  disabled={!enough || pending}
                  onClick={() => setToRedeem(r)}
                  className={`surface flex min-h-16 w-full items-center gap-4 p-4 text-left transition-[border-color,transform,opacity] duration-150 ease-out-strong sm:p-5 ${
                    enough
                      ? "border-brand hover-fine:hover:border-brand-hover active:scale-[0.99] disabled:opacity-60"
                      : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${
                      enough ? "bg-brand text-ink" : "bg-bg-surface text-muted-foreground"
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-tight tracking-[-0.01em]">
                      {r.name}
                      {value && !sameText(r.name, value) && (
                        <span className="ml-2 text-sm font-medium text-brand-ink">
                          {value}
                        </span>
                      )}
                    </p>
                    {enough ? (
                      <p className="mt-1 text-[13px] font-semibold text-good-ink">
                        Pronto a resgatar
                      </p>
                    ) : (
                      <>
                        {/* A barra diz o mesmo que o "faltam N", mas de relance:
                         * vê-se logo qual é a recompensa mais perto. */}
                        <div
                          aria-hidden
                          className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-surface"
                        >
                          <div
                            className="progress-grow h-full rounded-full bg-brand"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                          Faltam {r.points_cost - balance} pts
                        </p>
                      </>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-bold num ${
                      enough ? "bg-ink text-white" : "bg-bg-surface text-foreground"
                    }`}
                  >
                    {r.points_cost} pts
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bónus de Instagram. Pede o @ antes de dar os pontos: sem isso era um
       * clique livre e não havia como saber quem seguiu de facto. */}
      {!claimedBonuses.includes("instagram") && bonuses.instagram.active && (
        <section className="mt-6 surface border-dashed p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/12 text-brand-ink">
              <Camera className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold tracking-[-0.01em] leading-tight">
                Seguir no Instagram
              </p>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                +{bonuses.instagram.points} pontos, uma vez
              </p>
            </div>
          </div>

          <label
            htmlFor="ig-handle"
            className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
          >
            O teu Instagram
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                @
              </span>
              <Input
                id="ig-handle"
                value={igHandle}
                onChange={(e) => setIgHandle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && igHandle.trim() && !pending) claimInstagram();
                }}
                placeholder="oteunome"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-12 pl-7 text-base"
              />
            </div>
            <Button
              onClick={claimInstagram}
              disabled={pending || !igHandle.trim()}
              className="h-12 shrink-0 rounded-full bg-brand px-5 font-semibold text-ink hover:bg-brand-hover"
            >
              {busyId === "instagram" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Confirmar"
              )}
            </Button>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            Segue-nos e escreve aqui o teu nome de utilizador. Confirmamos na
            barbearia.
          </p>
        </section>
      )}

      {/* Como ganhar mais. Sem os bónus: o de registo já foi dado e o do
       * Instagram tem o botão logo acima. */}
      {services.length > 0 && (
        <section className="mt-10">
          <h2 className="display-3">
            Como ganhar pontos
          </h2>
          <EarnList services={services} className="mt-4" />
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
            Os pontos de cada serviço entram na tua conta no fim do
            atendimento.
          </p>
        </section>
      )}

      {/* Histórico */}
      <section className="mt-10">
        <h2 className="mb-4 display-3">
          Histórico
        </h2>
        <LoyaltyHistory
          entries={history}
          emptyText="Ainda sem movimentos. O primeiro corte trata disso."
        />
      </section>

      <AccountSettings
        className="mt-10"
        name={client.name}
        phone={client.phone}
        email={client.email}
        onNameChange={setDisplayName}
      />

      <ConfirmDialog
        open={!!toRedeem}
        onOpenChange={(open) => {
          if (!open && !pending) setToRedeem(null);
        }}
        variant="default"
        title="Confirmar resgate"
        description={
          toRedeem
            ? `Resgatar "${toRedeem.name}" por ${toRedeem.points_cost} pontos? Ficas com ${balance - toRedeem.points_cost} pontos e recebes um código para usar na barbearia.`
            : ""
        }
        confirmLabel="Resgatar"
        loadingLabel="A resgatar…"
        onConfirm={confirmRedeem}
        loading={pending}
      />

      <p className="mt-12 pb-8 text-center text-[11.5px] leading-relaxed text-muted-foreground">
        <Gift className="mr-1 inline h-3.5 w-3.5" />
        Resgata quando quiseres: recebes um código por email e mostras na
        barbearia.
      </p>

      {/* Como quer ser tratado. Aparece uma vez, sobre o cartão já criado — o
       * cartão fica à vista por trás e o nome muda enquanto se escreve. */}
      <Dialog open={askName} onOpenChange={(o) => !o && setAskName(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Como queres ser tratado?</DialogTitle>
          </DialogHeader>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            É o nome que aparece no teu cartão e que o barbeiro vê ao lançar os
            pontos. Podes mudá-lo depois em &ldquo;A minha conta&rdquo;.
          </p>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && displayName.trim() && !pending) saveName();
            }}
            placeholder="O teu nome"
            autoFocus
            maxLength={60}
            className="mt-1 h-12 text-base"
          />
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDisplayName(client.name);
                setAskName(false);
              }}
              className="flex-1"
            >
              Agora não
            </Button>
            <Button
              onClick={saveName}
              disabled={pending || !displayName.trim()}
              className="flex-1 rounded-full bg-brand font-semibold text-ink hover:bg-brand-hover"
            >
              {busyId === "name" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Guardar"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
