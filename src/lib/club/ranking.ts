import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { levelFor, type LevelKey } from "@/lib/club/levels";
import { rankName } from "@/lib/club/preferences";
import { CLUB_RANKING_TAG } from "@/lib/club/tags";
import { daysLeftInMonth, monthKey, monthName, shiftMonth } from "@/lib/club/month";

export { isMonthKey, monthKey, monthName, shiftMonth } from "@/lib/club/month";
import type { ClubBoardRow } from "@/types/database.types";
import type { RankEntry } from "@/components/club/rank";
import type { ClubRankingSummary } from "@/lib/club/summary";

/**
 * Ranking mensal do Of Brothers Club.
 *
 * Ordem: **pontos ganhos no mês** (serviços, bónus e acertos; trocar
 * pontos não faz descer). Vêm de `club_month_points_board` (migração 0021),
 * que só o service_role pode chamar. Sem a 0021 usa a `club_month_board`
 * (0019), por visitas, como antes. Este módulo é a única porta: decide o
 * que cada um vê.
 *
 * - **Público** (`getPublicRanking`): posição, nome abreviado, avatar e
 *   nível de quem autorizou. Nunca pontos, visitas, datas ou serviços de outros.
 * - **O próprio**: a sua posição e os seus pontos, só para si.
 * - **Admin** (`getAdminBoard`): tudo, incluindo quem não participa.
 *
 * Sem a migração aplicada tudo devolve `available: false` e o site mostra
 * "O ranking abre em breve" — nunca um erro.
 */

/** O quadro fica 5 minutos em cache; registar um serviço expira-o na hora. */
const BOARD_TTL = 300;

// ─────────────────────────────────────────────────────────────────────────
// Quadro do mês
// ─────────────────────────────────────────────────────────────────────────

export type BoardRow = ClubBoardRow & {
  level: LevelKey;
  /** Autorizou e não foi excluído: conta para o ranking e para a coroa. */
  eligible: boolean;
};

export type Board = {
  available: boolean;
  month: string;
  /** `visits` só enquanto a 0021 não corre (quadro antigo). */
  metric: "points" | "visits";
  rows: BoardRow[];
};

/** Função ou tabela ainda não criada: a 0019 não correu. */
function isMissing(error: { code?: string; message?: string }) {
  return (
    ["PGRST202", "PGRST205", "42883", "42P01", "42703"].includes(error.code ?? "") ||
    /does not exist|could not find/i.test(error.message ?? "")
  );
}

async function fetchBoard(unitId: string, month: string): Promise<Board> {
  try {
    const sb = createAdminClient();
    const args = { p_unit: unitId, p_month: month };
    let metric: Board["metric"] = "points";
    let res = await sb.rpc("club_month_points_board", args);
    if (res.error && isMissing(res.error)) {
      // A 0021 ainda não correu: o quadro antigo, por visitas.
      metric = "visits";
      res = await sb.rpc("club_month_board", args);
    }
    if (res.error) {
      if (!isMissing(res.error)) console.error("[club] quadro do mês:", res.error.message);
      return { available: false, month, metric, rows: [] };
    }
    const rows = ((res.data ?? []) as ClubBoardRow[]).map((r) => ({
      ...r,
      points: metric === "points" ? r.points : r.visits,
      level: levelFor(r.visits_year).key,
      eligible: r.opted_in && !r.excluded,
    }));
    return { available: true, month, metric, rows };
  } catch (err) {
    // Sem as chaves do Supabase (build local, pré-visualizações).
    console.error("[club] quadro indisponível:", err instanceof Error ? err.message : err);
    return { available: false, month, metric: "points", rows: [] };
  }
}

/**
 * Quadro em cache. Guarda nomes completos e contagens, mas é cache do
 * servidor: só sai daqui pelo que as funções abaixo projetam.
 */
const cachedBoard = unstable_cache(fetchBoard, ["club-board-v2"], {
  revalidate: BOARD_TTL,
  tags: [CLUB_RANKING_TAG],
});

const getBoard = cache((unitId: string, month: string) => cachedBoard(unitId, month));

