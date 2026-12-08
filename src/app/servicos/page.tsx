import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getAllUnits } from "@/lib/data";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { UNIT_SLUGS } from "@/lib/catalog/paginas-servico";
import { streetLabel, unitNumber } from "@/lib/unit-info";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServicesItemListJsonLd,
} from "@/lib/seo";
import { SiteFooter, SiteHeader } from "@/components/public/site-chrome";
import { UnitPriceList, euroFormatter } from "@/components/public/sections/unit-sections";
import { ServiceTiles } from "@/components/public/sections/service-sections";

export const metadata: Metadata = buildPageMetadata({
  path: "/servicos",
  index: true,
  title: "Serviços e preços em Leiria",
  description:
    "Preçário das duas barbearias Of Brothers em Leiria: degradê, corte tradicional, barba, barboterapia e combos. Preços reais de cada unidade e marcação online.",
});

/**
 * Página geral de serviços. Até aqui `/servicos` redirecionava para a homepage
 * (era um URL do site antigo); passa a ter conteúdo próprio: as páginas de
 * cada serviço e o preçário completo das duas unidades, lado a lado.
 */
export default async function ServicosPage() {
  const allUnits = await getAllUnits();
  const units = UNIT_SLUGS.map((s) => allUnits.find((u) => u.slug === s)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u),
  );
  const t = dictionaries.pt;
  const fmt = euroFormatter("pt");

  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: "Início", path: "/" },
      { name: "Serviços", path: "/servicos" },
    ]),
    buildServicesItemListJsonLd(),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader units={units} current="services" />

      <main className="bg-background text-foreground" lang="pt-PT">
        <section className="px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
          <div className="mx-auto max-w-5xl">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1 text-[13px] text-muted-foreground">
                <li>
                  <Link href="/" className="transition-colors duration-150 hover-fine:hover:text-foreground">
                    Início
                  </Link>
                </li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />
                  <span aria-current="page" className="text-foreground">
                    Serviços
                  </span>
                </li>
              </ol>
            </nav>

            <h1 className="mt-8 max-w-3xl font-heading text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[64px] lg:text-[76px]">
              Serviços e preços
            </h1>
            <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground sm:text-[19px]">
              Degradê, corte tradicional, barba e barboterapia nas duas barbearias Of Brothers em
              Leiria. Cada unidade tem o seu preçário: abaixo estão os dois, tal como aparecem no Buk.
            </p>

            {/* Saltos diretos para o preçário de cada unidade. */}
            <ul className="mt-8 flex flex-wrap gap-2">
              {units.map((u) => (
                <li key={u.id}>
                  <a
                    href={`#unidade-${unitNumber(u)}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-foreground hover-fine:hover:text-background"
                  >
                    {t.header.unitLabel} {unitNumber(u)}
                    {streetLabel(u) && <span className="ml-1.5 text-muted-foreground">· {streetLabel(u)}</span>}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-14">
              <ServiceTiles t={t} fmt={fmt} />
            </div>
          </div>
        </section>

        {units.map((u, i) => (
          <div key={u.id} className={i % 2 === 0 ? "bg-bg-surface" : undefined}>
            <UnitPriceList
              unit={u}
              t={t}
              locale="pt"
              id={`unidade-${unitNumber(u)}`}
              heading={{
                eyebrow: `${t.header.unitLabel} ${unitNumber(u)}`,
                title: streetLabel(u) ?? u.name,
                subtitle: t.unitPage.pricesSubtitle,
              }}
              servicesHref={`/${u.slug}`}
              servicesLabel={`${t.homeLanding.viewUnit} →`}
              bookLabel={t.header.bookNow}
            />
          </div>
        ))}
      </main>

      <SiteFooter units={units} />
    </>
  );
}
