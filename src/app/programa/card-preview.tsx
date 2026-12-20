"use client";

import { MapPin } from "lucide-react";
import { AnimatedNumber } from "@/components/admin/animated-number";
import { CrownedAvatar } from "@/components/club/crowned-avatar";
import { LevelPill } from "@/components/club/level-badge";

/**
 * O cartão que a pessoa vai ter, a sair do topo da página. Decorativo: os
 * números são os reais da casa (pontos de boas-vindas e a primeira
 * recompensa), mas o nome é um exemplo.
 */
export function CardPreview({
  welcome,
  unitName,
  firstReward,
}: {
  welcome: number;
  unitName: string | null;
  firstReward: { name: string; cost: number } | null;
}) {
  const pct = firstReward ? Math.min(100, Math.round((welcome / firstReward.cost) * 100)) : 0;
  return (
    <div
      aria-hidden
      className="program-card relative mx-auto w-full max-w-[360px] overflow-hidden rounded-[24px] border border-white/10 bg-[linear-gradient(155deg,#2A2420_0%,#131210_55%)] p-5 text-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,144,0,0.08)]"
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-brand/30 blur-3xl" />
      {/* Brilho a atravessar o cartão uma vez, depois de assentar. */}
      <div className="card-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent [animation-delay:900ms]" />
      <div className="relative">
        <div className="flex items-center gap-3 pt-3">
          <CrownedAvatar
            name="Of Brothers Club"
            size={48}
            crowned
            animate="rise"
            ring="#F7C948"
            ringGap="#1d1916"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">
                Cartão fidelidade
              </span>
              <LevelPill level="prata" tone="dark" />
            </div>
            <p className="mt-1 text-[17px] font-bold tracking-[-0.02em]">O teu nome</p>
            {unitName && (
              <p className="flex items-center gap-1 text-[12px] text-white/60">
                <MapPin className="h-3 w-3" />
                {unitName}
              </p>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-end gap-2">
          <span className="num text-[52px] font-bold leading-[0.9] tracking-[-0.04em] text-brand">
            <AnimatedNumber value={welcome} />
          </span>
          <span className="mb-1 text-[13px] text-white/70">pontos</span>
        </div>
        {firstReward && (
          <div className="mt-4">
            <div className="flex justify-between gap-2 text-[12px]">
              <span className="truncate text-white/70">
                Próxima: <strong className="font-semibold text-white">{firstReward.name}</strong>
              </span>
              <span className="shrink-0 font-semibold text-brand">
                faltam {Math.max(0, firstReward.cost - welcome)}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="progress-grow h-full rounded-full bg-gradient-to-r from-[#FF9000] to-[#D67200]"
                style={{ width: `${Math.max(pct, 6)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