type Participant = { client_id: string; name: string; avatar_url: string | null; visits_year: number };

/**
 * Quem participa numa unidade, com ou sem visitas este mês (migração 0020).
 * Sem a função na base devolve lista vazia: o quadro mostra só quem já tem
 * visitas, como antes.
 */
async function fetchParticipants(unitId: string): Promise<Participant[]> {
  try {
    const sb = createAdminClient();
    const { data, error } = await sb.rpc("club_unit_participants", { p_unit: unitId });
    if (error) {
      if (!isMissing(error)) console.error("[club] club_unit_participants:", error.message);
      return [];
    }
    return (data ?? []) as Participant[];
  } catch {
    return [];
  }
}

const cachedParticipants = unstable_cache(fetchParticipants, ["club-participants-v1"], {
  revalidate: BOARD_TTL,
  tags: [CLUB_RANKING_TAG],
});

// ─────────────────────────────────────────────────────────────────────────
// Coroas
// ─────────────────────────────────────────────────────────────────────────

/** Meses já fechados nesta instância: evita perguntar à base a cada visita. */
const settled = new Set<string>();

/**
 * Fecha um mês numa unidade: a coroa vai para o 1.º lugar entre quem
 * autorizou e não foi excluído. Empate de pontos → coroa partilhada.
 *
 * Corre na primeira visita ao ranking ou ao cartão depois do fim do mês, e
 * marca o mês como fechado mesmo sem vencedor — quem autorizar mais tarde
 * não ganha um mês que já passou. Seguro com pedidos em paralelo: as duas
 * escritas ignoram duplicados.
 */
async function settleMonth(unitId: string, month: string) {
  const key = `${unitId}|${month}`;
  if (settled.has(key)) return;
  try {
    const sb = createAdminClient();
    const done = await sb
      .from("club_months")
      .select("month")
      .eq("unit_id", unitId)
      .eq("month", month)
      .maybeSingle();
    if (done.error) {
      if (!isMissing(done.error)) console.error("[club] club_months:", done.error.message);
      return;
    }
    if (done.data) {
      settled.add(key);
      return;
    }

    // Leitura fresca, sem cache: é a decisão final do mês.
    const board = await fetchBoard(unitId, month);
    if (!board.available) return;
    const eligible = board.rows.filter((r) => r.eligible);
    if (eligible.length > 0) {
      const top = Math.max(...eligible.map((r) => r.points));
      const winners = eligible.filter((r) => r.points === top);
      const crowns = await sb.from("club_crowns").upsert(
        winners.map((w) => ({
          unit_id: unitId,
          month,
          client_id: w.client_id,
          visits: w.visits,
          // A coluna só existe depois da 0021.
          ...(board.metric === "points" ? { points: w.points } : {}),
        })),
        { onConflict: "unit_id,month,client_id", ignoreDuplicates: true },
      );
      if (crowns.error) {
        console.error("[club] coroas:", crowns.error.message);
        return;
      }
    }
    const mark = await sb
      .from("club_months")
      .upsert({ unit_id: unitId, month }, { onConflict: "unit_id,month", ignoreDuplicates: true });
    if (mark.error) {
      console.error("[club] fechar mês:", mark.error.message);
      return;
    }
    settled.add(key);
  } catch (err) {
    console.error("[club] fechar mês:", err instanceof Error ? err.message : err);
  }
}

/** Garante que o mês passado está fechado nestas unidades. */
export const settlePreviousMonth = cache(async (unitIds: string[]) => {
  const prev = shiftMonth(monthKey(), -1);
  await Promise.all(unitIds.map((id) => settleMonth(id, prev)));
});

export type CrownRecord = {
  id: string;
  unit_id: string;
  month: string;
  client_id: string;
  visits: number;
  /** `null` nas coroas ganhas por visitas (antes da 0021). */
  points: number | null;
  revoked_at: string | null;
  revoked_reason: string | null;
};

/**
 * Coroas, sem cache: a tabela é pequena (uma ou duas linhas por unidade e
 * mês) e tem de mostrar logo a coroa acabada de atribuir.
 */
