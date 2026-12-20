import { useId } from "react";
import { LEVEL_BY_KEY, type LevelKey } from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * Selo do nível: hexágono de metal com 1, 2 ou 3 divisas.
 *
 * A forma muda com o nível (número de divisas), não só a cor — lê-se sem
 * distinguir bronze de ouro. SVG inline, sem imagens: fica nítido de 20px a
 * 96px e não custa pedidos.
 */

const METAL: Record<LevelKey, { from: string; to: string; edge: string; ink: string }> = {
  bronze: { from: "#D99A5E", to: "#8C5523", edge: "#6E4019", ink: "#5A3311" },
  prata: { from: "#EEF1F4", to: "#8E96A3", edge: "#6B7380", ink: "#4B525C" },
  ouro: { from: "#FBD866", to: "#C99A1E", edge: "#9C7410", ink: "#7A5A08" },
};

// Divisas centradas verticalmente: 1 → 21, 2 → 17/25, 3 → 13/21/29.
const CHEVRON_Y: Record<1 | 2 | 3, number[]> = {
  1: [18],
  2: [14, 22],
  3: [10.5, 18, 25.5],
};

export function LevelBadge({
  level,
  size = 32,
  className,
  title,
}: {
  level: LevelKey;
  /** Píxeis. 20 em listas, 32 no cartão, 88 na celebração. */
  size?: number;
  className?: string;
  /** Sem título é decorativo (há texto ao lado a dizer o nível). */
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const m = METAL[level];
  const def = LEVEL_BY_KEY[level];

  return (
    <svg
      viewBox="0 0 40 44"
      width={size}
      height={(size * 44) / 40}
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m.from} />
          <stop offset="1" stopColor={m.to} />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M20 2.5 37 12v20L20 41.5 3 32V12Z"
        fill={`url(#m${id})`}
        stroke={m.edge}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Luz no topo: o metal ganha volume sem efeito 3D pesado. */}
      <path d="M20 5.5 34.5 13.6v6.4L20 12 5.5 20v-6.4Z" fill={`url(#g${id})`} />
      {CHEVRON_Y[def.chevrons].map((y) => (
        <g key={y} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M12 ${y + 1} 20 ${y + 6.5} 28 ${y + 1}`} stroke={m.ink} strokeOpacity="0.35" strokeWidth="3.6" />
          <path d={`M12 ${y} 20 ${y + 5.5} 28 ${y}`} stroke="#fff" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}

const PILL_TONE: Record<LevelKey, string> = {
  bronze: "bg-[#F3E2D2] text-[#6E4019]",
  prata: "bg-[#E9ECF0] text-[#4B525C]",
  ouro: "bg-[#FBEFC4] text-[#7A5A08]",
};

/** Selo pequeno + nome, ao lado do nome do cliente. */
export function LevelPill({
  level,
  tone = "light",
  className,
}: {
  level: LevelKey;
  /** `dark` para pousar no cartão preto. */
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-[12.5px] font-semibold",
        tone === "dark" ? "bg-white/10 text-white ring-1 ring-inset ring-white/15" : PILL_TONE[level],
        className,
      )}
    >
      <LevelBadge level={level} size={17} />
      {LEVEL_BY_KEY[level].label}
    </span>
  );
}
