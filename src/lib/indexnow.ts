import { createAdminClient } from "@/lib/supabase/admin";
import { CANONICAL_ORIGIN } from "@/lib/utils";

/**
 * IndexNow — avisa o Bing (e Yandex, Seznam, Naver…) de que um endereço mudou,
 * em vez de esperar que o descubram sozinhos. O Bing tinha as páginas em
 * "Discovered but not crawled" desde 2025.
 *
 * A chave é pública por desenho: o protocolo confirma que o site é nosso
 * lendo `/<chave>.txt`, que está em `public/`. Mudar a chave obriga a mudar
 * esse ficheiro (e `scripts/indexnow-deploy.mjs`).
 */
export const INDEXNOW_KEY = "1d9ba28f372f5cf73c84e4051466b887";

const ENDPOINT = "https://api.indexnow.org/indexnow";

/**
 * Envia caminhos (`/leiria-centro`, …) para o IndexNow. Só em produção: um
 * preview anunciaria endereços que não são os públicos. Nunca lança — um
 * aviso falhado não pode estragar o guardar no painel.
 */
export async function submitToIndexNow(paths: (string | null | undefined)[]): Promise<void> {
  if (process.env.VERCEL_ENV !== "production") return;
  const urlList = [...new Set(paths.filter((p): p is string => Boolean(p)))].map(
    (p) => new URL(p, CANONICAL_ORIGIN).toString(),
  );
  if (urlList.length === 0) return;

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(CANONICAL_ORIGIN).host,
        key: INDEXNOW_KEY,
        keyLocation: `${CANONICAL_ORIGIN}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(5000),
    });
    // 200 e 202 são sucesso; 202 = chave ainda a ser validada.
    if (!res.ok) console.warn("[indexnow]", res.status, urlList.length, "URLs");
  } catch (e) {
    console.warn("[indexnow]", e instanceof Error ? e.message : e);
  }
}

/** Caminho público de um produto ou barbeiro, a partir do `unit_id`. */
export async function unitItemPaths(
  unitId: string | null | undefined,
  kind: "produtos" | "barbeiros",
  slug: string | null | undefined,
): Promise<string[]> {
  if (!unitId) return ["/"];
  const { data } = await createAdminClient().from("units").select("slug").eq("id", unitId).maybeSingle();
  const unitSlug = (data as { slug?: string } | null)?.slug;
  if (!unitSlug) return ["/"];
  return ["/", `/${unitSlug}`, ...(slug ? [`/${unitSlug}/${kind}/${slug}`] : [])];
}