async function fetchCrowns(filter: { clientId?: string; unitId?: string; month?: string }) {
  try {
    const sb = createAdminClient();
    let q = sb
      .from("club_crowns")
      // `*`: a coluna `points` só existe depois da 0021.
      .select("*")
      .order("month", { ascending: false })
      .limit(200);
    if (filter.clientId) q = q.eq("client_id", filter.clientId);
    if (filter.unitId) q = q.eq("unit_id", filter.unitId);
    if (filter.month) q = q.eq("month", filter.month);
    const { data, error } = await q;
    if (error) {
      if (!isMissing(error)) console.error("[club] club_crowns:", error.message);
      return [] as CrownRecord[];
    }
    return ((data ?? []) as Partial<CrownRecord>[]).map((c) => ({
      ...(c as CrownRecord),
      points: c.points ?? null,
    }));
  } catch {
    return [] as CrownRecord[];
  }
}

/** Coroas válidas de um cliente (para o cartão e a ficha). */
export const getClientCrowns = cache(async (clientId: string) =>
  (await fetchCrowns({ clientId })).filter((c) => !c.revoked_at),
);

// ─────────────────────────────────────────────────────────────────────────
// Vistas
// ─────────────────────────────────────────────────────────────────────────

export type RankingViewer = {
  clientId: string;
  /**
   * A autorização tal como está **agora** na conta. A cache do quadro pode
   * ter até 5 minutos; com isto quem acabou de entrar no ranking vê-se logo.
   */
  optedIn: boolean | null;
};

export type PublicRanking = {
  available: boolean;
  month: string;
  /** Dias até o quadro recomeçar, contando com hoje. */
  daysLeft: number;
  /** Todos os participantes com pontos no mês, já projetados: nome abreviado, avatar, nível. */
  entries: RankEntry[];
  /**
   * Quem participa mas ainda não ganhou pontos este mês. Sem posição (`position: 0`):
   * por ordem alfabética, para não sugerir uma classificação que não existe.
   */
  waiting: RankEntry[];
  /** Com pontos no mês (os que disputam a coroa). */
  participants: number;
  /** Quem ganhou a coroa do mês passado nesta unidade ("André S."). */
  lastCrown: { month: string; names: string[] } | null;
  me: {
    optedIn: boolean;
    excluded: boolean;
    /** Pontos ganhos este mês nesta unidade. */
    points: number;
    position: number | null;
    /** A linha do próprio, para mostrar no fim quando não está no top 10. */
    entry: RankEntry | null;
  } | null;
};


