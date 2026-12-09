import type { LoyaltyServiceRow } from "@/types/database.types";
import type { ServiceFamily, ServiceItem } from "@/lib/catalog/servicos";

/**
 * Liga cada linha do preçário (código, vindo do Buk) ao serviço do programa de
 * pontos (base de dados, definido no painel), para mostrar "+16 pontos" ao
 * lado do preço.
 *
 * As duas listas não partilham identificadores — só o nome. A ligação é por
 * isso prudente: quando não há correspondência clara, não se mostra nada. Um
 * número de pontos errado é pior do que nenhum.
 *
 *  1. nome igual                         → esse serviço
 *  2. só um corte (degradê/tradicional)  → "Corte"
 *  3. só barba                           → "Barba"
 *  4. um corte + barba, mais nada        → "Corte e barba"
 *  5. serviço único cujo nome começa pelo do programa
 *     ("Depilação nariz" → "Depilação")  → esse serviço
 */
const CUTS: ServiceFamily[] = ["degrade", "corte-tradicional"];

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function findLoyaltyService(
  services: LoyaltyServiceRow[],
  ...names: string[]
): LoyaltyServiceRow | null {
  const wanted = names.map(normalizeName);
  return services.find((s) => wanted.includes(normalizeName(s.name))) ?? null;
}

export function pointsForItem(item: ServiceItem, services: LoyaltyServiceRow[]): number | null {
  if (!services.length) return null;
  const name = normalizeName(item.name);

  const exact = services.find((s) => normalizeName(s.name) === name);
  if (exact) return exact.points_value;

  const fam = item.families;
  const isCut = (f: ServiceFamily) => CUTS.includes(f);
  let match: LoyaltyServiceRow | null = null;

  if (fam.length === 1 && isCut(fam[0])) {
    match = findLoyaltyService(services, "Corte");
  } else if (fam.length === 1 && fam[0] === "barba") {
    match = findLoyaltyService(services, "Barba");
  } else if (fam.length === 2 && fam.some(isCut) && fam.includes("barba")) {
    match = findLoyaltyService(services, "Corte e barba", "Corte + barba", "Corte com barba");
  } else if (fam.length === 1) {
    match =
      services.find((s) => {
        const n = normalizeName(s.name);
        return n.length >= 4 && name.startsWith(n);
      }) ?? null;
  }
  return match?.points_value ?? null;
}
