/**
 * Catálogo de serviços e preços, por unidade.
 *
 * Fonte: listas de marcação do Buk de cada unidade, enviadas pela gerência
 * (dezembro de 2026). Os nomes foram normalizados para português correto
 * ("Degradee" → "Degradê", "Tradiocional" → "Tradicional"); os preços estão
 * exatamente como no Buk.
 *
 * As duas unidades **não** têm a mesma oferta — a Unidade 2 tem 8 serviços, a
 * Unidade 1 tem 26 — por isso nada aqui é partilhado por defeito. Um serviço só
 * aparece numa página se existir na lista dessa unidade.
 *
 * Quando os preços mudarem no Buk, mudam aqui. Não há outra cópia: as páginas
 * de unidade, as páginas de serviço, o JSON-LD e as meta descriptions leem
 * todos deste ficheiro.
 */

import { canonicalUnitSlug } from "@/lib/unit-slugs";

/** Família de serviço — liga cada linha do preçário à sua página de serviço. */
export type ServiceFamily =
  | "degrade"
  | "corte-tradicional"
  | "barba"
  | "barboterapia"
  | "sobrancelha"
  | "rapadela"
  | "cuidados";

export type ServiceItem = {
  name: string;
  /** Preço em euros, tal como no Buk. */
  price: number;
  /** Famílias a que pertence — um combo pertence a várias. */
  families: ServiceFamily[];
};

export type ServiceGroup = {
  id: "cortes" | "combos" | "barba" | "outros";
  title: string;
  items: ServiceItem[];
};

export type UnitCatalog = {
  /** `units.slug` na base de dados. */
  slug: string;
  groups: ServiceGroup[];
};

const UNIDADE_1: UnitCatalog = {
  slug: "leiria-centro",
  groups: [
    {
      id: "cortes",
      title: "Cortes",
      items: [
        { name: "Degradê", price: 15, families: ["degrade"] },
        { name: "Tradicional curto", price: 13, families: ["corte-tradicional"] },
        { name: "Tradicional na tesoura", price: 13, families: ["corte-tradicional"] },
        { name: "Rapadela sem shave", price: 10, families: ["rapadela"] },
        { name: "Rapadela com shave", price: 13, families: ["rapadela"] },
      ],
    },
    {
      id: "combos",
      title: "Combos",
      items: [
        { name: "Degradê + Barba tradicional", price: 23, families: ["degrade", "barba"] },
        { name: "Corte tradicional + Barba", price: 21, families: ["corte-tradicional", "barba"] },
        { name: "Degradê + Barba design", price: 25, families: ["degrade", "barba"] },
        { name: "Degradê + Sobrancelha", price: 18, families: ["degrade", "sobrancelha"] },
        { name: "Corte tradicional + Sobrancelha", price: 15, families: ["corte-tradicional", "sobrancelha"] },
        {
          name: "Degradê + Barba tradicional + Sobrancelha",
          price: 26,
          families: ["degrade", "barba", "sobrancelha"],
        },
        { name: "Degradê + Barboterapia", price: 27, families: ["degrade", "barboterapia"] },
        {
          name: "Corte tradicional + Depilação nariz e orelha",
          price: 22,
          families: ["corte-tradicional", "cuidados"],
        },
        { name: "Degradê + Depilação nariz e orelha", price: 24, families: ["degrade", "cuidados"] },
      ],
    },
    {
      id: "barba",
      title: "Barba",
      items: [
        { name: "Barba à máquina", price: 7, families: ["barba"] },
        { name: "Barba tradicional simples", price: 10, families: ["barba"] },
        { name: "Barba design (grande)", price: 12, families: ["barba"] },
        { name: "Barboterapia", price: 16, families: ["barba", "barboterapia"] },
      ],
    },
    {
      id: "outros",
      title: "Outros serviços",
      items: [
        { name: "Sobrancelha (navalha)", price: 3, families: ["sobrancelha"] },
        { name: "Esfoliação facial", price: 3, families: ["cuidados"] },
        { name: "Black mask", price: 6, families: ["cuidados"] },
        { name: "Relaxamento", price: 20, families: ["cuidados"] },
        { name: "Selagem", price: 25, families: ["cuidados"] },
        { name: "Depilação orelhas", price: 5, families: ["cuidados"] },
        { name: "Depilação nariz", price: 5, families: ["cuidados"] },
      ],
    },
  ],
};

const UNIDADE_2: UnitCatalog = {
  slug: "vale-de-lobos",
  groups: [
    {
      id: "cortes",
      title: "Cortes",
      items: [
        { name: "Corte degradê", price: 15, families: ["degrade"] },
        { name: "Corte tradicional", price: 13, families: ["corte-tradicional"] },
      ],
    },
    {
      id: "combos",
      title: "Combos",
      items: [
        { name: "Corte degradê + Barba tradicional", price: 23, families: ["degrade", "barba"] },
        {
          name: "Corte tradicional + Barba tradicional",
          price: 21,
          families: ["corte-tradicional", "barba"],
        },
        {
          name: "Corte degradê + Barba tradicional + Sobrancelha",
          price: 26,
          families: ["degrade", "barba", "sobrancelha"],
        },
        { name: "Corte degradê + Sobrancelha", price: 18, families: ["degrade", "sobrancelha"] },
        // Assim no Buk, ao lado do de 26 €. Mantido tal e qual até a gerência
        // esclarecer a diferença entre os dois.
        {
          name: "Corte degradê + Barba + Sobrancelhas",
          price: 24,
          families: ["degrade", "barba", "sobrancelha"],
        },
      ],
    },
    {
      id: "barba",
      title: "Barba",
      items: [{ name: "Barba tradicional", price: 10, families: ["barba"] }],
    },
  ],
};

const CATALOGS: Record<string, UnitCatalog> = {
  [UNIDADE_1.slug]: UNIDADE_1,
  [UNIDADE_2.slug]: UNIDADE_2,
};

export function getUnitCatalog(slug: string): UnitCatalog | null {
  return CATALOGS[canonicalUnitSlug(slug)] ?? null;
}

export function allItems(catalog: UnitCatalog): ServiceItem[] {
  return catalog.groups.flatMap((g) => g.items);
}

/** Itens de uma família, por ordem de preço. */
export function itemsInFamily(catalog: UnitCatalog, family: ServiceFamily): ServiceItem[] {
  return allItems(catalog)
    .filter((i) => i.families.includes(family))
    .sort((a, b) => a.price - b.price);
}

/** Serviço "simples" de uma família (só dessa família), o mais barato. */
export function basePrice(catalog: UnitCatalog, family: ServiceFamily): number | null {
  const solo = allItems(catalog).filter(
    (i) => i.families.length === 1 && i.families[0] === family,
  );
  if (!solo.length) return null;
  return Math.min(...solo.map((i) => i.price));
}

export function priceRange(catalog: UnitCatalog): { min: number; max: number } | null {
  const prices = allItems(catalog).map((i) => i.price);
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function formatEuro(value: number): string {
  return `${value} €`;
}
