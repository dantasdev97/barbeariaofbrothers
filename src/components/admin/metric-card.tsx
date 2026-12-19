"use client";

import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "@/components/admin/animated-number";

export type MetricTone = "brand" | "green" | "blue" | "mute";

/**
 * Paleta por tom. As cores do traço são literais e não os tokens
 * `--chart-*`: no tema deste projeto essa rampa é toda laranja, por isso um
 * cartão "verde" saía com ícone verde e gráfico laranja. Cada tom tem de ler
 * como uma cor só.
 */
const TONE: Record<MetricTone, { badge: string; text: string; line: string; icon: string }> = {
  brand: {
    badge: "bg-brand/15 text-brand",
    text: "text-brand",
    line: "#F39200",
    icon: "bg-brand/10 text-brand",
  },
  green: {
    badge: "bg-emerald-500/15 text-emerald-600",
    text: "text-emerald-600",
    line: "#10b981",
    icon: "bg-emerald-500/10 text-emerald-600",
  },
  blue: {
    badge: "bg-blue-500/15 text-blue-600",
    text: "text-blue-600",
    line: "#3b82f6",
    icon: "bg-blue-500/10 text-blue-600",
  },
  mute: {
    badge: "bg-muted text-muted-foreground",
    text: "text-muted-foreground",
    line: "#94a3b8",
    icon: "bg-muted text-muted-foreground",
  },
};

/**
 * Constrói os paths do sparkline num viewBox 100×32.
 *
 * SVG à mão em vez de uma biblioteca de gráficos: para 30 pontos sem eixos,
 * sem tooltip e sem interacção, uma polyline chega. Evita ~100kb de JS no
 * cliente e o aviso de SSR do recharts (que mede largura 0 no servidor e
 * só desenha depois de hidratar).
 */
function buildSparkline(series?: number[]) {
  if (!series || series.length < 2) return null;

  const max = Math.max(...series);
  const min = Math.min(...series);
  const span = max - min || 1;
  const stepX = 100 / (series.length - 1);
  // 1px de margem em cima e em baixo para o traço não ser cortado.
  const points = series.map((v, i) => {
    const x = i * stepX;
    const y = 31 - ((v - min) / span) * 30;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  return {
    line: `M${points.join("L")}`,
    area: `M0,32L${points.join("L")}L100,32Z`,
  };
}

/**
 * Variação face ao período anterior, em %. `null` quando não há base de
 * comparação (o anterior foi zero) — "+∞%" não diz nada a ninguém.
 */
export function percentDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "brand",
  series,
  icon,
  delta,
  deltaLabel = "vs. período anterior",
  className,
}: {
  label: string;
  value: number;
  /** Texto curto por baixo do valor (ex. "cliques em marcar"). */
  hint?: string;
  tone?: MetricTone;
  /**
   * Série real para o sparkline — um ponto por dia. Omitir quando a métrica
   * não tem história; é preferível não mostrar gráfico nenhum a desenhar um
   * padrão inventado que o utilizador vai ler como informação.
   */
  series?: number[];
  /**
   * Ícone **já renderizado** (`<Gift className="h-4 w-4" />`), não o
   * componente. Este cartão é client component e quem o usa são páginas
   * server — passar o componente atravessaria a fronteira como função e
   * rebenta na serialização; um elemento React passa sem problema.
   */
  icon?: ReactNode;
  /** Variação em % face ao período anterior (ver `percentDelta`). */
  delta?: number | null;
  deltaLabel?: string;
  className?: string;
}) {
  const t = TONE[tone];
  const spark = buildSparkline(series);
  const gradientId = `spark-${tone}-${label.replace(/\W/g, "")}`;

  return (
    <div
      className={cn(
        // Compacto no telemóvel, para caberem dois por linha: a pergunta "como
        // está a correr?" responde-se com os quatro números à vista, sem
        // scroll. Antes cada cartão ocupava a largura toda.
        "relative flex h-full flex-col overflow-hidden rounded-[20px] border border-border/70 bg-bg-surface p-4 sm:p-5",
        "transition-[border-color,box-shadow] duration-200 ease-out-strong",
        "hover-fine:hover:border-brand/30 hover-fine:hover:shadow-premium",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        {icon && (
          <div className={cn("shrink-0 rounded-lg p-1.5", t.icon)}>{icon}</div>
        )}
        <span className="min-w-0 truncate text-[12px] font-semibold leading-tight text-muted-foreground sm:text-[12.5px]">
          {label}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <div className="font-heading text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-[32px]">
          <AnimatedNumber value={value} />
        </div>
        {delta !== undefined && <DeltaPill delta={delta} label={deltaLabel} />}
      </div>

      {hint && (
        <p className={cn("mt-1.5 truncate text-[12px] font-medium", t.text)}>
          {hint}
        </p>
      )}

      {/* A faixa do gráfico só existe quando há gráfico. Reservar sempre 32px
       * deixava os cartões sem série com um vazio por baixo do número. */}
      {spark && (
        <div className="-mx-1 mt-auto h-8 pt-3 sm:h-10">
          <svg
            viewBox="0 0 100 32"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={t.line} stopOpacity={0.3} />
                <stop offset="100%" stopColor={t.line} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={spark.area} fill={`url(#${gradientId})`} />
            <path
              d={spark.line}
              fill="none"
              stroke={t.line}
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="draw-line"
              pathLength={1}
            />
          </svg>
        </div>
      )}
    </div>
  );
}

function DeltaPill({ delta, label }: { delta: number | null; label: string }) {
  if (delta === null) {
    return (
      <span className="text-[11.5px] font-medium text-muted-foreground" title={label}>
        novo
      </span>
    );
  }
  const up = delta > 0;
  const flat = delta === 0;
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums",
        flat
          ? "bg-muted text-muted-foreground"
          : up
            ? "bg-emerald-500/12 text-emerald-600"
            : "bg-red-500/10 text-red-600",
      )}
    >
      <span aria-hidden>{flat ? "=" : up ? "↑" : "↓"}</span>
      {Math.abs(delta)}%<span className="sr-only"> {label}</span>
    </span>
  );
}
