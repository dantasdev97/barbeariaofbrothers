"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminSession } from "@/lib/admin-auth";
import { CLUB_RANKING_TAG } from "@/lib/club/tags";

/**
 * Ações do painel sobre o ranking do Club. Todas reversíveis e com motivo:
 * excluir alguém do ranking ou revogar uma coroa nunca apaga visitas nem
 * pontos.
 *
 * O admin não pode pôr um cliente **dentro** do ranking — a autorização é
 * só do próprio cliente. Pode apenas tirá-lo e voltar a deixá-lo entrar.
 */

type Result = { ok: true } | { ok: false; error: string };

async function guard(): Promise<string | null> {
  const { profile } = await requireAdminSession();
  return profile.role === "super_admin" || profile.role === "manager" ? null : "Sem permissão.";
}

function bust(clientId?: string) {
  updateTag(CLUB_RANKING_TAG);
  revalidatePath("/admin/fidelidade/club");
  if (clientId) revalidatePath(`/admin/clientes/${clientId}`);
}

function cleanReason(reason: string): string | null {
  const r = reason.trim().slice(0, 200);
  return r.length >= 3 ? r : null;
}

export async function excludeFromRanking(clientId: string, reason: string): Promise<Result> {
  const denied = await guard();
  if (denied) return { ok: false, error: denied };
  const why = cleanReason(reason);
  if (!why) return { ok: false, error: "Escreve o motivo (pelo menos 3 letras)." };
  const { error } = await createAdminClient()
    .from("clients")
    .update({ club_excluded_at: new Date().toISOString(), club_excluded_reason: why })
    .eq("id", clientId);
  if (error) return { ok: false, error: error.message };
  bust(clientId);
  return { ok: true };
}

export async function includeInRanking(clientId: string): Promise<Result> {
  const denied = await guard();
  if (denied) return { ok: false, error: denied };
  const { error } = await createAdminClient()
    .from("clients")
    .update({ club_excluded_at: null, club_excluded_reason: null })
    .eq("id", clientId);
  if (error) return { ok: false, error: error.message };
  bust(clientId);
  return { ok: true };
}

export async function revokeCrown(crownId: string, reason: string): Promise<Result> {
  const denied = await guard();
  if (denied) return { ok: false, error: denied };
  const why = cleanReason(reason);
  if (!why) return { ok: false, error: "Escreve o motivo (pelo menos 3 letras)." };
  const { data, error } = await createAdminClient()
    .from("club_crowns")
    .update({ revoked_at: new Date().toISOString(), revoked_reason: why })
    .eq("id", crownId)
    .select("client_id")
    .single();
  if (error) return { ok: false, error: error.message };
  bust(data?.client_id);
  return { ok: true };
}

export async function restoreCrown(crownId: string): Promise<Result> {
  const denied = await guard();
  if (denied) return { ok: false, error: denied };
  const { data, error } = await createAdminClient()
    .from("club_crowns")
    .update({ revoked_at: null, revoked_reason: null })
    .eq("id", crownId)
    .select("client_id")
    .single();
  if (error) return { ok: false, error: error.message };
  bust(data?.client_id);
  return { ok: true };
}
