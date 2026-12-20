"use client";

import { createClient } from "@/lib/supabase/client";
import { CLUB_META } from "@/lib/club/preferences";

/**
 * Guarda as preferências do Club na conta do cliente (metadados de login).
 * Só envia as chaves dadas; o resto dos metadados fica intacto.
 */
export async function saveClubPrefs(patch: {
  onboarded?: true;
  /** Versão da apresentação acabada de ver. */
  tour?: number;
  ranking?: boolean;
}) {
  const now = new Date().toISOString();
  const data: Record<string, unknown> = {};
  if (patch.onboarded) data[CLUB_META.onboardedAt] = now;
  if (typeof patch.tour === "number") data[CLUB_META.tour] = patch.tour;
  if (typeof patch.ranking === "boolean") {
    data[CLUB_META.ranking] = patch.ranking;
    data[CLUB_META.rankingAt] = now;
  }
  const { error } = await createClient().auth.updateUser({ data });
  if (error) throw error;
}
