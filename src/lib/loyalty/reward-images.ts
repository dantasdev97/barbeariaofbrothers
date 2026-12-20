import { normalizeName } from "@/lib/catalog/pontos";
import type { LoyaltyRewardRow, ProductRow } from "@/types/database.types";

/**
 * A foto real do produto para cada recompensa que é um produto da loja
 * ("Cera", "Cera em pó"). A ligação é pelo nome, com a mesma prudência do
 * selo "ou 120 pts" na loja: nome igual, ou um a começar pelo outro. Na
 * dúvida não há foto, e o cartão mostra a ilustração.
 *
 * Entre vários candidatos fica o de nome mais parecido: "Cera em pó" não
 * leva a foto da "Cera" só por aparecer primeiro.
 */
const shared = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

export function rewardImages(
  rewards: Pick<LoyaltyRewardRow, "id" | "name">[],
  products: Pick<ProductRow, "name" | "image_url">[],
): Record<string, string> {
  const withImage = products
    .filter((p) => !!p.image_url)
    .map((p) => ({ n: normalizeName(p.name), url: p.image_url as string }));
  const out: Record<string, string> = {};
  for (const r of rewards) {
    const n = normalizeName(r.name);
    if (n.length < 4) continue;
    const exact = withImage.find((p) => p.n === n);
    const close = withImage
      .filter((p) => p.n.startsWith(`${n} `) || n.startsWith(`${p.n} `))
      // Mais texto em comum primeiro ("Cera em pó" → "Cera em pó Reuzel" e
      // não "Cera"); em empate, o nome mais curto.
      .sort((a, b) => shared(b.n, n) - shared(a.n, n) || a.n.length - b.n.length)[0];
    const hit = exact ?? close;
    if (hit) out[r.id] = hit.url;
  }
  return out;
}
