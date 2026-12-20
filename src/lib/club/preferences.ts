/**
 * Preferências do cliente no Club: se já viu a apresentação e se autorizou
 * aparecer no ranking.
 *
 * Ficam nos metadados da conta de login (`auth.users.raw_user_meta_data`),
 * que o próprio cliente pode atualizar com `auth.updateUser` — sem tabela
 * nem coluna nova. O GoTrue funde as chaves (não apaga `full_name` nem
 * `avatar_url`). Quando o ranking chegar (fase 3), a migração copia
 * `club_ranking` para uma coluna dos clientes com um único `update`.
 *
 * O consentimento é explícito: sem resposta (`null`) conta como **não**.
 */

export type ClubPrefs = {
  /** Já viu a apresentação do Club (em qualquer aparelho). */
  onboarded: boolean;
  /** `true` autorizou, `false` recusou, `null` ainda não respondeu. */
  ranking: boolean | null;
};

export const CLUB_META = {
  onboardedAt: "club_onboarded_at",
  ranking: "club_ranking",
  rankingAt: "club_ranking_at",
} as const;

export function readClubPrefs(meta: Record<string, unknown> | null | undefined): ClubPrefs {
  const m = meta ?? {};
  const r = m[CLUB_META.ranking];
  return {
    onboarded: typeof m[CLUB_META.onboardedAt] === "string",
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
