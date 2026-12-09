"use client";

import { CalendarDays } from "lucide-react";
import type { BarberRow, UnitRow } from "@/types/database.types";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";

type Props = {
  unit: Pick<UnitRow, "id" | "buk_url">;
  barber?: Pick<BarberRow, "id" | "name" | "buk_url">;
  className?: string;
  label?: string;
  /** De onde veio o clique, para o dashboard. */
  source?: string;
  /** Cor do botão. Por omissão, o laranja da marca. */
  tone?: "brand" | "ink";
  icon?: boolean;
};

/**
 * Botão de marcação: abre o Buk da unidade (ou do barbeiro, se tiver agenda
 * própria) e regista o clique. O link segue tal como está no painel.
 */
export function BookingButton({ unit, barber, className, label, source, tone = "brand", icon = true }: Props) {
  const { t, tr } = useT();
  const href = barber?.buk_url ?? unit.buk_url;
  if (!href) return null;

  const text =
    label ??
    (barber ? tr(t.site.team.bookWith, { name: barber.name.split(" ")[0] }) : t.site.hero.primary);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackEvent({
          type: "booking_click",
          unit_id: unit.id,
          ref_id: barber?.id ?? null,
          meta: { source: source ?? (barber ? "barber-card" : "page") },
        })
      }
      className={cn("btn", tone === "ink" ? "btn-ink" : "btn-brand", className)}
    >
      {icon && <CalendarDays className="h-[18px] w-[18px]" />}
      {text}
    </a>
  );
}
