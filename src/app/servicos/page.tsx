import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getAllUnits } from "@/lib/data";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { canonicalUnitSlug } from "@/lib/unit-slugs";
import { UNIT_SLUGS } from "@/lib/catalog/paginas-servico";
import { streetLabel, unitNumber } from "@/lib/unit-info";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServicesItemListJsonLd,
  minBasePrice,
} from "@/lib/seo";
import { formatEuro } from "@/lib/catalog/servicos";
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
  const units = UNIT_SLUGS.map((s) => allUnits.find((u) => canonicalUnitSlug(u.slug) === s)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u),
  );
  const t = dictionaries.pt;
  const fmt = euroFormatter("pt");

  // Resposta direta a "quanto custa um corte masculino em Leiria?", com os
  // preços reais do catálogo: é a frase que o Google e os motores de IA citam.
  const cut = minBasePrice("corte-tradicional");
  const fade = minBasePrice("degrade");
  const beard = minBasePrice("barba");
  const priceAnswer = cut
    ? `Um corte masculino na Of Brothers custa desde ${formatEuro(cut)}${
        fade ? `, o degradê desde ${formatEuro(fade)}` : ""
      }${beard ? ` e a barba desde ${formatEuro(beard)}` : ""}.`
    : null;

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
        <section className="pb-16 pt-8 sm:pt-12">
          <div className="wrap">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1 text-[13px] text-muted-foreground">
                <li>
                  <Link href="/" className="inline-flex min-h-11 items-center transition-colors duration-150 hover-fine:hover:text-foreground">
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

            <h1 className="rise display-1 mt-8 max-w-3xl">
              Serviços e preços
            </h1>
            <p className="rise lead mt-5 max-w-2xl" style={{ "--i": 1 } as React.CSSProperties}>
              {priceAnswer && <>{priceAnswer} </>}
              Degradê, corte tradicional, barba e barboterapia nas duas barbearias Of Brothers em
              Leiria. Cada unidade tem o seu preçário: abaixo estão os dois, tal como aparecem no Buk.
            </p>

            {/* Saltos diretos para o preçário de cada unidade. */}
            <ul className="mt-8 flex flex-wrap gap-2">
              {units.map((u) => (
                <li key={u.id}>
                  <a
                    href={`#unidade-${unitNumber(u)}`}
                    className="btn btn-sm btn-ghost"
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

        {units.map((u) => (
          <div key={u.id}>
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
              bookLabel={t.site.hero.primary}
            />
          </div>
        ))}
      </main>

      <SiteFooter units={units} />
    </>
  );
}
