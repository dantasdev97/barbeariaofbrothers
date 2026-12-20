import { progressLabel, type ClubStatus } from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * Progresso para o próximo nível. Texto calmo ("Mais 2 visitas para Ouro"),
 * barra fina que cresce da esquerda uma vez. Nunca contagem decrescente nem
 * vermelho — o Club reconhece, não pressiona.
 */
export function LevelProgress({
  status,
  tone = "light",
  showCount = true,
  className,
}: {
  status: Pick<ClubStatus, "level" | "next" | "visitsYear">;
  tone?: "light" | "dark";
  /** "8 / 12" à direita. Só o próprio cliente (ou o staff) vê. */
  showCount?: boolean;
  className?: string;
}) {
  const { next } = status;
  const pct = next ? next.pct : 100;
  const dark = tone === "dark";

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
        <span className={cn("min-w-0 truncate font-medium", dark ? "text-white/85" : "text-foreground")}>
          {progressLabel(status)}
        </span>
        {showCount && next && (
          <span className={cn("shrink-0 tabular-nums", dark ? "text-white/60" : "text-muted-foreground")}>
            {status.visitsYear} / {next.level.minVisits}
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label="Progresso para o próximo nível"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={cn("mt-2 h-1.5 overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-black/[0.07]")}
      >
        <div
          className="h-full origin-left animate-level-fill rounded-full bg-brand"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
