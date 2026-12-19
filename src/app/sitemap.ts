import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/utils";
import { SERVICE_PAGES } from "@/lib/catalog/paginas-servico";
import { createAdminClient } from "@/lib/supabase/admin";
import { imageUrls as allImageUrls } from "@/lib/seo";
import { primaryProducts, productPath } from "@/lib/product-canonical";

// O Next escreve `<image:loc>` sem escapar: um `&` num endereço partia o XML.
const imageUrls = (...urls: (string | null | undefined)[]) =>
  allImageUrls(...urls).map((u) => u.replace(/&/g, "&amp;"));

// Era `force-dynamic`, o que regerava o sitemap (e as queries todas ao Supabase)
// a cada pedido de crawler. Uma hora de cache chega para um catálogo que muda
// pontualmente.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), priority: 1, changeFrequency: "weekly" },
    // /privacidade e /termos saíram: são noindex e um sitemap só deve listar
    // páginas para indexar.
    // Páginas de serviço: estáticas, não dependem da base de dados.
    { url: absoluteUrl("/servicos"), priority: 0.8, changeFrequency: "monthly" },
    // Indexável e ligada do menu, mas faltava aqui.
    { url: absoluteUrl("/programa"), priority: 0.6, changeFrequency: "monthly" },
    ...SERVICE_PAGES.map((p) => ({
      url: absoluteUrl(`/servicos/${p.slug}`),
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
  ];

  try {
    const sb = createAdminClient();
    const { data: units } = await sb
      .from("units")
      .select("slug, banner_url, gallery")
      .eq("active", true);
    const { data: barbers } = await sb
      .from("barbers")
      .select("slug, photo_url, units!inner(slug)")
      .eq("active", true);
    const { data: products } = await sb
      .from("products")
      .select("slug, image_url, units!inner(slug)")
      .eq("active", true);

    // Cada URL leva as suas imagens (sitemap de imagens): é assim que o Google
    // as descobre e liga à página, o que lhe permite mostrar a miniatura ao
    // lado do resultado.
    type UnitImgs = { slug: string; banner_url: string | null; gallery: string[] | null };
    const unitRows = (units ?? []) as unknown as UnitImgs[];
    const home = entries[0];
    home.images = imageUrls(...unitRows.map((u) => u.banner_url));
    for (const u of unitRows) {
      // `created_at` nunca muda e mentia sobre a última alteração. Sem data
      // real de atualização, é melhor não declarar nenhuma. A equipa e os
      // contactos são secções desta página — já não têm endereço próprio.
      entries.push({
        url: absoluteUrl(`/${u.slug}`),
        priority: 0.9,
        changeFrequency: "weekly",
        images: imageUrls(u.banner_url, ...(u.gallery ?? [])),
      });
    }
    // `barbers` e `products` não têm coluna de timestamp, por isso ficam sem
    // `lastModified` em vez de levarem uma data inventada. Acrescentar
    // `updated_at` a essas tabelas numa migração futura torna isto real.
    for (const b of (barbers ?? []) as unknown as { slug: string; photo_url: string | null; units: { slug: string } }[]) {
      entries.push({
        url: absoluteUrl(`/${b.units.slug}/barbeiros/${b.slug}`),
        priority: 0.7,
        changeFrequency: "monthly",
        images: imageUrls(b.photo_url),
      });
    }
    // Um produto à venda nas duas casas entra uma vez só: a versão principal
    // (as outras têm canonical para ela).
    const productRows = (products ?? []) as unknown as { slug: string; image_url: string | null; units: { slug: string } }[];
    for (const p of primaryProducts(productRows.map((r) => ({ ...r, unitSlug: r.units.slug })))) {
      entries.push({
        url: absoluteUrl(productPath(p)),
        priority: 0.7,
        changeFrequency: "weekly",
        images: imageUrls(p.image_url),
      });
    }
  } catch (e) {
    // No DB configured yet — return just the homepage
    console.error("[sitemap]", e);
  }

  return entries;
}
