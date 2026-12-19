import "server-only";

import { unstable_cache } from "next/cache";
import type { UnitRow } from "@/types/database.types";
import { parseAddress } from "@/lib/unit-info";

/**
 * Avaliações do Google de cada unidade, lidas na Places API (New).
 *
 * Fica adormecido sem `GOOGLE_PLACES_API_KEY`: devolve `null` e a secção não
 * aparece. Com a chave, cada unidade custa um pedido à Google por janela de
 * cache (de 6 em 6 horas), partilhado por todos os visitantes. É assim que uma
 * avaliação nova chega ao site sem ninguém mexer em nada.
 *
 * Limite da própria Google: a API devolve no máximo 5 avaliações por sítio,
 * as que ela considera mais relevantes. Uma avaliação nova costuma entrar nessa
 * lista, mas a Google não o garante. A nota e o total, esses, são sempre os
 * atuais.
 */

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELDS = [
  "places.id",
  "places.formattedAddress",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.reviews",
].join(",");

/**
 * De quanto em quanto tempo se volta a perguntar à Google. 6 horas = 4 pedidos
 * por unidade por dia, cerca de 250 por mês para as duas: bem dentro das
 * chamadas gratuitas mensais deste tipo de pedido, com margem para revalidações
 * em paralelo. Uma avaliação nova aparece no próprio dia.
 */
const REVALIDATE_SECONDS = 6 * 60 * 60;
const TIMEOUT_MS = 5000;

/**
 * Só avaliações com texto e de 4 estrelas para cima. A nota média e o total
 * mostrados ao lado são os verdadeiros, com ligação para a lista completa no
 * Google, por isso a escolha não engana ninguém.
 */
const MIN_RATING = 4;

export type GoogleReview = {
  id: string;
  unitId: string;
  rating: number;
  text: string;
  author: string;
  authorUrl: string | null;
  authorPhoto: string | null;
  publishTime: string;
  url: string | null;
};

/** Nota, total e avaliações de uma unidade, das mais recentes para as mais antigas. */
export type UnitGoogleReviews = {
  unitId: string;
  rating: number;
  count: number;
  mapsUrl: string;
  /** Abre diretamente a janela «Escrever uma avaliação» do Google. */
  writeReviewUrl: string;
  reviews: GoogleReview[];
};

type ApiReview = {
  name?: string;
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  publishTime?: string;
  googleMapsUri?: string;
};

type ApiPlace = {
  id?: string;
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: ApiReview[];
};

type PlaceResult = UnitGoogleReviews | null;

function apiKey(): string | null {
  return process.env.GOOGLE_PLACES_API_KEY?.trim() || null;
}

/** Só aceita endereços https, para não pôr no HTML nada que não seja uma ligação normal. */
function httpsUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Lê uma unidade na Google. Erros são lançados de propósito: `unstable_cache`
 * não guarda uma falha, e a visita seguinte volta a tentar.
 */
