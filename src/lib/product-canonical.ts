import { canonicalUnitSlug } from "@/lib/unit-slugs";

/**
 * O mesmo produto está à venda nas duas casas, com página em cada uma e o
 * mesmo texto (ex. `/leiria-centro/produtos/nish-man750` e
 * `/vale-de-lobos/produtos/nish-man750`). Para o Google são duplicados: escolhe-se
 * uma versão principal e as outras apontam para ela no canonical e saem do
 * sitemap. A página continua a existir e a vender na sua unidade.
 *
 * "O mesmo produto" = mesma foto (o painel reutiliza o ficheiro) ou, sem foto,
 * o mesmo slug. Fica a versão de Leiria Centro, que tem mais autoridade.
 */
const UNIT_PREFERENCE = ["leiria-centro", "vale-de-lobos"];

export type ProductRef = { unitSlug: string; slug: string; image_url: string | null };

const rank = (unitSlug: string) => {
  const i = UNIT_PREFERENCE.indexOf(canonicalUnitSlug(unitSlug));
  return i === -1 ? UNIT_PREFERENCE.length : i;
};

const identity = (p: ProductRef) => (p.image_url ? `img:${p.image_url}` : `slug:${p.slug}`);

export const productPath = (p: Pick<ProductRef, "unitSlug" | "slug">) =>
  `/${p.unitSlug}/produtos/${p.slug}`;

/** A versão principal de `product` entre `all` (que deve incluir o próprio). */
export function primaryProduct<T extends ProductRef>(product: T, all: T[]): T {
  const key = identity(product);
  return all
    .filter((p) => identity(p) === key)
    .reduce((best, p) => (rank(p.unitSlug) < rank(best.unitSlug) ? p : best), product);
}

/** Só as versões principais: uma por produto. */
export function primaryProducts<T extends ProductRef>(all: T[]): T[] {
  const seen = new Map<string, T>();
  for (const p of all) {
    const key = identity(p);
    const cur = seen.get(key);
    if (!cur || rank(p.unitSlug) < rank(cur.unitSlug)) seen.set(key, p);
  }
  return [...seen.values()];
}
