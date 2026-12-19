import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { PUBLIC_REVALIDATE_SECONDS, PUBLIC_TAGS } from "@/lib/public-cache";
import type {
  BarberRow,
  ProductCategoryRow,
  ProductRow,
  UnitRow,
} from "@/types/database.types";
import { alternateUnitSlug } from "@/lib/unit-slugs";

/**
 * Leituras do catálogo público, com cache.
 *
 * Duas camadas:
 * - `unstable_cache` guarda o resultado entre pedidos (cache de dados da
 *   Vercel), com etiquetas de `@/lib/public-cache`. O painel expira-as ao
 *   guardar; sem isso, expiram sozinhas ao fim de `PUBLIC_REVALIDATE_SECONDS`.
 * - `cache` do React junta as chamadas repetidas dentro do mesmo pedido: a
 *   unidade é pedida pelos metadados, pelo layout e pela página.
 *
 * Erros: a consulta lança dentro da cache (e assim o erro **não** fica
 * guardado) e é a função exportada que devolve o valor de recurso. Guardar um
 * `[]` de uma falha momentânea deixava o site vazio durante 10 minutos.
 *
 * Usa o cliente anónimo (sem cookies): a RLS limita às linhas activas, e o
 * resultado é o mesmo para qualquer visitante — por isso pode ser partilhado.
 */

function publicQuery<A extends string[], R>(
  key: string,
  tags: string[],
  query: (...args: A) => Promise<R>,
) {
  return cache(
    unstable_cache(query, ["public-data", key], {
      tags,
      revalidate: PUBLIC_REVALIDATE_SECONDS,
    }),
  );
}

function client() {
  const sb = createPublicClient();
  if (!sb) throw new Error("Supabase não configurado.");
  return sb;
}

/** Corre a leitura e devolve `fallback` se falhar, sem guardar a falha. */
async function orFallback<R>(label: string, run: () => Promise<R>, fallback: R): Promise<R> {
  try {
    return await run();
  } catch (err) {
    console.error(`[${label}]`, err instanceof Error ? err.message : err);
    return fallback;
  }
}

// ---------------------------------------------------------------------
// Unidades
// ---------------------------------------------------------------------

const queryAllUnits = publicQuery("units:all", [PUBLIC_TAGS.units], async () => {
  const { data, error } = await client()
    .from("units")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as UnitRow[];
});

export async function getAllUnits(): Promise<UnitRow[]> {
  return orFallback("getAllUnits", () => queryAllUnits(), []);
}

/** Unidades do programa + se a lista é de confiança. Ver `getLoyaltyUnitsState`. */
export type LoyaltyUnitsState = {
  units: UnitRow[];
  /**
   * `false` quando a consulta por `loyalty_active` falhou e isto são **todas**
   * as unidades, não as do programa. Quem usa a lista para decidir sozinho
   * (criar cartão sem perguntar) tem de saber a diferença.
   */
  configured: boolean;
};

const queryLoyaltyUnits = publicQuery("units:loyalty", [PUBLIC_TAGS.units], async () => {
  const { data, error } = await client()
    .from("units")
    .select("*")
    .eq("active", true)
    .eq("loyalty_active", true)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as UnitRow[];
});

/**
 * Unidades que participam no cartão fidelidade, com o estado da consulta.
 *
 * Separada de `getAllUnits()` de propósito: essa é usada pelo site público
 * (homepage, layout da unidade, cartão) e filtrar lá dentro tirava a unidade do
 * site todo. Aqui só interessa quem está no programa de pontos.
 */
export async function getLoyaltyUnitsState(): Promise<LoyaltyUnitsState> {
  try {
    return { units: await queryLoyaltyUnits(), configured: true };
  } catch (err) {
    // Antes de a migração 0011 correr, a coluna `loyalty_active` não existe e
    // esta consulta falha. Devolver [] deixava o programa sem barbearia
    // nenhuma para escolher — pior do que oferecer todas. Cai para a lista
    // completa até a migração ser aplicada.
    //
    // O fallback fica, mas deixa de ser calado: devolvido às escondidas,
    // transformava uma migração em falta num ecrã de aspecto normal a pedir
    // a barbearia — e foi exactamente assim que o problema passou duas vezes
    // sem ninguém perceber que era configuração.
    console.error(
      "[getLoyaltyUnits] a usar todas as unidades:",
      err instanceof Error ? err.message : err,
    );
    return { units: await getAllUnits(), configured: false };
  }
}

