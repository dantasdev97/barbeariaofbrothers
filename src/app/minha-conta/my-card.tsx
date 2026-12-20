"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, LogOut, Scissors, Ticket } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { AccountSettings } from "@/components/cliente/account-settings";
import { CardStats } from "@/components/cliente/card-stats";
import { CouponCode } from "@/components/cliente/coupon-code";
import { AppGroup, AppIcon, AppPill, AppRow } from "@/components/cliente/app-ui";
import { InstallAppGroup } from "@/components/cliente/install-app";
import { LoyaltyCard, type NextReward } from "@/components/cliente/loyalty-card";
import { ClubSection } from "@/components/club/club-section";
import { LevelPill } from "@/components/club/level-badge";
import type { ClubStatus } from "@/lib/club/levels";
import type { ClubPrefs } from "@/lib/club/preferences";
import type { ClubRankingSummary } from "@/lib/club/summary";
import { LoyaltyHistory } from "@/components/cliente/loyalty-history";
import { formatRewardValue, rewardKindIcon } from "@/lib/loyalty/rewards";
import type { CardStats as CardStatsData, HistoryEntry } from "@/lib/loyalty/history";
import { createClient } from "@/lib/supabase/client";
import { TZ } from "@/lib/date-range";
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
  club,
  clubPrefs,
  clubRanking,
}: {
  account: ClientAccount;
  /** Gerado no servidor — é o que o barbeiro lê para abrir este cliente. */
  qrDataUrl?: string;
  /** Movimentos já traduzidos e datados no fuso de Lisboa. */
  history: HistoryEntry[];
  stats: CardStatsData;
  /** "agosto de 2026" */
  memberSince: string | null;
  club: ClubStatus;
  /** Apresentação vista e autorização do ranking (metadados da conta). */
  clubPrefs: ClubPrefs;
  clubRanking: ClubRankingSummary | null;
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
  /** Cupão aberto em grande, na folha. */
  const [openCoupon, setOpenCoupon] = useState<LoyaltyCouponRow | null>(null);
  const [igOpen, setIgOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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
      setIgOpen(false);
      toast.success(`+${bonuses.instagram.points} pontos. Obrigado!`);
      router.refresh();
    });
  }

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    // Carregamento completo: o cabeçalho e o servidor têm de deixar de ver a
    // sessão. A raiz abre a barbearia guardada. Por isso não é router.push.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  const usable = sortedCoupons.filter(isUsable);
  const past = sortedCoupons.filter((c) => !isUsable(c));
  // Fuso fixo: o servidor (UTC) e o telemóvel têm de escrever a mesma data,
  // senão a hidratação falha.
  const shortDate = (iso: string) =>
    new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, day: "numeric", month: "long" }).format(
      new Date(iso),
    );
  const showInstagram = !claimedBonuses.includes("instagram") && bonuses.instagram.active;

  return (
    <div className="page-enter mx-auto w-full max-w-xl px-4 pb-12 pt-4 sm:px-5 sm:pt-8">
      <LoyaltyCard
        name={displayName.trim() || client.name}
        unitName={unit ? unitLabel(unit) : null}
        balance={balance}
        qrDataUrl={qrDataUrl ?? null}
        nextReward={nextReward}
        bookingUrl={unit?.buk_url ?? null}
        celebrateKey={celebrations}
        badge={<LevelPill level={club.level.key} tone="dark" />}
      />

      <CardStats stats={stats} memberSince={memberSince} className="mt-4" />

      {/* Cupom acabado de emitir — o momento de recompensa do fluxo.
       * É a única tela que o cliente vê raramente e com expectativa, por
       * isso é onde a animação se justifica. */}
      {fresh && (
        <section className="mt-6 animate-[enter-up_320ms_var(--ease-out-strong)_both] rounded-2xl border-2 border-brand bg-card p-4">
          <div className="flex items-center gap-2 text-brand-ink">
            <Ticket aria-hidden className="h-5 w-5" />
            <p className="text-[15px] font-semibold tracking-[-0.01em]">{fresh.reward_label}</p>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Mostra ou diz este código ao barbeiro.
          </p>
          <CouponCode code={fresh.code} className="mt-3" />
          {client.email && (
            <p className="mt-3 text-center text-[12px] text-muted-foreground">
              Enviámos também para {client.email}
            </p>
          )}
        </section>
      )}

      <div className="mt-7 space-y-7">
        {/* Cupões por usar primeiro; os usados e expirados ficam por baixo,
         * esbatidos — são a prova de que existiram, não uma acção. */}
        {sortedCoupons.length > 0 && (
          <AppGroup
            label="Os meus cupões"
            footer={usable.length > 0 ? "Toca num cupão para ver o código." : undefined}
          >
            {usable.map((c, i) => (
              <AppRow
                key={c.id}
                index={i}
                icon={
                  <AppIcon tone="good">
                    <Ticket />
                  </AppIcon>
                }
                title={c.reward_label}
                subtitle={c.expires_at ? `Válido até ${shortDate(c.expires_at)}` : "Sem prazo"}
                trailing={<AppPill tone="good">Por usar</AppPill>}
                onClick={() => setOpenCoupon(c)}
              />
            ))}
            {past.map((c, i) => (
              <AppRow
                key={c.id}
                index={usable.length + i}
                muted
                icon={
                  <AppIcon>
                    <Ticket />
                  </AppIcon>
                }
                title={c.reward_label}
                subtitle={
                  isExpired(c)
                    ? "Expirado"
                    : `Usado${c.used_at ? ` a ${shortDate(c.used_at)}` : ""} · ${c.code}`
                }
              />
            ))}
          </AppGroup>
        )}

        <ClubSection status={club} prefs={clubPrefs} ranking={clubRanking} />

        <AppGroup
          label="Trocar pontos"
          footer="Ao trocar recebes um código por email e mostras na barbearia."
        >
          {rewards.length === 0 ? (
            <AppRow title="Recompensas em preparação" subtitle="Volta em breve." />
          ) : (
            rewards.map((r, i) => {
              const enough = balance >= r.points_cost;
              const busy = busyId === r.id;
              const Icon = rewardKindIcon(r.kind);
              const value = formatRewardValue(r.kind, r.value_cents, r.percent);
              const pct = Math.min(100, Math.round((balance / r.points_cost) * 100));
              return (
                <AppRow
                  key={r.id}
                  index={i}
                  icon={
                    <AppIcon tone={enough ? "solid" : "neutral"}>
                      {busy ? <Loader2 className="animate-spin" /> : <Icon />}
                    </AppIcon>
                  }
                  title={
                    <>
                      {r.name}
                      {value && !sameText(r.name, value) && (
                        <span className="ml-1.5 text-[13px] font-medium text-brand-ink">{value}</span>
                      )}
                    </>
                  }
                  subtitle={
                    enough ? (
                      <span className="font-medium text-good-ink">Pronto a trocar</span>
                    ) : (
                      `Faltam ${r.points_cost - balance} pts`
                    )
                  }
                  trailing={<AppPill tone={enough ? "ink" : "neutral"}>{r.points_cost} pts</AppPill>}
                  onClick={enough ? () => setToRedeem(r) : undefined}
                  disabled={pending}
                  chevron={enough}
                >
                  {!enough && (
                    // A barra diz o mesmo que o "faltam N", mas de relance:
                    // vê-se logo qual é a recompensa mais perto.
                    <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-black/[0.06]">
                      <span
                        className="progress-grow block h-full rounded-full bg-brand"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  )}
                </AppRow>
              );
            })
          )}
        </AppGroup>

        {(showInstagram || services.length > 0) && (
          <AppGroup
            label="Ganhar pontos"
            footer={
              services.length > 0
                ? "Os pontos de cada serviço entram na tua conta no fim do atendimento."
                : undefined
            }
          >
            {/* Pede o @ antes de dar os pontos: sem isso era um clique livre e
             * não havia como saber quem seguiu de facto. */}
            {showInstagram && (
              <AppRow
                index={0}
                icon={
                  <AppIcon tone="brand">
                    <Camera />
                  </AppIcon>
                }
                title="Seguir no Instagram"
                subtitle="Uma vez, confirmado na barbearia"
                trailing={<AppPill tone="brand">+{bonuses.instagram.points}</AppPill>}
                onClick={() => setIgOpen(true)}
              />
            )}
            {services.map((sv, i) => (
              <AppRow
                key={sv.id}
                index={i + (showInstagram ? 1 : 0)}
                icon={
                  <AppIcon>
                    <Scissors />
                  </AppIcon>
                }
                title={sv.name}
                trailing={<span className="shrink-0 text-[14px] font-semibold tabular-nums text-brand-ink">+{sv.points_value} pts</span>}
              />
            ))}
          </AppGroup>
        )}

        <InstallAppGroup />

        <section>
          <h2 className="mb-1.5 px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Histórico
          </h2>
          <LoyaltyHistory
            entries={history}
            emptyText="Ainda sem movimentos. O primeiro corte trata disso."
          />
        </section>

        <AccountSettings
          name={client.name}
          phone={client.phone}
          email={client.email}
          onNameChange={setDisplayName}
        />

        <AppGroup>
          <AppRow
            icon={
              <AppIcon>
                <LogOut />
              </AppIcon>
            }
            title="Terminar sessão"
            tone="danger"
            chevron={false}
            disabled={signingOut}
            onClick={signOut}
            trailing={signingOut ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : undefined}
          />
        </AppGroup>
      </div>

      <ConfirmDialog
        open={!!toRedeem}
        onOpenChange={(open) => {
          if (!open && !pending) setToRedeem(null);
        }}
        variant="default"
        title="Confirmar troca"
        description={
          toRedeem
            ? `Trocar ${toRedeem.points_cost} pontos por "${toRedeem.name}"? Ficas com ${balance - toRedeem.points_cost} pontos e recebes um código para usar na barbearia.`
            : ""
        }
        confirmLabel="Trocar"
        loadingLabel="A trocar…"
        onConfirm={confirmRedeem}
        loading={pending}
      />

      {/* O código do cupão, em grande, para mostrar ao balcão. */}
      <Dialog open={!!openCoupon} onOpenChange={(o) => !o && setOpenCoupon(null)}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>{openCoupon?.reward_label}</DialogTitle>
          </DialogHeader>
          <p className="text-[13.5px] text-muted-foreground">
            Mostra ou diz este código ao barbeiro.
          </p>
          {openCoupon && <CouponCode code={openCoupon.code} className="mt-1" />}
          {openCoupon?.expires_at && (
            <p className="text-center text-[12.5px] text-muted-foreground">
              Válido até{" "}
              {new Intl.DateTimeFormat("pt-PT", {
                timeZone: TZ,
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(new Date(openCoupon.expires_at))}
            </p>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={igOpen} onOpenChange={setIgOpen}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>Seguir no Instagram</DialogTitle>
          </DialogHeader>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            Segue-nos e escreve aqui o teu nome de utilizador. Ganhas{" "}
            <strong className="font-semibold text-foreground">+{bonuses.instagram.points} pontos</strong>{" "}
            — confirmamos na barbearia.
          </p>
          <label htmlFor="ig-handle" className="mt-1 block text-[13px] font-medium">
            O teu Instagram
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-muted-foreground">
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
              enterKeyHint="done"
              className="h-12 pl-8 text-base"
            />
          </div>
          <Button
            onClick={claimInstagram}
            disabled={pending || !igHandle.trim()}
            className="mt-1 h-12 w-full rounded-xl text-[15px] font-semibold"
          >
            {busyId === "instagram" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirmar"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Como quer ser tratado. Aparece uma vez, sobre o cartão já criado — o
       * cartão fica à vista por trás e o nome muda enquanto se escreve. */}
      <Dialog open={askName} onOpenChange={(o) => !o && setAskName(false)}>
        <DialogContent sheet>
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
            autoCapitalize="words"
            enterKeyHint="done"
            className="mt-1 h-12 text-base"
          />
          <div className="mt-1 flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDisplayName(client.name);
                setAskName(false);
              }}
              className="h-12 flex-1 rounded-xl"
            >
              Agora não
            </Button>
            <Button
              onClick={saveName}
              disabled={pending || !displayName.trim()}
              className="h-12 flex-1 rounded-xl font-semibold"
            >
              {busyId === "name" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Guardar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
