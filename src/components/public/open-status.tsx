"use client";

import { useEffect, useState } from "react";
import type { Hours } from "@/types/database.types";
import { openStatus, type OpenStatus } from "@/lib/unit-info";
import { useT } from "@/components/public/locale-provider";
import { cn } from "@/lib/utils";

/**
 * Selo de abertura, calculado a partir do horário real da unidade.
 *
 * Renderiza no servidor (sem salto de layout) e volta a calcular no browser a
 * cada minuto — o servidor pode estar noutro fuso e a página pode ficar aberta
 * horas.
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

  return <StatusPill open={isOpen} label={label} className={className} />;
}

/** A pílula em si, para a home poder mostrar o estado das duas casas juntas. */
export function StatusPill({ open, label, className }: { open: boolean; label: string; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex min-h-10 items-center gap-2.5 rounded-full border border-border bg-card px-4 text-[15px] font-medium text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-2 w-2 shrink-0 rounded-full transition-colors duration-200",
          open ? "bg-good shadow-[0_0_0_4px_rgba(22,163,74,0.16)]" : "bg-muted-foreground/50",
        )}
      />
      <span suppressHydrationWarning>{label}</span>
    </div>
  );
}
