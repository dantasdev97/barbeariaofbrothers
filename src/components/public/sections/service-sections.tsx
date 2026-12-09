import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getUnitCatalog } from "@/lib/catalog/servicos";
import {
  SERVICE_PAGES,
  comboItems,
  fromPrice,
  soloItems,
  type ServicePage,
} from "@/lib/catalog/paginas-servico";
import { streetLabel, unitNumber } from "@/lib/unit-info";
import { BookingButton } from "@/components/public/booking-button";

type Fmt = (n: number) => string;

function PriceRows({ items, fmt }: { items: { name: string; price: number }[]; fmt: Fmt }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.name} className="flex items-baseline justify-between gap-6 py-3.5">
          <span className="text-[15px] leading-snug text-foreground">{item.name}</span>
          <span className="shrink-0 text-[17px] font-bold tabular-nums tracking-[-0.02em]">
            {fmt(item.price)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Um cartão por unidade com as linhas do serviço e os combos que o incluem,
 * e a marcação dessa unidade. As duas casas não têm a mesma oferta, por isso
 * cada cartão mostra só o que existe no Buk dessa unidade.
 */
export function ServiceUnitPrices({
  page,
  units,
  t,
  fmt,
}: {
  page: ServicePage;
  units: UnitRow[];
  t: Dictionary;
  fmt: Fmt;
}) {
  const cards = units
    .map((unit) => {
      const catalog = getUnitCatalog(unit.slug);
      if (!catalog) return null;
      const solo = soloItems(catalog, page.family);
      const combos = comboItems(catalog, page.family);
      if (!solo.length && !combos.length) return null;
      return { unit, solo, combos };
    })
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className={cards.length > 1 ? "grid gap-6 lg:grid-cols-2" : "mx-auto max-w-xl"}>
      {cards.map(({ unit, solo, combos }) => {
        const street = streetLabel(unit);
        return (
          <article
            key={unit.id}
            className="surface flex flex-col px-6 pb-6 pt-7 sm:px-8 sm:pt-8"
          >
            <p className="eyebrow">
              {t.header.unitLabel} {unitNumber(unit)}
            </p>
            <h3 className="display-3 mt-2">
              {street ?? unit.name}
            </h3>

            {solo.length > 0 && (
              <div className="mt-5">
                <PriceRows items={solo} fmt={fmt} />
              </div>
            )}
            {combos.length > 0 && (
              <div className="mt-6">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t.unitPage.groups.combos}
                </h4>
                <div className="mt-1">
                  <PriceRows items={combos} fmt={fmt} />
                </div>
              </div>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-7">
              <BookingButton
                unit={unit}
                label={t.site.hero.primary}
                source="service-page"
              />
              <Link
                href={`/${unit.slug}`}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
              >
                {t.homeLanding.viewUnit}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/**
 * Mosaicos para as páginas de serviço, com o preço "desde".
 *
 * As páginas de serviço são só em português, por isso recebem sempre o
 * dicionário pt — incluindo o rótulo do botão de marcação, que de outro modo
 * seguiria o idioma do visitante a meio de uma página em português.
 */
export function ServiceTiles({
  exclude,
  t,
  fmt,
}: {
  exclude?: ServicePage["slug"];
  t: Dictionary;
  fmt: Fmt;
}) {
  const pages = SERVICE_PAGES.filter((p) => p.slug !== exclude);
  return (
    <ul className={`grid gap-4 ${pages.length > 2 ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
      {pages.map((p) => {
        const price = fromPrice(p.family);
        return (
          <li key={p.slug}>
            <Link
              href={`/servicos/${p.slug}`}
              className="group/tile surface flex h-full flex-col p-6 transition-[border-color,scale] duration-200 ease-out-strong active:scale-[0.98] hover-fine:hover:border-ink sm:p-7"
            >
              <span className="display-3">{p.name}</span>
              {price !== null && (
                <span className="mt-1 text-[15px] tabular-nums text-muted-foreground">
                  {t.homeLanding.fromPrice.replace("{price}", fmt(price))}
                </span>
              )}
              <span className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-ink">
                Ver serviço
                <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out-strong hover-fine:group-hover/tile:translate-x-0.5" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
