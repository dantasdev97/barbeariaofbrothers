/** Meses do Club, sempre na hora de Lisboa. Sem dependências do servidor. */

const TZ = "Europe/Lisbon";
/** O mês (hora de Lisboa) como "2026-12-01". */
export function monthKey(d: Date = new Date()): string {
  const [y, m] = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
  })
    .format(d)
    .split("-");
  return `${y}-${m}-01`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 10);
}

export function isMonthKey(v: string | undefined | null): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])-01$/.test(v);
}

/** "dezembro" ou, com `year`, "dezembro de 2026". */
export function monthName(key: string, year = false): string {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "UTC",
    month: "long",
    ...(year ? { year: "numeric" } : {}),
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** Dias que faltam para o mês acabar (hora de Lisboa), contando com hoje. */
export function daysLeftInMonth(d: Date = new Date()): number {
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(d)
    .split("-")
    .map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - day + 1;
}
