import { TZ } from "@/lib/date-range";

/**
 * Of Brothers Club — níveis e distintivos.
 *
 * Tudo é **calculado** a partir de `loyalty_transactions`; não há tabela nova.
 * Ver `docs/of-brothers-club/plano.md`.
 *
 * Regra central: o nível conta **visitas**, não pontos nem euros. Uma visita
 * é um dia (no fuso de Lisboa) com pelo menos um serviço lançado pelo
 * barbeiro (`type = 'earn'`). Corte + barba no mesmo dia = 1 visita. Assim
 * quem gasta mais tem mais pontos para recompensas, mas não sobe mais depressa,
 * e trocar uma recompensa nunca faz descer de nível.
 *
 * Ficheiro puro (sem `server-only`): os tipos e as constantes também servem
 * aos componentes de cliente.
 */

export type LevelKey = "bronze" | "prata" | "ouro";

export type LevelDef = {
  key: LevelKey;
  label: string;
  /** Visitas nos últimos 12 meses para lá chegar. */
  minVisits: number;
  /** Divisas no selo: a forma muda com o nível, não só a cor. */
  chevrons: 1 | 2 | 3;
};

export const LEVELS: readonly LevelDef[] = [
  { key: "bronze", label: "Bronze", minVisits: 0, chevrons: 1 },
  { key: "prata", label: "Prata", minVisits: 6, chevrons: 2 },
  { key: "ouro", label: "Ouro", minVisits: 12, chevrons: 3 },
] as const;

export const LEVEL_BY_KEY: Record<LevelKey, LevelDef> = {
  bronze: LEVELS[0],
  prata: LEVELS[1],
  ouro: LEVELS[2],
};

/** Janela do nível: fidelidade atual, não histórica. */
export const LEVEL_WINDOW_DAYS = 365;

export type BadgeId =
  | "primeira-visita"
  | "visitas-10"
  | "visitas-25"
  | "visitas-50"
  | "um-ano"
  | "explorador"
  | "primeira-troca"
  | "seguidor"
  | "coroa";

export type BadgeDef = {
  id: BadgeId;
  label: string;
  /** A regra, à vista mesmo antes de o ganhar. */
  rule: string;
};

export const BADGES: readonly BadgeDef[] = [
  { id: "primeira-visita", label: "Primeira visita", rule: "1.ª visita" },
  { id: "visitas-10", label: "10 visitas", rule: "10 visitas" },
  { id: "visitas-25", label: "25 visitas", rule: "25 visitas" },
  { id: "visitas-50", label: "50 visitas", rule: "50 visitas" },
  { id: "um-ano", label: "Um ano connosco", rule: "1 ano de cartão" },
  { id: "explorador", label: "Explorador", rule: "Visitar 2 barbearias" },
  { id: "primeira-troca", label: "Primeira troca", rule: "Trocar pontos" },
  { id: "seguidor", label: "Seguidor", rule: "Seguir no Instagram" },
  { id: "coroa", label: "Coroa do mês", rule: "1.º no ranking de um mês" },
] as const;

export type ClubBadge = BadgeDef & { earned: boolean };

export type ClubStatus = {
  level: LevelDef;
  /** Visitas nos últimos 12 meses (conta para o nível). */
  visitsYear: number;
  /** Visitas de sempre (conta para os distintivos). */
  visitsTotal: number;
  /** `null` quando já está no Ouro. */
  next: { level: LevelDef; missing: number; pct: number } | null;
  /** Já houve visita hoje — a próxima de hoje não conta outra vez. */
  visitedToday: boolean;
  badges: ClubBadge[];
};

type TxLike = {
  type: string;
  unit_id: string;
  created_at: string;
  bonus_kind?: string | null;
};

const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function levelFor(visitsYear: number): LevelDef {
  let current = LEVELS[0];
  for (const l of LEVELS) if (visitsYear >= l.minVisits) current = l;
  return current;
}

export function nextLevelInfo(visitsYear: number): ClubStatus["next"] {
  const current = levelFor(visitsYear);
  const next = LEVELS[LEVELS.indexOf(current) + 1];
  if (!next) return null;
  const span = next.minVisits - current.minVisits;
  const done = visitsYear - current.minVisits;
  return {
    level: next,
    missing: next.minVisits - visitsYear,
    pct: Math.max(0, Math.min(100, Math.round((done / span) * 100))),
  };
}

/**
 * O estado do cliente no Club.
 *
 * `now` vem de quem chama (no servidor) para o resultado não depender do
 * relógio do browser — e não dar avisos de hidratação.
 */
export function computeClub(
  txs: TxLike[],
  opts: {
    now: Date;
    memberSince: string | null;
    instagram?: boolean;
    /** Coroas válidas (ranking mensal). Vêm de `club_crowns`, não das transações. */
    crowns?: number;
  },
): ClubStatus {
  const since = opts.now.getTime() - LEVEL_WINDOW_DAYS * 86_400_000;
  const today = dayKey.format(opts.now);

  const allDays = new Set<string>();
  const yearDays = new Set<string>();
  const units = new Set<string>();
  let redeemed = false;
  let instagram = !!opts.instagram;

  for (const t of txs) {
    if (t.type === "earn") {
      const at = new Date(t.created_at);
      const key = dayKey.format(at);
      allDays.add(key);
      if (at.getTime() >= since) yearDays.add(key);
      units.add(t.unit_id);
    } else if (t.type === "redeem") {
      redeemed = true;
    } else if (t.type === "bonus" && t.bonus_kind === "instagram") {
      instagram = true;
    }
  }

  const visitsYear = yearDays.size;
  const visitsTotal = allDays.size;
  const oneYear =
    !!opts.memberSince &&
    opts.now.getTime() - new Date(opts.memberSince).getTime() >= LEVEL_WINDOW_DAYS * 86_400_000;

  const earned: Record<BadgeId, boolean> = {
    "primeira-visita": visitsTotal >= 1,
    "visitas-10": visitsTotal >= 10,
    "visitas-25": visitsTotal >= 25,
    "visitas-50": visitsTotal >= 50,
    "um-ano": oneYear && visitsTotal >= 1,
    explorador: units.size >= 2,
    "primeira-troca": redeemed,
    seguidor: instagram,
    coroa: (opts.crowns ?? 0) > 0,
  };

  return {
    level: levelFor(visitsYear),
    visitsYear,
    visitsTotal,
    next: nextLevelInfo(visitsYear),
    visitedToday: yearDays.has(today),
    badges: BADGES.map((b) => ({ ...b, earned: earned[b.id] })),
  };
}

/** "Mais 2 visitas para Prata" / "Nível máximo · Ouro". */
export function progressLabel(status: Pick<ClubStatus, "level" | "next">): string {
  if (!status.next) return `Nível máximo · ${status.level.label}`;
  const n = status.next.missing;
  return `Mais ${n} ${n === 1 ? "visita" : "visitas"} para ${status.next.level.label}`;
}
