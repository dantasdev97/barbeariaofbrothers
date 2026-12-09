import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { EarnListBonuses } from "@/components/cliente/earn-list";
import type {
  LoyaltyBonusKind,
  LoyaltyRewardRow,
  LoyaltyServiceRow,
} from "@/types/database.types";

export type UnitProgram = {
  services: LoyaltyServiceRow[];
  rewards: LoyaltyRewardRow[];
  bonuses: EarnListBonuses | null;
};

const EMPTY: UnitProgram = { services: [], rewards: [], bonuses: null };

/**
 * Programa de pontos de uma unidade: o que dá pontos, o que se troca e os
 * bónus de entrada. Tudo configurado no painel (`/admin/fidelidade`).
 *
 * Lido pela página `/programa`, pela página da unidade e pela home — as três
 * mostram exatamente os mesmos números.
 */
export async function getUnitProgram(unitId: string | null | undefined): Promise<UnitProgram> {
  const sb = createPublicClient();
  if (!sb || !unitId) return EMPTY;

  const [s, r, b] = await Promise.all([
    sb
      .from("loyalty_services")
      .select("*")
      .eq("unit_id", unitId)
      .eq("active", true)
      .order("display_order"),
    sb
      .from("loyalty_rewards")
      .select("*")
      .eq("unit_id", unitId)
      .eq("active", true)
      .order("points_cost"),
    sb.from("loyalty_bonuses").select("kind, points, active").eq("unit_id", unitId),
  ]);

  // RLS só devolve linhas activas: sem linha é desactivado — quem decide o
  // valor é o painel, não este ficheiro.
  const bonusList = (b.data ?? []) as {
    kind: LoyaltyBonusKind;
    points: number;
    active: boolean;
  }[];
  const findBonus = (kind: LoyaltyBonusKind) => bonusList.find((x) => x.kind === kind);

  return {
    services: (s.data ?? []) as LoyaltyServiceRow[],
    rewards: (r.data ?? []) as LoyaltyRewardRow[],
    bonuses: {
      signup: {
        points: findBonus("signup")?.points ?? 10,
        active: findBonus("signup")?.active ?? false,
      },
      instagram: {
        points: findBonus("instagram")?.points ?? 15,
        active: findBonus("instagram")?.active ?? false,
      },
    },
  };
}

/** Pontos com que uma conta nova começa: só os bónus que estão ligados. */
export function startingPoints(bonuses: EarnListBonuses | null): {
  total: number;
  signup: number;
  instagram: number;
} {
  const signup = bonuses?.signup.active ? bonuses.signup.points : 0;
  const instagram = bonuses?.instagram.active ? bonuses.instagram.points : 0;
  return { total: signup + instagram, signup, instagram };
}
