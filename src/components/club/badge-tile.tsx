import { Armchair, CalendarHeart, Camera, Check, Crown, Gift, Lock, MapPinned, Scissors } from "lucide-react";
import type { BadgeId, ClubBadge } from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * Um distintivo do Club. Os por ganhar ficam em silhueta, com a regra à
 * vista ("10 visitas") — não há segredos sobre como se ganha.
 */

/** Pente — não há no lucide; desenhado no mesmo traço. */
function CombIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3.5 15.5 15.5 3.5l5 5-12 12Z" />
      <path d="m7 12 2.5 2.5M9.5 9.5 12 12M12 7l2.5 2.5M14.5 4.5 17 7" />
    </svg>
  );
}

/** Navalha de barbeiro — idem. */
function RazorIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 14.5 12.5 5c1.5-1.5 4-1 4.5 1L7.5 15.5Z" />
      <path d="m10 13 9.5 6.5" />
      <circle cx="9.3" cy="12.2" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function BadgeIcon({ id, className }: { id: BadgeId; className?: string }) {
  const p = { className, "aria-hidden": true } as const;
  switch (id) {
    case "primeira-visita":
      return <Scissors {...p} />;
    case "visitas-10":
      return <CombIcon {...p} />;
    case "visitas-25":
      return <RazorIcon {...p} />;
    case "visitas-50":
      return <Armchair {...p} />;
    case "um-ano":
      return <CalendarHeart {...p} />;
    case "explorador":
      return <MapPinned {...p} />;
    case "primeira-troca":
      return <Gift {...p} />;
    case "seguidor":
      return <Camera {...p} />;
    case "coroa":
      return <Crown {...p} />;
  }
}

export function BadgeTile({
  badge,
  isNew = false,
  className,
}: {
  badge: ClubBadge;
  isNew?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center",
        badge.earned
          ? "border-border/70 bg-white"
          : "border-dashed border-border bg-transparent",
        isNew && "animate-badge-pop border-brand/60 ring-2 ring-brand/20",
        className,
      )}
      aria-label={`${badge.label}${badge.earned ? ", conquistado" : `, por conquistar: ${badge.rule}`}`}
      role="img"
    >
      <BadgeIcon
        id={badge.id}
        className={cn("h-7 w-7", badge.earned ? "text-ink" : "text-muted-foreground/45")}
      />
      <span
        className={cn(
          "line-clamp-2 text-[11.5px] font-semibold leading-tight",
          badge.earned ? "text-foreground" : "text-muted-foreground/80",
        )}
      >
        {badge.earned ? badge.label : badge.rule}
      </span>
      {badge.earned ? (
        <span aria-hidden className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-brand text-ink">
          <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
        </span>
      ) : (
        <Lock aria-hidden className="absolute right-2 top-2 h-3 w-3 text-muted-foreground/50" />
      )}
      {isNew && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-brand px-1.5 py-px text-[10px] font-bold text-ink">
          Novo
        </span>
      )}
    </div>
  );
}
