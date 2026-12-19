import type { UnitRow } from "@/types/database.types";
import { canonicalUnitSlug } from "@/lib/unit-slugs";

export type UnitMediaChoice = { video: string | null; image: string | null };

/**
 * O que mostrar no topo da página da unidade (e no cartão da home).
 *
 * `hero_media` é a escolha feita no painel: "video" ou "image". Sem escolha
 * (ou antes de a migração 0016 correr, quando a coluna ainda não existe)
 * mantém-se o comportamento antigo: vídeo se houver, senão a foto.
 *
 * A foto acompanha sempre o vídeo como poster.
 */
export function unitHeroMedia(unit: UnitRow): UnitMediaChoice {
  const video = unit.hero_video_url || null;
  const image = unit.banner_url || null;
  if (unit.hero_media === "image" && image) return { video: null, image };
  return { video, image };
}

/** O meio que o hero **não** usou, para a secção "Visita-nos". */
export function unitSecondaryMedia(unit: UnitRow): UnitMediaChoice {
  const hero = unitHeroMedia(unit);
  if (hero.video && unit.banner_url) return { video: null, image: unit.banner_url };
  if (!hero.video && unit.hero_video_url) {
    return { video: unit.hero_video_url, image: unit.banner_url || null };
  }
  return { video: null, image: null };
}

/** Fotos e vídeos da galeria "Trabalhos", vindos do painel. */
export function unitGallery(unit: UnitRow): string[] {
  return (unit.gallery ?? []).filter(Boolean).slice(0, 8);
}

/**
 * A galeria guarda só endereços, fotos e vídeos misturados pela ordem do
 * painel. O tipo vem da extensão: os envios do painel guardam sempre a do
 * ficheiro (ver `safeObjectPath` em `@/lib/admin-actions`).
 */
export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov)(?:[?#]|$)/i.test(url);
}

/**
 * Nome curto de cada casa, como as pessoas lhe chamam. O nome na base de dados
 * é "Barbearia Of Brothers" / "Barbearia Of Brothers 2", que num cartão grande
 * não distingue nada.
 */
const SHORT_NAMES: Record<string, string> = {
  // Era "Fátima" (a avenida), mas o Search Console mostrava o site em
  // "barbearia fatima" e "barbeiro fatima" — pesquisas de quem está na cidade
  // de Fátima, a 20 km. A zona evita a confusão.
  "leiria-centro": "Leiria Centro",
  "vale-de-lobos": "Vale de Lobos",
};

export function unitShortName(unit: UnitRow, fallback: string): string {
  return SHORT_NAMES[canonicalUnitSlug(unit.slug)] ?? fallback;
}
