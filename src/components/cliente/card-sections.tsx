"use client";

import Link from "next/link";
import { Check, Loader2, Lock } from "lucide-react";
import { ArtIcon, ArtTile, rewardArt, serviceArt } from "@/components/cliente/reward-art";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatRewardValue } from "@/lib/loyalty/rewards";
import type { LoyaltyRewardRow, LoyaltyServiceRow } from "@/types/database.types";
import { cn } from "@/lib/utils";

/**
 * As secções de pontos do cartão, ao estilo do guia de componentes:
 *
 * - `RewardsList` — cada recompensa num cartão com três estados:
 *   **Disponível** (etiqueta verde e botão "Trocar"), **Em progresso** (a
 *   barra laranja, "80/100 pts") e **Distante** (esbatida, com cadeado).
 * - `EarnPoints` — os serviços em azulejos com a ilustração e "+N pts".
 * - `RedeemSheet` — a confirmação em folha, com o antes e o depois do saldo.
 */

/** "Desconto 3 €" já diz "3 €": comparar sem ligar ao tipo de espaço. */
const sameText = (name: string, value: string) =>
  name.replace(/\s+/g, " ").includes(value.replace(/\s+/g, " "));

export function SectionTitle({
  title,
  aside,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-2.5 flex items-end justify-between gap-3 px-1", className)}>
      <h2 className="font-heading text-[21px] font-bold leading-tight tracking-[-0.02em]">{title}</h2>
      {aside}
    </div>
  );
}

type RewardState = "ready" | "progress" | "far";

function stateOf(cost: number, balance: number, isNext: boolean): RewardState {
  if (balance >= cost) return "ready";
  if (isNext || balance / cost >= 0.5) return "progress";
  return "far";
}

