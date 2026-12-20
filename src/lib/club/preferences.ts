/**
 * Preferências do cliente no Club: se já viu a apresentação e se autorizou
 * aparecer no ranking.
 *
 * Ficam nos metadados da conta de login (`auth.users.raw_user_meta_data`),
 * que o próprio cliente pode atualizar com `auth.updateUser` — sem tabela
 * nem coluna nova. O GoTrue funde as chaves (não apaga `full_name` nem
 * `avatar_url`). A função `club_month_board` (migração 0019) lê
 * `club_ranking` diretamente dos metadados, sem copiar nada.
 *
 * O consentimento é explícito: sem resposta (`null`) conta como **não**.
 */

export type ClubPrefs = {
  /** Já viu a apresentação do Club (em qualquer aparelho). */
  onboarded: boolean;
  /**
   * A última versão da apresentação que viu: 0 nunca viu, 1 a primeira
   * (níveis, conquistas, ranking), {@link CLUB_TOUR} a atual.
   */
  tour: number;
  /** `true` autorizou, `false` recusou, `null` ainda não respondeu. */
  ranking: boolean | null;
};

export const CLUB_META = {
  onboardedAt: "club_onboarded_at",
  ranking: "club_ranking",
  rankingAt: "club_ranking_at",
  tour: "club_tour",
} as const;

/**
 * Versão atual da apresentação. Subir este número volta a mostrar as
 * novidades a quem já tem conta (uma vez, em qualquer aparelho).
 * 2 — cartão com foto ou personagem, ranking dentro do cartão, novas
 *     secções de pontos e histórico.
 */
export const CLUB_TOUR = 2;

export function readClubPrefs(meta: Record<string, unknown> | null | undefined): ClubPrefs {
  const m = meta ?? {};
  const r = m[CLUB_META.ranking];
  const onboarded = typeof m[CLUB_META.onboardedAt] === "string";
  const t = m[CLUB_META.tour];
  return {
    onboarded,
    // Quem viu a primeira apresentação antes de haver versões conta como 1.
    tour: typeof t === "number" ? t : onboarded ? 1 : 0,
    ranking: typeof r === "boolean" ? r : null,
  };
}

/** "Rui Martins" → "Rui M." — o único nome que o ranking mostra. */
export function rankName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Cliente";
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}