export const getPublicRanking = cache(
  async (unitId: string, viewer?: RankingViewer | null): Promise<PublicRanking> => {
    const month = monthKey();
    const prev = shiftMonth(month, -1);
    await settlePreviousMonth([unitId]);
    const [board, prevCrowns, members] = await Promise.all([
      getBoard(unitId, month),
      fetchCrowns({ unitId, month: prev }),
      cachedParticipants(unitId),
    ]);

    const crownedIds = new Set(prevCrowns.filter((c) => !c.revoked_at).map((c) => c.client_id));

    const rows = board.rows.map((r) =>
      viewer && r.client_id === viewer.clientId
        ? { ...r, eligible: viewer.optedIn === true && !r.excluded }
        : r,
    );
    const eligible = rows.filter((r) => r.eligible);

    const toEntry = (r: BoardRow, position: number): RankEntry => {
      const isMe = !!viewer && r.client_id === viewer.clientId;
      return {
        position,
        name: rankName(r.name),
        avatar: r.avatar_url,
        level: r.level,
        crowned: crownedIds.has(r.client_id),
        isMe,
        detail: isMe ? `${r.points} pts` : undefined,
      };
    };

    // Todos os que escolheram participar: o cliente quer ver o quadro inteiro.
    // Numa barbearia são dezenas por mês, não milhares.
    const entries = eligible.map((r, i) => toEntry(r, i + 1));

    // Quem participa e ainda não tem pontos este mês. O próprio segue a
    // escolha atual (a cache pode ter até 5 minutos).
    const onBoard = new Set(rows.map((r) => r.client_id));
    const waiting = members
      .filter((m) => !onBoard.has(m.client_id))
      .filter((m) => !viewer || m.client_id !== viewer.clientId || viewer.optedIn === true)
      .map((m) => {
        const isMe = !!viewer && m.client_id === viewer.clientId;
        return {
          position: 0,
          name: rankName(m.name),
          avatar: m.avatar_url,
          level: levelFor(m.visits_year).key,
          crowned: crownedIds.has(m.client_id),
          isMe,
        } satisfies RankEntry;
      })
      .sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name, "pt"));

    // Nomes da coroa passada: só de quem ainda autoriza aparecer.
    let lastCrown: PublicRanking["lastCrown"] = null;
    if (crownedIds.size > 0) {
      const prevBoard = await getBoard(unitId, prev);
      const names = prevBoard.rows
        .filter((r) => crownedIds.has(r.client_id) && r.opted_in && !r.excluded)
        .map((r) => rankName(r.name));
      if (names.length > 0) lastCrown = { month: prev, names };
    }

    let me: PublicRanking["me"] = null;
    if (viewer) {
      const mine = rows.find((r) => r.client_id === viewer.clientId);
      const idx = mine ? eligible.indexOf(mine) : -1;
      me = {
        optedIn: viewer.optedIn === true,
        excluded: !!mine?.excluded,
        points: mine?.points ?? 0,
        position: idx >= 0 ? idx + 1 : null,
        entry: mine && idx >= 0 ? toEntry(mine, idx + 1) : null,
      };
    }

    return {
      available: board.available,
      month,
      daysLeft: daysLeftInMonth(),
      entries,
      waiting: board.available ? waiting : [],
      participants: eligible.length,
      lastCrown,
      me,
    };
  },
);

/** O quadro completo para o painel: sem cache, com nomes e contagens. */
export async function getAdminBoard(unitId: string, month: string) {
  if (month !== monthKey()) await settleMonth(unitId, month);
  const [board, crowns] = await Promise.all([
    fetchBoard(unitId, month),
    fetchCrowns({ unitId }),
  ]);
  return { ...board, crowns };
}

/**
 * O ranking e as coroas para o cartão do cliente, numa só chamada.
 * Fecha primeiro o mês passado em todas as casas do programa, para uma
 * coroa ganha noutra unidade já aparecer.
 */
export async function getClubCard(opts: {
  unit: { id: string; slug: string } | null;
  loyaltyUnitIds: string[];
  /** Nome curto de cada unidade ("Leiria Centro"), por id. */
  unitNames: Map<string, string>;
  clientId: string;
  optedIn: boolean | null;
}): Promise<{
  summary: ClubRankingSummary | null;
  crowns: number;
  ranking: PublicRanking | null;
  /** Ganhou a coroa do mês passado (em qualquer casa): usa-a no cartão. */
  holdsCrown: boolean;
}> {
  await settlePreviousMonth(opts.loyaltyUnitIds);
  const [ranking, crowns] = await Promise.all([
    opts.unit
      ? getPublicRanking(opts.unit.id, { clientId: opts.clientId, optedIn: opts.optedIn })
      : Promise.resolve(null),
    getClientCrowns(opts.clientId),
  ]);
  const crownLabels = crowns.map(
    (c) => `${monthName(c.month)} · ${opts.unitNames.get(c.unit_id) ?? "Of Brothers"}`,
  );
  const prev = shiftMonth(monthKey(), -1);
  const holdsCrown = crowns.some((c) => c.month === prev);
  if (!opts.unit || !ranking) {
    return { summary: null, crowns: crowns.length, ranking: null, holdsCrown };
  }
  return {
    crowns: crowns.length,
    ranking,
    holdsCrown,
    summary: {
      available: ranking.available,
      monthName: monthName(ranking.month),
      href: "#ranking",
      unitName: opts.unitNames.get(opts.unit.id) ?? "Of Brothers",
      position: ranking.me?.position ?? null,
      points: ranking.me?.points ?? 0,
      participants: ranking.participants + ranking.waiting.length,
      excluded: !!ranking.me?.excluded,
      crowns: crownLabels,
    },
  };
}
