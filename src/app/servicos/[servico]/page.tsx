import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ChevronRight } from "lucide-react";
import { getAllUnits } from "@/lib/data";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { canonicalUnitSlug } from "@/lib/unit-slugs";
import { SERVICE_PAGES, UNIT_SLUGS, getServicePage } from "@/lib/catalog/paginas-servico";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildServiceFaq,
  buildServiceJsonLd,
  notFoundMetadata,
  serviceFromPriceLabel,
} from "@/lib/seo";
import { SiteFooter, SiteHeader } from "@/components/public/site-chrome";
import { FaqSection, euroFormatter } from "@/components/public/sections/unit-sections";
import { ServiceTiles, ServiceUnitPrices } from "@/components/public/sections/service-sections";

type Params = { servico: string };

/** Só os serviços com página; qualquer outro slug é 404. */
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return SERVICE_PAGES.map((p) => ({ servico: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { servico } = await params;
  const page = getServicePage(servico);
  if (!page) return notFoundMetadata("Serviço não encontrado");
  const from = serviceFromPriceLabel(page);
  return buildPageMetadata({
    path: `/servicos/${page.slug}`,
    index: true,
    title: page.metaTitle(from),
    description: page.metaDescription(from),
  });
}

export default async function ServicePageRoute({ params }: { params: Promise<Params> }) {
  const { servico } = await params;
  const page = getServicePage(servico);
  if (!page) notFound();

  const allUnits = await getAllUnits();
  // Ordem fixa (Unidade 1, Unidade 2), seja qual for a ordem na base de dados.
  const units = UNIT_SLUGS.map((s) => allUnits.find((u) => canonicalUnitSlug(u.slug) === s)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u),
  );

  // Página só em português — ver `paginas-servico.ts`.
  const t = dictionaries.pt;
  const fmt = euroFormatter("pt");
  const from = serviceFromPriceLabel(page);
  const faq = buildServiceFaq(page, units);

  const crumbs = [
    { name: "Início", path: "/" },
    { name: "Serviços", path: "/servicos" },
    { name: page.name, path: `/servicos/${page.slug}` },
  ];
  const jsonLd = [buildBreadcrumbJsonLd(crumbs), buildServiceJsonLd(page, units), buildFaqJsonLd(faq)];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader units={units} current="services" />

      <main className="bg-background text-foreground" lang="pt-PT">
        {/* ───────────────────────────── HERO ───────────────────────────── */}
        <section className="pb-14 pt-8 sm:pb-20 sm:pt-12">
          <div className="wrap">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
                {crumbs.map((c, i) => (
                  <li key={c.path} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />}
                    {i < crumbs.length - 1 ? (
                      <Link
                        href={c.path}
                        className="inline-flex min-h-11 items-center transition-colors duration-150 hover-fine:hover:text-foreground"
                      >
                        {c.name}
                      </Link>
                    ) : (
                      <span aria-current="page" className="text-foreground">
                        {c.name}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>

            <h1 className="rise display-1 mt-8 max-w-3xl">
              {page.h1}
            </h1>
            <p className="rise lead mt-5 max-w-2xl" style={{ "--i": 1 } as React.CSSProperties}>
              {page.lead}
            </p>

            <div className="rise mt-9 flex flex-wrap items-center justify-between gap-6 border-t border-border pt-6" style={{ "--i": 2 } as React.CSSProperties}>
              {from && (
                <div className="flex items-end gap-3">
                  <span className="text-[13px] uppercase tracking-[0.08em] text-muted-foreground">desde</span>
                  <span className="text-[40px] font-bold leading-none num tracking-[-0.03em]">
                    {from}
                  </span>
                </div>
              )}
              {/* A marcação é por unidade: o botão leva aos cartões das duas. */}
              <a
                href="#precos"
                className="btn btn-brand"
              >
                <Calendar className="h-[18px] w-[18px]" />
                {t.site.hero.primary}
              </a>
            </div>
          </div>
        </section>

        {/* ────────────────────────── PREÇOS ────────────────────────────── */}
        <section id="precos" className="scroll-mt-24 bg-bg-surface py-16 sm:py-24">
          <div className="wrap">
            <div className="mb-10 max-w-2xl">
              <p className="eyebrow mb-3">
                Preços por unidade
              </p>
              <h2 className="display-2">
                Escolhe a unidade e marca.
              </h2>
              <p className="lead mt-3">
                Os mesmos preços que vês ao marcar no Buk.
              </p>
            </div>
            <ServiceUnitPrices page={page} units={units} t={t} fmt={fmt} />
          </div>
        </section>

        {/* ─────────────────────────── TEXTO ────────────────────────────── */}
        <section className="py-16 sm:py-24">
          {/* Mesma margem esquerda do hero; só a medida do texto é mais curta. */}
          <div className="wrap space-y-14 [&>*]:max-w-3xl">
            {page.sections.map((sec) => (
              <div key={sec.title} id={sec.id} className="scroll-mt-24">
                <h2 className="display-3">
                  {sec.title}
                </h2>
                <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-foreground/80">
                  {sec.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <FaqSection items={faq} t={t} />

        {/* ─────────────────────── OUTROS SERVIÇOS ──────────────────────── */}
        <section className="pb-24 pt-16">
          <div className="wrap">
            <h2 className="display-3 mb-6">Outros serviços</h2>
            <ServiceTiles exclude={page.slug} t={t} fmt={fmt} />
            <div className="mt-8">
              <Link
                href="/servicos"
                className="text-sm font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
              >
                {t.homeLanding.allServices}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter units={units} />
    </>
  );
}
