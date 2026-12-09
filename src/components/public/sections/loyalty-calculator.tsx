"use client";

import Link from "next/link";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";
import { GoogleSignInButton } from "@/components/cliente/google-signin-button";

type Props = {
  unitId: string;
  unitSlug: string;
  hasCard: boolean;
  rewards: { id: string; name: string; cost: number }[];
  /** Pontos com que uma conta nova começa (bónus ativos). */
  start: { total: number; signup: number; instagram: number };
  /** Pontos de um corte e de um corte + barba, se o programa os tiver. */
  perCut: number | null;
  perCombo: number | null;
};

/**
 * "Quanto falta para…?" — o visitante escolhe uma recompensa e vê a que
 * distância está dela, em pontos e em visitas.
 *
 * Tudo calculado com os números do painel: bónus de conta e Instagram, pontos
 * por serviço e custo de cada recompensa. Nada é estimado.
 */
export function LoyaltyCalculator({ unitId, unitSlug, hasCard, rewards, start, perCut, perCombo }: Props) {
  const { t, tr } = useT();
  const l = t.site.loyalty;
  // Começa na segunda recompensa quando há: a primeira costuma estar tão
  // perto que a barra aparece quase cheia e não se percebe o que mede.
  const [selected, setSelected] = useState(rewards.length > 1 ? 1 : 0);
  const reward = rewards[selected];

  const missing = reward ? Math.max(0, reward.cost - start.total) : 0;
  const progress = reward && reward.cost > 0 ? Math.min(1, start.total / reward.cost) : 0;
  const cuts = perCut && missing > 0 ? Math.ceil(missing / perCut) : null;
  const combos = perCombo && missing > 0 ? Math.ceil(missing / perCombo) : null;

  const startText =
    start.signup && start.instagram
      ? tr(l.calcStart, { n: start.total })
      : start.total
        ? tr(l.calcStartSignup, { n: start.total })
        : l.calcStartNone;

  const q = `?unidade=${unitSlug}`;

  return (
    <div className="rounded-[1.75rem] bg-white p-5 text-ink sm:p-7">
      {reward && (
        <>
          <h3 className="display-3">{l.calcTitle}</h3>
          <p className="mt-1 text-[15px] text-muted-foreground">{l.calcHint}</p>

          <div role="radiogroup" aria-label={l.calcHint} className="mt-5 grid grid-cols-2 gap-2.5">
            {rewards.map((r, i) => {
              const on = i === selected;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSelected(i)}
                  className={cn(
                    "flex min-h-[4.5rem] flex-col justify-center rounded-[14px] border-2 px-4 py-3 text-left transition-[border-color,background-color,transform] duration-150 ease-out-strong active:scale-[0.97]",
                    on ? "border-brand bg-[#FFF3E0]" : "border-border bg-white hover-fine:hover:border-ink/30",
                  )}
                >
                  <span className="text-[15px] font-semibold leading-tight tracking-[-0.01em]">{r.name}</span>
                  <span className="mt-1 text-[13.5px] tabular-nums text-muted-foreground">
                    {r.cost} {l.pts}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Barra: `scaleX` em vez de `width` — corre no compositor. */}
          <div
            className="mt-6 h-2.5 overflow-hidden rounded-full bg-bg-surface"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={reward.cost}
            aria-valuenow={Math.min(start.total, reward.cost)}
            aria-label={reward.name}
          >
            <div
              className="h-full origin-left rounded-full bg-brand transition-transform duration-500 ease-out-strong"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>

          <p className="mt-4 text-[15.5px] leading-relaxed text-muted-foreground" aria-live="polite">
            {startText}{" "}
            <strong key={reward.id} className="inline-block animate-tick font-semibold text-ink">
              {missing > 0
                ? tr(l.calcMissing, { m: missing, reward: reward.name })
                : tr(l.calcReached, { reward: reward.name })}
            </strong>
          </p>

          {(cuts || combos) && (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {cuts && (
                <div className="rounded-[14px] bg-bg-surface px-4 py-3.5">
                  <span key={cuts} className="block animate-tick text-[28px] font-bold leading-none tracking-[-0.04em] tabular-nums">
                    {cuts}
                  </span>
                  <span className="mt-1.5 block text-[13.5px] text-muted-foreground">{l.cuts}</span>
                </div>
              )}
              {combos && (
                <div className="rounded-[14px] bg-bg-surface px-4 py-3.5">
                  <span key={combos} className="block animate-tick text-[28px] font-bold leading-none tracking-[-0.04em] tabular-nums">
                    {combos}
                  </span>
                  <span className="mt-1.5 block text-[13.5px] text-muted-foreground">{l.orCombo}</span>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className={reward ? "mt-6" : ""}>
        {hasCard ? (
          <Link
            href="/minha-conta"
            onClick={() =>
              trackEvent({ type: "loyalty_click", unit_id: unitId, meta: { source: "unit-loyalty-card" } })
            }
            className="btn btn-brand w-full"
          >
            {l.myCard}
          </Link>
        ) : (
          <>
            <div
              onClickCapture={() =>
                trackEvent({ type: "loyalty_click", unit_id: unitId, meta: { source: "unit-loyalty-join" } })
              }
            >
              <GoogleSignInButton
                next={`/minha-conta${q}`}
                unitSlug={unitSlug}
                label={start.signup ? tr(l.cta, { n: start.signup }) : l.ctaPlain}
                className="min-h-[3.5rem] rounded-full border-transparent bg-brand text-ink hover-fine:hover:border-transparent hover-fine:hover:bg-brand-hover"
              />
            </div>
            <p className="mt-4 text-center text-[15px] text-muted-foreground">
              {l.haveAccount}{" "}
              <Link href={`/entrar${q}`} className="font-semibold text-ink underline underline-offset-4">
                {l.signIn}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
