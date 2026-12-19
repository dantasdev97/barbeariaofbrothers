/**
 * Endereços das unidades.
 *
 * Até dezembro de 2026 as casas viviam em `/barbearia-of-brothers` e
 * `/barbearia-of-brothers-2`: o endereço não dizia onde ficava cada uma, e as
 * duas competiam com a homepage pelas mesmas pesquisas ("barbearia leiria").
 * Passaram a ter o nome da zona. A migração 0018 muda `units.slug`, e o
 * `next.config.ts` redireciona (308) os endereços antigos.
 *
 * O código aceita os dois nomes enquanto a migração não estiver aplicada:
 * `getUnitBySlug("leiria-centro")` encontra a linha antiga e vice-versa. Assim
 * o deploy e a migração podem acontecer por qualquer ordem sem 404.
 */
export const LEGACY_UNIT_SLUGS: Record<string, string> = {
  "barbearia-of-brothers": "leiria-centro",
  "barbearia-of-brothers-2": "vale-de-lobos",
};

/** Zona de cada casa, para títulos e textos que o Google lê. */
const ZONES: Record<string, string> = {
  "leiria-centro": "Leiria Centro",
  "vale-de-lobos": "Vale de Lobos",
};

/** O slug atual de uma unidade, venha ele no formato antigo ou no novo. */
export function canonicalUnitSlug(slug: string): string {
  return LEGACY_UNIT_SLUGS[slug] ?? slug;
}

/** O outro nome da mesma unidade (novo ↔ antigo), se houver. */
export function alternateUnitSlug(slug: string): string | null {
  if (LEGACY_UNIT_SLUGS[slug]) return LEGACY_UNIT_SLUGS[slug];
  const legacy = Object.keys(LEGACY_UNIT_SLUGS).find((k) => LEGACY_UNIT_SLUGS[k] === slug);
  return legacy ?? null;
}

/** "Leiria Centro", "Vale de Lobos"; `null` para unidades sem zona definida. */
export function unitZone(slug: string): string | null {
  return ZONES[canonicalUnitSlug(slug)] ?? null;
}
