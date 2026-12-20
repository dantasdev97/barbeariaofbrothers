import { LevelBadge } from "@/components/club/level-badge";
import type { LevelKey } from "@/lib/club/levels";

/**
 * Selo do nível dentro de um anel de progresso. O anel desenha-se uma vez
 * (700ms) até ao valor; no nível máximo fecha-se a 100%.
 */
export function LevelRing({
  level,
  pct,
  size = 48,
}: {
  level: LevelKey;
  /** 0–100. */
  pct: number;
  size?: number;
}) {
  const value = Math.max(0, Math.min(100, pct));
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r="21.5" fill="none" stroke="currentColor" strokeWidth="3" className="text-black/[0.07]" />
        <circle
          cx="24"
          cy="24"
          r="21.5"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100 100"
          className="animate-ring-fill"
          style={{ strokeDashoffset: 100 - value, "--ring-to": 100 - value } as React.CSSProperties}
        />
      </svg>
      <LevelBadge level={level} size={Math.round(size * 0.58)} />
    </span>
  );
}
