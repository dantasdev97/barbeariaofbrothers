import type { Hours, UnitRow } from "@/types/database.types";

/**
 * Leitura dos dados de unidade que vêm em texto livre da base de dados.
 *
 * A morada está guardada numa só coluna ("Av. Nossa Senhora de Fátima 46,
 * 2410-140 Leiria"). Partir aqui, em vez de duplicar a morada em código, mantém
 * a base de dados como única fonte: se a morada mudar no admin, título, H1,
 * JSON-LD e FAQ acompanham.
 */

export type ParsedAddress = {
  /** "Av. Nossa Senhora de Fátima 46" */
  street: string;
  /** "2410-140" */
  postalCode: string | null;
  /** "Leiria" */
  locality: string;
};

export function parseAddress(address: string | null | undefined): ParsedAddress | null {
  if (!address) return null;
  const [streetPart, ...rest] = address.split(",").map((s) => s.trim());
  const tail = rest.join(" ");
  const postal = tail.match(/\b(\d{4}-\d{3})\b/)?.[1] ?? null;
  const locality = tail.replace(/\b\d{4}-\d{3}\b/, "").trim() || "Leiria";
  return { street: streetPart, postalCode: postal, locality };
}

/**
 * Nome da rua sem número de porta, com a abreviatura "R." por extenso:
 * "Av. Nossa Senhora de Fátima", "Rua Vale de Lobos". É o que distingue as duas
 * unidades em títulos e H1 sem inventar nomes de bairro.
 */
export function streetLabel(unit: Pick<UnitRow, "address">): string | null {
  const parsed = parseAddress(unit.address);
  if (!parsed) return null;
  return parsed.street
    .replace(/\s+\d+[A-Za-z]?$/, "")
    .replace(/^R\.\s+/, "Rua ")
    .trim();
}

/**
 * Número da unidade ("1", "2"), como o seletor do header o mostra. Os nomes na
 * base de dados são "Barbearia Of Brothers" e "Barbearia Of Brothers 2", o que
 * fora da página da própria unidade se lê mal — "Unidade 2" é o que as pessoas
 * dizem.
 */
export function unitNumber(unit: Pick<UnitRow, "name" | "slug">): string {
  return unit.name.match(/(\d+)\s*$/)?.[1] ?? unit.slug.match(/(\d+)$/)?.[1] ?? "1";
}

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

/**
 * Resumo compacto do horário: "Seg — Sáb · 09:30 — 19:30".
 * Agrupa dias seguidos com o mesmo horário; dias fechados ficam de fora.
 */
export function summarizeHours(
  hours: Hours | null | undefined,
  dayNames: Record<DayKey, string>,
): string | null {
  if (!hours) return null;
  const runs: { from: DayKey; to: DayKey; slot: string }[] = [];
  for (const day of DAY_KEYS) {
    const s = hours[day];
    if (!s?.open || !s?.close) continue;
    const slot = `${s.open} — ${s.close}`;
    const last = runs[runs.length - 1];
    const prevDay = DAY_KEYS[DAY_KEYS.indexOf(day) - 1];
    if (last && last.slot === slot && last.to === prevDay) last.to = day;
    else runs.push({ from: day, to: day, slot });
  }
  if (!runs.length) return null;
  return runs
    .map((r) =>
      r.from === r.to
        ? `${dayNames[r.from]} · ${r.slot}`
        : `${dayNames[r.from]} — ${dayNames[r.to]} · ${r.slot}`,
    )
    .join(" · ");
}

export type OpenStatus =
  | { kind: "open"; time: string }
  | { kind: "opensToday"; time: string }
  | { kind: "opensOn"; day: DayKey; time: string };

const LISBON = "Europe/Lisbon";

/** Dia da semana e hora "HH:MM" em Lisboa, independentemente do fuso do servidor. */
export function lisbonNow(date = new Date()): { day: DayKey; hm: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LISBON,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = get("weekday").toLowerCase().slice(0, 3) as DayKey;
  return { day, hm: `${get("hour")}:${get("minute")}` };
}

/**
 * Estado de abertura a partir do horário semanal guardado na unidade.
 * Não conhece feriados — por isso a frase diz "fecha às", nunca "aberto hoje
 * o dia todo", e é recalculada no browser a cada minuto.
 */
export function openStatus(hours: Hours | null | undefined, date = new Date()): OpenStatus | null {
  if (!hours) return null;
  const { day, hm } = lisbonNow(date);
  const today = hours[day];
  if (today?.open && today?.close) {
    if (hm >= today.open && hm < today.close) return { kind: "open", time: today.close };
    if (hm < today.open) return { kind: "opensToday", time: today.open };
  }
  const start = DAY_KEYS.indexOf(day);
  for (let i = 1; i <= 7; i++) {
    const next = DAY_KEYS[(start + i) % 7];
    const slot = hours[next];
    if (slot?.open && slot?.close) return { kind: "opensOn", day: next, time: slot.open };
  }
  return null;
}

/**
 * Dígitos de um número de telefone com o indicativo de Portugal: no painel pode
 * estar "923 359 374" ou "+351923359374", e o `tel:`, o `wa.me` e o JSON-LD
 * precisam sempre do indicativo. Um número português tem 9 dígitos; com
 * outro tamanho, assume-se que já traz o indicativo do país.
 */
export function intlDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  return digits.length === 9 ? `351${digits}` : digits;
}

/** "+351 923 359 374": o formato internacional que a Google recomenda no JSON-LD. */
export function intlPhone(raw: string): string {
  const digits = intlDigits(raw);
  const pt = digits.match(/^351(\d{3})(\d{3})(\d{3})$/);
  return pt ? `+351 ${pt[1]} ${pt[2]} ${pt[3]}` : `+${digits}`;
}
