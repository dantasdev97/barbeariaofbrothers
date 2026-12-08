import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ChevronRight } from "lucide-react";
import { getAllUnits } from "@/lib/data";
import { dictionaries } from "@/lib/i18n/dictionaries";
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
  const units = UNIT_SLUGS.map((s) => allUnits.find((u) => u.slug === s)).filter(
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
        <section className="px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14">
          <div className="mx-auto max-w-5xl">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
                {crumbs.map((c, i) => (
                  <li key={c.path} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />}
                    {i < crumbs.length - 1 ? (
                      <Link
                        href={c.path}
                        className="transition-colors duration-150 hover-fine:hover:text-foreground"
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

            <h1 className="mt-8 max-w-3xl font-heading text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[64px] lg:text-[76px]">
              {page.h1}
            </h1>
            <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground sm:text-[19px]">
              {page.lead}
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-border pt-6">
              {from && (
                <div className="flex items-end gap-3">
                  <span className="text-[13px] uppercase tracking-[0.08em] text-muted-foreground">desde</span>
                  <span className="font-heading text-4xl font-semibold leading-none tabular-nums tracking-[-0.02em]">
                    {from}
                  </span>
                </div>
              )}
              {/* A marcação é por unidade: o botão leva aos cartões das duas. */}
              <a
                href="#precos"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-[15px] font-medium text-primary-foreground shadow-premium transition-[background-color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-brand-hover"
              >
                <Calendar className="h-4 w-4" />
                {t.header.bookNow}
              </a>
            </div>
          </div>
        </section>

        {/* ────────────────────────── PREÇOS ────────────────────────────── */}
        <section id="precos" className="scroll-mt-24 bg-bg-surface px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-5xl">
            <div className="mb-10 max-w-2xl">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                Preços por unidade
              </p>
              <h2 className="font-heading text-3xl font-semibold leading-[1.1] tracking-[-0.02em] sm:text-4xl">
                Escolha a unidade e marque.
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
                Os mesmos preços que vê ao marcar no Buk.
              </p>
            </div>
            <ServiceUnitPrices page={page} units={units} t={t} fmt={fmt} />
          </div>
        </section>

        {/* ─────────────────────────── TEXTO ────────────────────────────── */}
        <section className="px-4 py-20 sm:px-6 sm:py-24">
          {/* Mesma margem esquerda do hero; só a medida do texto é mais curta. */}
          <div className="mx-auto max-w-5xl space-y-16 [&>*]:max-w-3xl">
            {page.sections.map((sec) => (
              <div key={sec.title} id={sec.id} className="scroll-mt-24">
                <h2 className="font-heading text-3xl font-semibold leading-[1.1] tracking-[-0.02em]">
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
        <section className="px-4 pb-24 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-6 font-heading text-2xl font-semibold tracking-[-0.015em]">Outros serviços</h2>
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
