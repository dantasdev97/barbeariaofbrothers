#!/usr/bin/env node
/**
 * Depois de cada build de produção na Vercel, avisa o IndexNow (Bing, Yandex…)
 * de todos os endereços do sitemap. Assim uma publicação não fica semanas à
 * espera de que o Bing volte a passar.
 *
 * Os endereços vêm do sitemap que o build acabou de gerar; se não existir (ou
 * vier sem as páginas da base de dados), junta-se o sitemap que está público.
 *
 * Nunca falha o build: qualquer erro só fica no log.
 */
import { existsSync, readFileSync } from "node:fs";

const KEY = "1d9ba28f372f5cf73c84e4051466b887"; // = INDEXNOW_KEY em src/lib/indexnow.ts
const ORIGIN = "https://www.barbeariaofbrothers.pt";
const BUILT_SITEMAP = ".next/server/app/sitemap.xml.body";

const locs = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.startsWith(`${ORIGIN}/`));

async function main() {
  if (process.env.VERCEL_ENV !== "production") {
    console.log("[indexnow] não é produção — nada a enviar.");
    return;
  }

  const urls = new Set();
  if (existsSync(BUILT_SITEMAP)) for (const u of locs(readFileSync(BUILT_SITEMAP, "utf8"))) urls.add(u);
  try {
    const res = await fetch(`${ORIGIN}/sitemap.xml`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) for (const u of locs(await res.text())) urls.add(u);
  } catch (e) {
    console.warn("[indexnow] sitemap público indisponível:", e?.message ?? e);
  }
  if (urls.size === 0) {
    console.warn("[indexnow] sem endereços.");
    return;
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(ORIGIN).host,
      key: KEY,
      keyLocation: `${ORIGIN}/${KEY}.txt`,
      urlList: [...urls].slice(0, 10000),
    }),
    signal: AbortSignal.timeout(10000),
  });
  console.log(`[indexnow] ${urls.size} endereços enviados → HTTP ${res.status}`);
}

main().catch((e) => console.warn("[indexnow]", e?.message ?? e)).finally(() => process.exit(0));