/** A imagem real do produto quando há, senão a ilustração. */
function RewardThumb({
  reward,
  image,
  muted,
}: {
  reward: LoyaltyRewardRow;
  image?: string | null;
  muted?: boolean;
}) {
  if (image) {
    return (
      <span
        className={cn(
          "relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[16px] bg-[#F1EBE3] transition-[filter,opacity] duration-300",
          muted && "opacity-60 grayscale-[0.7]",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </span>
    );
  }
  return <ArtTile art={rewardArt(reward.name, reward.kind)} size={60} muted={muted} />;
}

export function RewardsList({
  rewards,
  balance,
  images,
  busyId,
  disabled,
  onPick,
}: {
  rewards: LoyaltyRewardRow[];
  balance: number;
  /** Foto do produto da loja, por id de recompensa (Cera, Cera em pó…). */
  images: Record<string, string>;
  busyId: string | null;
  disabled: boolean;
  onPick: (reward: LoyaltyRewardRow) => void;
}) {
  if (rewards.length === 0) {
    return (
      <div className="flex items-center gap-3.5 rounded-2xl border border-dashed border-border bg-card p-4">
        <ArtTile art="gift" size={52} />
        <div>
          <p className="text-[15px] font-semibold">Recompensas em preparação</p>
          <p className="text-[13px] text-muted-foreground">Volta em breve.</p>
        </div>
      </div>
    );
  }

  // A mais próxima ainda por alcançar fica "em progresso" mesmo abaixo de
  // metade: é a meta do momento.
  const nextId = rewards.find((r) => r.points_cost > balance)?.id;

  return (
    <ul className="space-y-2.5">
      {rewards.map((r, i) => {
        const state = stateOf(r.points_cost, balance, r.id === nextId);
        const value = formatRewardValue(r.kind, r.value_cents, r.percent);
        const pct = Math.min(100, Math.round((balance / r.points_cost) * 100));
        const missing = r.points_cost - balance;
        const busy = busyId === r.id;
        return (
          <li
            key={r.id}
            className={cn(
              "relative flex animate-[enter-up_320ms_var(--ease-out-strong)_both] items-center gap-3.5 rounded-2xl border bg-card p-3 pr-3.5",
              state === "ready"
                ? "border-good/35 shadow-[0_10px_30px_-22px_rgba(22,163,74,0.6)]"
                : "border-border/70",
            )}
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
          >
            <RewardThumb reward={r} image={images[r.id]} muted={state === "far"} />

            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-[15px] font-semibold leading-snug",
                  state === "far" && "text-foreground/70",
                )}
              >
                {r.name}
                {value && !sameText(r.name, value) && (
                  <span className="ml-1.5 text-[13px] font-semibold text-brand-ink">{value}</span>
                )}
              </p>

              {state === "ready" && (
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-good/12 px-2 py-0.5 text-[12px] font-semibold text-good-ink">
                  <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={2.6} />
                  Pronto a trocar
                </span>
              )}

              {state === "progress" && (
                <div className="mt-2">
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso para ${r.name}`}
                    className="h-2 overflow-hidden rounded-full bg-black/[0.07]"
                  >
                    <div
                      className="progress-grow h-full rounded-full bg-gradient-to-r from-[#FF9000] to-[#D67200]"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between gap-2 text-[12px] tabular-nums">
                    <span className="font-semibold text-foreground">
                      {balance}/{r.points_cost} pts
                    </span>
                    <span className="font-semibold text-brand-ink">Faltam {missing} pts</span>
                  </div>
                </div>
              )}

              {state === "far" && (
                <span className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] text-muted-foreground">
                  <Lock aria-hidden className="h-3.5 w-3.5" />
                  Faltam {missing} pts
                </span>
              )}
            </div>

            {state === "ready" ? (
              <button
                type="button"
                onClick={() => onPick(r)}
                disabled={disabled}
                className="btn btn-ink h-auto shrink-0 flex-col gap-0 px-3.5 py-2 leading-tight"
              >
                {busy ? (
                  <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span className="text-[14px] font-semibold">Trocar</span>
                    <span className="text-[11.5px] font-medium tabular-nums text-white/70">
                      {r.points_cost} pts
                    </span>
                  </>
                )}
                <span className="sr-only"> {r.name}</span>
              </button>
            ) : (
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold tabular-nums",
                  state === "progress" ? "bg-brand/12 text-brand-ink" : "bg-black/[0.05] text-muted-foreground",
                )}
              >
                {r.points_cost} pts
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EarnPoints({
  services,
  instagram,
  onInstagram,
  instagramHref,
}: {
  services: LoyaltyServiceRow[];
  /** Bónus do Instagram por reclamar, ou `null`. */
  instagram: { points: number } | null;
  /** No cartão: abre o pedido do @. */
  onInstagram?: () => void;
  /** Fora do cartão (`/programa`): leva ao login. */
  instagramHref?: string;
}) {
  const top = services.reduce((m, s) => Math.max(m, s.points_value), 0);
  const igClass =
    "group relative mb-2.5 flex w-full items-center gap-3.5 overflow-hidden rounded-2xl bg-ink p-3.5 text-left text-white transition-transform duration-150 ease-out-strong active:scale-[0.985]";
  const igBody = instagram && (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand/30 blur-2xl"
      />
      <span className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[16px] bg-white/10">
        <ArtIcon art="instagram" className="h-9 w-9" />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Segue-nos no Instagram</span>
        <span className="block text-[12.5px] text-white/70">Uma vez · confirmado na barbearia</span>
      </span>
      <span className="relative shrink-0 rounded-full bg-brand px-3 py-1.5 text-[13px] font-bold text-ink">
        +{instagram.points} pts
      </span>
    </>
  );
  return (
    <div>
      {instagram && instagramHref && (
        <Link href={instagramHref} className={igClass}>
          {igBody}
        </Link>
      )}
      {instagram && !instagramHref && (
        <button
          type="button"
          onClick={onInstagram}
          className={igClass}
        >
          {igBody}
        </button>
      )}

      {services.length > 0 && (
        <ul className="grid grid-cols-2 gap-2.5">
          {services.map((sv, i) => {
            const best = sv.points_value === top && top > 0;
            return (
              <li
                key={sv.id}
                className="flex animate-[enter-up_320ms_var(--ease-out-strong)_both] flex-col rounded-2xl border border-border/70 bg-card p-3"
                style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <ArtTile art={serviceArt(sv.name)} size={46} className="rounded-[14px]" />
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[12.5px] font-bold tabular-nums",
                      best ? "bg-brand text-ink" : "bg-brand/12 text-brand-ink",
                    )}
                  >
                    +{sv.points_value} pts
                  </span>
                </div>
                <p className="mt-2.5 line-clamp-2 text-[14px] font-semibold leading-snug">{sv.name}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** "Trocar 50 pts por Desconto 3 €?" — a confirmação, em folha. */
export function RedeemSheet({
  reward,
  balance,
  image,
  pending,
  onConfirm,
  onClose,
}: {
  reward: LoyaltyRewardRow | null;
  balance: number;
  image?: string | null;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const value = reward ? formatRewardValue(reward.kind, reward.value_cents, reward.percent) : null;
  const label = reward ? (value && !sameText(reward.name, value) ? `${reward.name} ${value}` : reward.name) : "";
  return (
    <Dialog
      open={!!reward}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent sheet>
        {reward && (
          <div className="flex flex-col items-center pt-2 text-center">
            <span className="animate-[pop-in_380ms_var(--ease-out-strong)_both]">
              <RewardThumbLarge reward={reward} image={image} />
            </span>
            <DialogTitle className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.02em]">
              Trocar {reward.points_cost} pts por {label}?
            </DialogTitle>
            <DialogDescription className="mt-1.5 max-w-[32ch] text-[14px]">
              Recebes um código para mostrar na barbearia. Também o enviamos por email.
            </DialogDescription>

            <div className="mt-5 grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl bg-bg-surface p-3.5">
              <span>
                <span className="block text-[12px] text-muted-foreground">Agora</span>
                <span className="block font-heading text-[20px] font-bold tabular-nums">{balance}</span>
              </span>
              <span aria-hidden className="text-muted-foreground">
                →
              </span>
              <span>
                <span className="block text-[12px] text-muted-foreground">Ficas com</span>
                <span className="block font-heading text-[20px] font-bold tabular-nums text-brand-ink">
                  {balance - reward.points_cost}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className="btn btn-brand mt-5 w-full"
            >
              {pending ? (
                <>
                  <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                  A gerar…
                </>
              ) : (
                "Gerar código"
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="btn btn-ghost mt-2 w-full"
            >
              Cancelar
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RewardThumbLarge({ reward, image }: { reward: LoyaltyRewardRow; image?: string | null }) {
  if (image) {
    return (
      <span className="block h-24 w-24 overflow-hidden rounded-[26px] bg-[#F1EBE3] shadow-[0_18px_40px_-22px_rgba(19,18,16,0.55)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <ArtTile
      art={rewardArt(reward.name, reward.kind)}
      size={96}
      className="rounded-[26px] shadow-[0_18px_40px_-22px_rgba(19,18,16,0.55)]"
    />
  );
}