/** Só a lista, para quem não precisa de distinguir o fallback. */
export async function getLoyaltyUnits(): Promise<UnitRow[]> {
  return (await getLoyaltyUnitsState()).units;
}

const queryUnitBySlug = publicQuery("units:slug", [PUBLIC_TAGS.units], async (slug: string) => {
  const { data, error } = await client()
    .from("units")
    .select("*")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data ?? null) as UnitRow | null;
});

export async function getUnitBySlug(slug: string): Promise<UnitRow | null> {
  return orFallback(
    "getUnitBySlug",
    async () => {
      const unit = await queryUnitBySlug(slug);
      if (unit) return unit;
      // Endereço antigo com a migração 0018 já aplicada, ou endereço novo
      // antes dela: a mesma casa com o outro nome. Ver `unit-slugs.ts`.
      const other = alternateUnitSlug(slug);
      return other ? queryUnitBySlug(other) : null;
    },
    null,
  );
}

// ---------------------------------------------------------------------
// Barbeiros
// ---------------------------------------------------------------------

const queryBarbersByUnit = publicQuery(
  "barbers:unit",
  [PUBLIC_TAGS.barbers],
  async (unitId: string) => {
    const { data, error } = await client()
      .from("barbers")
      .select("*")
      .eq("unit_id", unitId)
      .eq("active", true)
      .order("display_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as BarberRow[];
  },
);

export async function getBarbersByUnit(unitId: string): Promise<BarberRow[]> {
  return orFallback("getBarbersByUnit", () => queryBarbersByUnit(unitId), []);
}

const queryBarberBySlug = publicQuery(
  "barbers:slug",
  [PUBLIC_TAGS.barbers],
  async (unitId: string, slug: string) => {
    const { data, error } = await client()
      .from("barbers")
      .select("*")
      .eq("unit_id", unitId)
      .eq("slug", slug)
      .eq("active", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data ?? null) as BarberRow | null;
  },
);

export async function getBarberBySlug(
  unitId: string,
  slug: string,
): Promise<BarberRow | null> {
  return orFallback("getBarberBySlug", () => queryBarberBySlug(unitId, slug), null);
}

// ---------------------------------------------------------------------
// Produtos e categorias
// ---------------------------------------------------------------------

const queryProductsByUnit = publicQuery(
  "products:unit",
  [PUBLIC_TAGS.products],
  async (unitId: string) => {
    const { data, error } = await client()
      .from("products")
      .select("*")
      .eq("unit_id", unitId)
      .eq("active", true)
      .order("name", { ascending: true });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as ProductRow[];
    // Featured first (stable on `name`). Done in JS so a missing `featured`
    // column never breaks the public catalog before the migration runs.
    return rows.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  },
);

export async function getProductsByUnit(unitId: string): Promise<ProductRow[]> {
  return orFallback("getProductsByUnit", () => queryProductsByUnit(unitId), []);
}

const queryProductBySlug = publicQuery(
  "products:slug",
  [PUBLIC_TAGS.products],
  async (unitId: string, slug: string) => {
    const { data, error } = await client()
      .from("products")
      .select("*")
      .eq("unit_id", unitId)
      .eq("slug", slug)
      .eq("active", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data ?? null) as ProductRow | null;
  },
);

export async function getProductBySlug(
  unitId: string,
  slug: string,
): Promise<ProductRow | null> {
  return orFallback("getProductBySlug", () => queryProductBySlug(unitId, slug), null);
}

const queryCategoriesByUnit = publicQuery(
  "categories:unit",
  [PUBLIC_TAGS.products],
  async (unitId: string) => {
    const { data, error } = await client()
      .from("product_categories")
      .select("*")
      .eq("unit_id", unitId)
      .order("display_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ProductCategoryRow[];
  },
);

export async function getCategoriesByUnit(
  unitId: string,
): Promise<ProductCategoryRow[]> {
  return orFallback("getCategoriesByUnit", () => queryCategoriesByUnit(unitId), []);
}
