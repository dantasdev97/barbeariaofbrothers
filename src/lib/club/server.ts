import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeClub, type ClubStatus } from "@/lib/club/levels";

/**
 * Estado do Club de um cliente, para o painel (Operação e ficha).
 *
 * Usa o cliente de serviço porque o nível conta visitas de **todas** as
 * unidades e a RLS de um barbeiro só lhe mostra as da sua casa — o nível
 * sairia mais baixo do que é. Só se leem quatro colunas, sem montantes nem
 * serviços, e quem chama já passou pelo `requireRole`.
 */
export async function getClubTransactions(clientId: string) {
  const sb = createAdminClient();
  const { data } = await sb
    .from("loyalty_transactions")
    .select("type, unit_id, created_at, bonus_kind")
    .eq("client_id", clientId)
    .in("type", ["earn", "redeem", "bonus"])
    .order("created_at", { ascending: false })
    .limit(1000);
  return data ?? [];
}

export function clubStatusFrom(
  txs: Awaited<ReturnType<typeof getClubTransactions>>,
  client: { created_at: string | null; instagram_handle?: string | null },
  crowns = 0,
): ClubStatus {
  return computeClub(txs, {
    now: new Date(),
    memberSince: client.created_at,
    instagram: !!client.instagram_handle,
    crowns,
  });
}

export async function getClubStatusForStaff(client: {
  id: string;
  created_at: string | null;
  instagram_handle?: string | null;
}): Promise<ClubStatus> {
  return clubStatusFrom(await getClubTransactions(client.id), client);
}
