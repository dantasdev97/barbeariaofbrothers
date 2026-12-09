import { cn } from "@/lib/utils";

/**
 * Esqueletos das secções do painel.
 *
 * Têm a forma e o tamanho do que vão substituir — os cartões de indicadores
 * (`MetricCard`) e os painéis de lista (`ActivityFeed`, `TopPages`) — para
 * que nada salte quando os dados chegam. O título do painel aparece logo,
 * porque já se sabe qual é; só o conteúdo espera.
 *
 * `motion-safe:`: quem pediu menos movimento vê os blocos parados.
 */

const block = "rounded-md bg-muted motion-safe:animate-pulse";

export function MetricCardsSkeleton({
  count = 4,
  withSeries = true,
  className,
}: {
  count?: number;
  /** Os cartões com gráfico têm uma faixa de 32px por baixo do número. */
  withSeries?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-bg-surface p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className={cn(block, "h-3 w-32")} />
            <div className={cn(block, "h-7 w-7 rounded-lg")} />
          </div>
          <div className={cn("mt-3 flex items-baseline gap-3", withSeries && "mb-3")}>
            <div className={cn(block, "h-8 w-16")} />
            <div className={cn(block, "h-5 w-24 rounded-full")} />
          </div>
          {withSeries && <div className={cn(block, "h-8 w-full")} />}
        </div>
      ))}
    </div>
  );
}

export function PanelSkeleton({
  title,
  subtitle,
  rows = 6,
  variant = "list",
  className,
}: {
  title: string;
  subtitle?: string;
  rows?: number;
  /** `list`: linhas com miniatura (actividade, movimentos). `bars`: ranking. */
  variant?: "list" | "bars";
  className?: string;
}) {
  return (
    <section
      aria-busy="true"
      aria-label={`${title} — a carregar`}
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-bg-surface",
        className,
      )}
    >
      <div className="px-5 py-4 sm:px-6 sm:py-[18px]">
        <h2 className="font-heading text-base font-semibold tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {variant === "list" ? (
        <ul aria-hidden>
          {Array.from({ length: rows }, (_, i) => (
            <li
              key={i}
              className="flex items-center gap-3 border-t border-border px-4 py-2.5 sm:px-6"
            >
              <div className={cn(block, "h-10 w-10 shrink-0 rounded-lg")} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className={cn(block, "h-3.5 w-2/5")} />
                <div className={cn(block, "h-3 w-3/5")} />
              </div>
              <div className={cn(block, "h-3 w-10 shrink-0")} />
            </li>
          ))}
        </ul>
      ) : (
        <ol aria-hidden className="border-t border-border px-5 py-2 sm:px-6">
          {Array.from({ length: rows }, (_, i) => (
            <li key={i} className="py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className={cn(block, "h-3.5 w-1/2")} />
                <div className={cn(block, "h-3 w-8")} />
              </div>
              <div className={cn(block, "mt-1.5 h-1 w-full rounded-full")} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
