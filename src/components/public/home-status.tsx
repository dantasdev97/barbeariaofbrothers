"use client";

import { useEffect, useState } from "react";
import type { Hours } from "@/types/database.types";
import { DAY_KEYS, openStatus, type OpenStatus } from "@/lib/unit-info";
import { useT } from "@/components/public/locale-provider";
import { StatusPill } from "@/components/public/open-status";

type UnitHours = { number: string; hours: Hours | null };

/**
 * Estado de abertura das casas todas, numa linha: "As duas abertas · até às
 * 19:30". Calculado a partir do horário de cada uma, e recalculado a cada
 * minuto no browser (o servidor pode estar noutro fuso).
 */
export function HomeStatus({ units, className }: { units: UnitHours[]; className?: string }) {
  const { t, tr, locale } = useT();
  const read = () => units.map((u) => ({ number: u.number, status: openStatus(u.hours) }));
  const [state, setState] = useState(read);

  useEffect(() => {
    const tick = () => setState(read());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);

  const known = state.filter(
    (s): s is { number: string; status: OpenStatus } => s.status !== null,
  );
  if (!known.length) return null;

  const h = t.site.home;
  const open = known.filter((s) => s.status.kind === "open");
  let label: string;

  if (open.length === known.length && known.length > 1) {
    // Fecham a horas diferentes? Vale a mais cedo: é até aí que as duas estão abertas.
    const time = open.map((s) => s.status.time).sort()[0];
    label = tr(h.bothOpen, { time });
  } else if (open.length) {
    label = tr(h.oneOpen, { n: open[0].number, time: open[0].status.time });
  } else {
    // Todas fechadas: a próxima a abrir.
    const now = new Date();
    const today = DAY_KEYS[(now.getDay() + 6) % 7];
    const rank = (s: OpenStatus) =>
      s.kind === "opensToday" ? 0 : s.kind === "opensOn" ? ((DAY_KEYS.indexOf(s.day) - DAY_KEYS.indexOf(today) + 7) % 7 || 7) : 99;
    const next = [...known].sort(
      (a, b) => rank(a.status) - rank(b.status) || a.status.time.localeCompare(b.status.time),
    )[0].status;
    const dayName =
      next.kind === "opensOn"
        ? locale === "en" || locale === "de"
          ? t.contato.days[next.day]
          : t.contato.days[next.day].toLocaleLowerCase(locale)
        : t.site.visit.today;
    label = tr(h.allClosed, { day: dayName, time: next.time });
  }

  return <StatusPill open={open.length > 0} label={label} className={className} />;
}