async function fetchPlace(key: string, unitId: string, query: string, postalCode: string): Promise<PlaceResult> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": FIELDS,
    },
    body: JSON.stringify({ textQuery: query, languageCode: "pt-PT", regionCode: "PT", pageSize: 3 }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    // A mensagem da Google diz a causa (faturação, API desligada, quota...).
    const detail = await res
      .json()
      .then((b: { error?: { message?: string } }) => b.error?.message ?? "")
      .catch(() => "");
    throw new Error(`Places API ${res.status} ${detail}`.trim().slice(0, 300));
  }

  const body = (await res.json()) as { places?: ApiPlace[] };
  // O código postal confirma que é mesmo esta casa e não outra barbearia
  // parecida: nunca se mostram avaliações da unidade errada.
  const place = body.places?.find((p) => p.formattedAddress?.includes(postalCode));
  if (!place?.id) return null;

  const mapsUrl = httpsUrl(place.googleMapsUri);
  if (!mapsUrl || !place.rating || !place.userRatingCount) return null;

  const reviews: GoogleReview[] = [];
  for (const r of place.reviews ?? []) {
    // O texto original, tal como o cliente o escreveu, e não a tradução.
    const text = (r.originalText?.text ?? r.text?.text ?? "").trim();
    const author = r.authorAttribution?.displayName?.trim();
    if (!text || !author || !r.publishTime || (r.rating ?? 0) < MIN_RATING) continue;
    reviews.push({
      id: r.name ?? `${place.id}:${r.publishTime}`,
      unitId,
      rating: r.rating ?? 0,
      text,
      author,
      authorUrl: httpsUrl(r.authorAttribution?.uri),
      authorPhoto: httpsUrl(r.authorAttribution?.photoUri),
      publishTime: r.publishTime,
      url: httpsUrl(r.googleMapsUri),
    });
  }

  reviews.sort((a, b) => b.publishTime.localeCompare(a.publishTime));

  return {
    unitId,
    rating: place.rating,
    count: place.userRatingCount,
    mapsUrl,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(place.id)}`,
    reviews,
  };
}

const cachedPlace = unstable_cache(
  async (unitId: string, query: string, postalCode: string) => {
    const key = apiKey();
    if (!key) return null;
    return fetchPlace(key, unitId, query, postalCode);
  },
  ["google-reviews", "v2"],
  { tags: ["public:reviews"], revalidate: REVALIDATE_SECONDS },
);

/**
 * Avaliações de cada unidade, separadas e pela ordem de `units`. Só entram as
 * unidades com pelo menos uma avaliação para mostrar; `null` quando não há
 * chave ou nenhuma tem. Uma unidade que falhe não impede a outra de aparecer.
 */
/**
 * Uma falha não fica em cache (de propósito, para recuperar sozinha), mas isso
 * faria cada visita voltar a perguntar à Google enquanto o erro durasse — por
 * exemplo, com o limite diário da quota atingido. Depois de uma falha, esta
 * instância do servidor fica uns minutos sem perguntar.
 */
const FAILURE_BACKOFF_MS = 15 * 60 * 1000;
const failedUntil = new Map<string, number>();

export async function getGoogleReviews(units: UnitRow[]): Promise<UnitGoogleReviews[] | null> {
  if (!apiKey()) return null;

  const results = await Promise.all(
    units.map(async (unit) => {
      const postalCode = parseAddress(unit.address)?.postalCode;
      if (!postalCode) return null;
      if ((failedUntil.get(unit.id) ?? 0) > Date.now()) return null;
      try {
        return await cachedPlace(unit.id, `${unit.name}, ${unit.address}`, postalCode);
      } catch (error) {
        failedUntil.set(unit.id, Date.now() + FAILURE_BACKOFF_MS);
        console.error(`[google-reviews] ${unit.slug}:`, error instanceof Error ? error.message : error);
        return null;
      }
    }),
  );

  const found = results.filter((r): r is UnitGoogleReviews => r !== null && r.reviews.length > 0);
  return found.length ? found : null;
}

/**
 * Link «Escrever uma avaliação» de cada unidade que a Google encontrar, mesmo
 * sem avaliações para mostrar no site (o `getGoogleReviews` deixa essas de
 * fora). Usa a mesma cache: não custa pedidos extra.
 */
export async function getWriteReviewUrls(units: UnitRow[]): Promise<Record<string, string>> {
  if (!apiKey()) return {};
  const entries = await Promise.all(
    units.map(async (unit) => {
      const postalCode = parseAddress(unit.address)?.postalCode;
      if (!postalCode || (failedUntil.get(unit.id) ?? 0) > Date.now()) return null;
      try {
        const place = await cachedPlace(unit.id, `${unit.name}, ${unit.address}`, postalCode);
        return place ? ([unit.id, place.writeReviewUrl] as const) : null;
      } catch (error) {
        failedUntil.set(unit.id, Date.now() + FAILURE_BACKOFF_MS);
        console.error(`[google-reviews] ${unit.slug}:`, error instanceof Error ? error.message : error);
        return null;
      }
    }),
  );
  return Object.fromEntries(entries.filter((e) => e !== null));
}
