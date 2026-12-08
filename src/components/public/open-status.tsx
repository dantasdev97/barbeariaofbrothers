"use client";

import { useEffect, useState } from "react";
import type { Hours } from "@/types/database.types";
import { openStatus, type OpenStatus } from "@/lib/unit-info";
import { useT } from "@/components/public/locale-provider";
import { cn } from "@/lib/utils";

/**
 * Selo de abertura do hero, calculado a partir do horário real da unidade.
 *
 * Substitui o texto fixo "Aberto hoje · 09:30 — 19:30", que aparecia também ao
 * domingo e nos feriados. Renderiza no servidor (sem salto de layout) e volta a
 * calcular no browser a cada minuto — o servidor pode estar noutro fuso e a
 * página pode ficar aberta horas.
 */
export function OpenStatusBadge({ hours, className }: { hours: Hours | null; className?: string }) {
  const { t, tr, locale } = useT();
  const [status, setStatus] = useState<OpenStatus | null>(() => openStatus(hours));

  useEffect(() => {
    const tick = () => setStatus(openStatus(hours));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [hours]);

  if (!status) return null;

  const isOpen = status.kind === "open";
  let label: string;
  if (status.kind === "open") label = tr(t.hero.openUntil, { time: status.time });
  else if (status.kind === "opensToday") label = tr(t.hero.opensToday, { time: status.time });
  else {
    const name = t.contato.days[status.day];
    // Nomes de dias em minúscula a meio da frase em pt/fr/es; en/de mantêm a maiúscula.
    const day = locale === "en" || locale === "de" ? name : name.toLocaleLowerCase(locale);
    label = tr(t.hero.opensOn, { day, time: status.time });
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-bg-surface/90 px-4 py-2 text-xs font-medium text-foreground/70 backdrop-blur-sm",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 rounded-full transition-colors duration-200",
          isOpen
            ? "bg-green-500 shadow-[0_0_0_3px_rgba(34,197,94,0.2)]"
            : "bg-muted-foreground/60",
        )}
      />
      <span suppressHydrationWarning>{label}</span>
    </div>
  );
}
