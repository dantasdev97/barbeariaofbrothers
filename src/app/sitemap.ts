import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/utils";
import { LEGAL_UPDATED } from "@/lib/seo";
import { SERVICE_PAGES } from "@/lib/catalog/paginas-servico";
import { createAdminClient } from "@/lib/supabase/admin";

// Era `force-dynamic`, o que regerava o sitemap (e as queries todas ao Supabase)
// a cada pedido de crawler. Uma hora de cache chega para um catálogo que muda
// pontualmente.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), priority: 1, changeFrequency: "weekly" },
    { url: absoluteUrl("/privacidade"), lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/termos"), lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    // Páginas de serviço: estáticas, não dependem da base de dados.
    { url: absoluteUrl("/servicos"), priority: 0.8, changeFrequency: "monthly" },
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
      .select("slug, created_at")
      .eq("active", true);
    // Inclui o slug da unidade: a página /barbeiros só entra se tiver equipa.
    const { data: barbers } = await sb
      .from("barbers")
      .select("slug, units!inner(slug)")
      .eq("active", true);
    const { data: products } = await sb
      .from("products")
      .select("slug, units!inner(slug)")
      .eq("active", true);

    const unitsWithTeam = new Set(
      ((barbers ?? []) as unknown as { units: { slug: string } }[]).map((b) => b.units.slug),
    );
    for (const u of (units ?? []) as unknown as { slug: string; created_at: string | null }[]) {
      const base = `/${u.slug}`;
      // `created_at` nunca muda e mentia sobre a última alteração. Sem data
      // real de atualização, é melhor não declarar nenhuma.
      entries.push(
        { url: absoluteUrl(base), priority: 0.9, changeFrequency: "weekly" },
        { url: absoluteUrl(`${base}/contato`), priority: 0.6, changeFrequency: "monthly" },
      );
      if (unitsWithTeam.has(u.slug)) {
        entries.push({ url: absoluteUrl(`${base}/barbeiros`), priority: 0.7, changeFrequency: "monthly" });
      }
    }
    // `barbers` e `products` não têm coluna de timestamp, por isso ficam sem
    // `lastModified` em vez de levarem uma data inventada. Acrescentar
    // `updated_at` a essas tabelas numa migração futura torna isto real.
    for (const b of (barbers ?? []) as unknown as { slug: string; units: { slug: string } }[]) {
      entries.push({
        url: absoluteUrl(`/${b.units.slug}/barbeiros/${b.slug}`),
        priority: 0.7,
        changeFrequency: "monthly",
      });
    }
    for (const p of (products ?? []) as unknown as { slug: string; units: { slug: string } }[]) {
      entries.push({
        url: absoluteUrl(`/${p.units.slug}/produtos/${p.slug}`),
        priority: 0.7,
        changeFrequency: "weekly",
      });
    }
  } catch (e) {
    // No DB configured yet — return just the homepage
    console.error("[sitemap]", e);
  }

  return entries;
}
