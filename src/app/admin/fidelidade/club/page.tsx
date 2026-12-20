import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/admin-auth";
import { getAdminBoard, isMonthKey, monthKey, monthName, shiftMonth } from "@/lib/club/ranking";
import { ClubAdmin } from "./club-admin";

export const dynamic = "force-dynamic";

/**
 * Fidelidade → Club: o ranking do mês por unidade, completo.
 *
 * Aqui vê-se tudo — nome completo, visitas, quem não autorizou — porque é o
 * sítio de onde se vigia o abuso. O admin pode tirar alguém do ranking e
 * revogar coroas, sempre com motivo e reversível. Não pode pôr ninguém
 * **dentro**: isso é só do cliente.
 */
export default async function ClubAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string; mes?: string }>;
}) {
  const { profile } = await requireRole(["super_admin", "manager"]);
  const sp = await searchParams;
  const sb = createAdminClient();

  const { data: unitsData } = await sb
    .from("units")
    .select("id, name, slug, loyalty_active")
    .order("name");
  const units = (unitsData ?? []).filter((u) => u.loyalty_active);
  const list = units.length > 0 ? units : (unitsData ?? []);

  const requested = sp.unidade && list.find((u) => u.id === sp.unidade);
  const own = profile.unit_id ? list.find((u) => u.id === profile.unit_id) : undefined;
  const unit = requested || own || list[0];

  const current = monthKey();
  const month = isMonthKey(sp.mes) && sp.mes <= current ? sp.mes : current;
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(current, -i));

  if (!unit) {
    return <ClubAdmin unavailable units={[]} unitId="" month={month} months={months} rows={[]} crowns={[]} monthLabel="" />;
  }

  const board = await getAdminBoard(unit.id, month);

  // Nomes de quem tem coroas (podem já não ter visitas este mês).
  const crownClientIds = [...new Set(board.crowns.map((c) => c.client_id))];
  const { data: crownClients } = crownClientIds.length
    ? await sb.from("clients").select("id, name, avatar_url").in("id", crownClientIds)
    : { data: [] as { id: string; name: string; avatar_url: string | null }[] };
  const byId = new Map((crownClients ?? []).map((c) => [c.id, c]));

  // Motivos de exclusão (a função só diz se está excluído).
  const excludedIds = board.rows.filter((r) => r.excluded).map((r) => r.client_id);
  const { data: reasons } = excludedIds.length
    ? await sb.from("clients").select("id, club_excluded_reason").in("id", excludedIds)
    : { data: [] as { id: string; club_excluded_reason?: string | null }[] };
  const reasonById = new Map((reasons ?? []).map((r) => [r.id, r.club_excluded_reason ?? null]));

  return (
    <ClubAdmin
      unavailable={!board.available}
      byVisits={board.available && board.metric === "visits"}
      units={list.map((u) => ({ id: u.id, name: u.name }))}
      unitId={unit.id}
      month={month}
      months={months}
      monthLabel={monthName(month, true)}
      rows={board.rows.map((r) => ({
        clientId: r.client_id,
        name: r.name,
        avatar: r.avatar_url,
        points: r.points,
        visits: r.visits,
        level: r.level,
        optedIn: r.opted_in,
        excluded: r.excluded,
        excludedReason: reasonById.get(r.client_id) ?? null,
      }))}
      crowns={board.crowns.map((c) => ({
        id: c.id,
        month: c.month,
        monthLabel: monthName(c.month, true),
        clientId: c.client_id,
        name: byId.get(c.client_id)?.name ?? "Cliente",
        avatar: byId.get(c.client_id)?.avatar_url ?? null,
        points: c.points,
        visits: c.visits,
        revokedAt: c.revoked_at,
        revokedReason: c.revoked_reason,
      }))}
    />
  );
}
