import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { PUBLIC_REVALIDATE_SECONDS, PUBLIC_TAGS } from "@/lib/public-cache";
import type {
  LoyaltyBonusKind,
  LoyaltyRewardRow,
  LoyaltyServiceRow,
} from "@/types/database.types";

/** Pontos dos bónus de registo e de Instagram, configurados por unidade. */
export type EarnListBonuses = {
  signup: { points: number; active: boolean };
  instagram: { points: number; active: boolean };
};

export type UnitProgram = {
  services: LoyaltyServiceRow[];
  rewards: LoyaltyRewardRow[];
  bonuses: EarnListBonuses | null;
};

const EMPTY: UnitProgram = { services: [], rewards: [], bonuses: null };

type BonusRow = { kind: LoyaltyBonusKind; points: number; active: boolean };

function buildProgram(
  services: LoyaltyServiceRow[],
  rewards: LoyaltyRewardRow[],
  bonusList: BonusRow[],
): UnitProgram {
  // RLS só devolve linhas activas: sem linha é desactivado — quem decide o
  // valor é o painel, não este ficheiro.
  const findBonus = (kind: LoyaltyBonusKind) => bonusList.find((x) => x.kind === kind);
  return {
    services,
    rewards,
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

/**
 * As três leituras com cache (ver `@/lib/data`): erro lança e não fica
 * guardado; `getUnitProgram` devolve então o programa vazio.
 */
const queryUnitProgram = cache(
  unstable_cache(
    async (unitId: string) => {
      const sb = createPublicClient();
      if (!sb) throw new Error("Supabase não configurado.");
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
      const failed = s.error ?? r.error ?? b.error;
      if (failed) throw new Error(failed.message);
      return buildProgram(
        (s.data ?? []) as LoyaltyServiceRow[],
        (r.data ?? []) as LoyaltyRewardRow[],
        (b.data ?? []) as BonusRow[],
      );
    },
    ["public-data", "loyalty:program"],
    { tags: [PUBLIC_TAGS.loyalty], revalidate: PUBLIC_REVALIDATE_SECONDS },
  ),
);

/**
 * Programa de pontos de uma unidade: o que dá pontos, o que se troca e os
 * bónus de entrada. Tudo configurado no painel (`/admin/fidelidade`).
 *
 * Lido pela página `/programa`, pela página da unidade e pela home — as três
 * mostram exatamente os mesmos números.
 */
export async function getUnitProgram(unitId: string | null | undefined): Promise<UnitProgram> {
  if (!unitId) return EMPTY;
  try {
    return await queryUnitProgram(unitId);
  } catch (err) {
    console.error("[getUnitProgram]", err instanceof Error ? err.message : err);
    return buildProgram([], [], []);
  }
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
