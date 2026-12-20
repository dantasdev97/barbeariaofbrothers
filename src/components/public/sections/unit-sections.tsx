import Link from "next/link";
import { GaLink } from "@/components/public/ga-link";
import { MessageCircle, Navigation, Phone } from "lucide-react";
import type { LoyaltyServiceRow, UnitRow } from "@/types/database.types";
import type { Locale } from "@/lib/i18n/config";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import { getUnitCatalog, type ServiceGroup } from "@/lib/catalog/servicos";
import { pointsForItem } from "@/lib/catalog/pontos";
import { DAY_KEYS, intlPhone, lisbonNow, parseAddress } from "@/lib/unit-info";
import { SERVICE_PAGES } from "@/lib/catalog/paginas-servico";
import { unitSecondaryMedia } from "@/lib/unit-media";
import type { FaqItem } from "@/lib/seo";
import { ContactLink } from "@/components/public/contact-link";
import { Reveal } from "@/components/public/reveal";
import { UnitMedia } from "@/components/public/unit-media";
import { UnitMap } from "@/components/public/unit-map";
import { ServiceMenu, type MenuTab } from "@/components/public/sections/service-menu";
import { FaqAccordion } from "@/components/public/sections/faq-accordion";

/** "15 €" em pt/de/fr/es, "€15" em en — o formato que cada leitor espera. */
export function euroFormatter(locale: Locale) {
  const nf = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  return (n: number) => nf.format(n);
}

/** Cabeçalho de secção: rótulo pequeno em caixa alta e título grande. */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className={`display-2 ${eyebrow ? "mt-3" : ""}`}>{title}</h2>
      {subtitle && <p className="lead mt-4 max-w-xl">{subtitle}</p>}
    </div>
  );
}

/** Ordem dos separadores: os combos primeiro, que é o que mais se marca. */
const TAB_ORDER: ServiceGroup["id"][] = ["combos", "cortes", "barba", "outros"];

/**
 * Preçário da unidade, a partir das listas reais do Buk.
 *
 * É o conteúdo que as duas páginas de unidade não partilham: a Unidade 1 tem
 * 26 serviços, a Unidade 2 tem 8. Cada linha abre o Buk dessa unidade.
 *
 * Com `services` (os serviços do programa de pontos dessa unidade), as linhas
 * que têm correspondência clara mostram os pontos que dão.
 */
export function UnitPriceList({
  unit,
  t,
  locale,
  services = [],
  servicesHref,
  id = "servicos",
  heading,
  servicesLabel,
  serviceLinks = false,
}: {
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  services?: LoyaltyServiceRow[];
  /** Link para a página geral de serviços, quando existir. */
  servicesHref?: string;
  /** Âncora da secção; a página /servicos mostra duas e precisa de ids distintos. */
  id?: string;
  /** Substitui o cabeçalho fora da página da unidade. */
  heading?: { eyebrow: string; title: string; subtitle?: string };
  /** Texto do link `servicesHref`; por omissão "Ver todos os serviços e preços". */
  servicesLabel?: string;
  /** Mantido por compatibilidade com as páginas de serviço. */
  bookLabel?: string;
  /** Liga a cada página de serviço (/servicos/degrade, …). Só na página da unidade. */
  serviceLinks?: boolean;
}) {
  const catalog = getUnitCatalog(unit.slug);
  if (!catalog) return null;
  const fmt = euroFormatter(locale);
  const h = heading ?? { eyebrow: t.site.menu.eyebrow, title: t.site.menu.title };

  const tabs: MenuTab[] = TAB_ORDER.flatMap((groupId) => {
    const group = catalog.groups.find((g) => g.id === groupId);
    if (!group?.items.length) return [];
    return [
      {
        id: group.id,
        label: group.id === "outros" ? t.site.menu.care : t.unitPage.groups[group.id],
        items: group.items.map((item) => {
          const points = pointsForItem(item, services);
          return {
            name: item.name,
            price: fmt(item.price),
            points: points ? interpolate(t.site.menu.points, { n: points }) : null,
          };
        }),
      },
    ];
  });
  const anyPoints = tabs.some((tab) => tab.items.some((item) => item.points));

  return (
    <section id={id} className="scroll-mt-36 py-16 lg:scroll-mt-24 lg:py-28">
      <div className="wrap lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeader eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} />
        </Reveal>

        <Reveal index={1} className="mt-6 lg:mt-0">
          <ServiceMenu id={id} unitId={unit.id} bukUrl={unit.buk_url} tabs={tabs} />
          {unit.buk_url && (
            <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
              {anyPoints ? t.site.menu.notePoints : t.site.menu.note}
            </p>
          )}
          {servicesHref && (
            <Link
              href={servicesHref}
              className="mt-3 inline-flex min-h-11 items-center text-[15px] font-semibold text-foreground underline decoration-border decoration-2 underline-offset-[5px] transition-colors duration-150 hover-fine:hover:decoration-brand"
            >
              {servicesLabel ?? t.homeLanding.allServices}
            </Link>
          )}
          {serviceLinks && (
            // Ligação interna da unidade para cada serviço em Leiria: dá ao
            // Google o caminho e o contexto ("Degradê em Leiria") de cada página.
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {SERVICE_PAGES.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/servicos/${p.slug}`}
                    className="inline-flex min-h-11 items-center text-[14.5px] text-muted-foreground underline decoration-border underline-offset-[5px] transition-colors duration-150 hover-fine:hover:text-foreground"
                  >
                    {p.h1}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
    </section>
  );
}

type DayKey = (typeof DAY_KEYS)[number];

/** Junta dias seguidos com o mesmo horário. `value` é null quando fecha. */
function groupHours(hours: NonNullable<UnitRow["hours"]>) {
  const groups: { days: DayKey[]; value: string | null }[] = [];
  for (const day of DAY_KEYS) {
    const slot = hours[day];
    const value = slot?.open && slot?.close ? `${slot.open} – ${slot.close}` : null;
    const last = groups[groups.length - 1];
    if (last && last.value === value) last.days.push(day);
    else groups.push({ days: [day], value });
  }
  return groups;
}

/**
 * "Visita-nos": morada, horário da semana com o dia de hoje destacado e os
 * três contactos diretos. Com foto ou vídeo da casa quando o painel tem um
 * que o topo da página não usou.
 */
export function UnitWhere({ unit, t }: { unit: UnitRow; t: Dictionary }) {
  const address = parseAddress(unit.address);
  const phone = unit.phone ?? unit.whatsapp;
  const today = lisbonNow().day;
  const media = unitSecondaryMedia(unit);
  const hasMedia = Boolean(media.video || media.image);

  return (
    <section id="visita" className="scroll-mt-36 py-16 lg:scroll-mt-24 lg:py-28">
      <div className="wrap">
        <Reveal>
          <SectionHeader title={t.site.visit.title} />
        </Reveal>

        <Reveal
          index={1}
          className={`surface mt-8 overflow-hidden ${hasMedia ? "lg:grid lg:grid-cols-2" : "lg:max-w-3xl"}`}
        >
          {hasMedia && (
            <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[420px]">
              <UnitMedia
                video={media.video}
                image={media.image}
                alt={unit.name}
                sizes="(min-width: 1024px) 560px, 100vw"
              />
            </div>
          )}

          <div className="p-5 sm:p-8">
            {address ? (
              <address className="not-italic">
                <span className="display-3 block">{address.street}</span>
                <span className="mt-1 block text-[16px] text-muted-foreground">
                  {[address.postalCode, address.locality].filter(Boolean).join(" ")}
                </span>
              </address>
            ) : (
              <p className="text-muted-foreground">{t.contato.notSet}</p>
            )}

            {/* Dias seguidos com o mesmo horário numa só linha: seis linhas
             * iguais de "09:30 – 19:30" eram o maior bloco do cartão e diziam
             * o mesmo que "Segunda – Sábado". */}
            {unit.hours && (
              <dl className="mt-6">
                {groupHours(unit.hours).map((g) => {
                  const isToday = g.days.includes(today);
                  const first = t.contato.days[g.days[0]];
                  const last = t.contato.days[g.days[g.days.length - 1]];
                  return (
                    <div
                      key={g.days[0]}
                      aria-current={isToday ? "date" : undefined}
                      className={`flex min-h-11 items-center justify-between gap-3 rounded-[10px] px-3 text-[16px] ${
                        isToday ? "bg-bg-surface font-semibold text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <dt>
                        {g.days.length === 1 ? first : `${first} – ${last}`}
                        {isToday && <span className="font-medium text-brand-ink"> · {t.site.visit.today}</span>}
                      </dt>
                      <dd className={g.value ? "shrink-0 tabular-nums" : "shrink-0"}>
                        {g.value ?? t.site.visit.closed}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}

            {/* Os três contactos lado a lado, do mesmo tamanho: em fila
             * solta o WhatsApp caía sozinho para a linha de baixo. */}
            <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(0,1fr))] gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
              {unit.maps_url && (
                <GaLink
                  href={unit.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-ink gap-1.5 px-2 sm:px-[1.125rem]"
                  event="directions_click"
                  params={{ unit: unit.slug, source: "unit-where" }}
                >
                  <Navigation className="h-4 w-4 shrink-0 max-[419px]:hidden" />
                  {t.site.visit.directions}
                </GaLink>
              )}
              {phone && (
                <ContactLink
                  kind="phone"
                  number={phone}
                  unitId={unit.id}
                  source="unit-where"
                  aria-label={`${t.site.visit.call} ${intlPhone(phone)}`}
                  className="btn btn-sm btn-ghost gap-1.5 px-2 sm:px-[1.125rem]"
                >
                  <Phone className="h-4 w-4 shrink-0 max-[419px]:hidden" />
                  {t.site.visit.call}
                </ContactLink>
              )}
              {unit.whatsapp && (
                <ContactLink
                  kind="whatsapp"
                  number={unit.whatsapp}
                  unitId={unit.id}
                  source="unit-where"
                  className="btn btn-sm btn-ghost gap-1.5 px-2 sm:px-[1.125rem]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 max-[419px]:hidden" />
                  WhatsApp
                </ContactLink>
              )}
            </div>
            {phone && (
              // Sempre com +351, igual ao Perfil da Empresa e ao JSON-LD.
              <p className="mt-4 text-[14.5px] tabular-nums text-muted-foreground">{intlPhone(phone)}</p>
            )}
          </div>
        </Reveal>

        {unit.address && (
          <Reveal
            index={2}
            className={`surface mt-4 overflow-hidden ${hasMedia ? "" : "lg:max-w-3xl"}`}
          >
            <UnitMap
              query={`${unit.name}, ${unit.address}`}
              title={interpolate(t.site.visit.map, { unit: unit.name })}
              showLabel={t.site.visit.showMap}
              note={t.site.visit.mapNote}
            />
          </Reveal>
        )}
      </div>
    </section>
  );
}

/** Perguntas frequentes. As respostas ficam no HTML mesmo fechadas. */
export function FaqSection({ items, t }: { items: FaqItem[]; t: Dictionary }) {
  if (!items.length) return null;
  return (
    <section id="perguntas" className="scroll-mt-36 pb-20 pt-0 lg:scroll-mt-24 lg:pb-32 lg:pt-4">
      <div className="wrap lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeader title={t.site.faq.title} />
        </Reveal>
        <Reveal index={1} className="mt-8 lg:mt-0">
          <FaqAccordion items={items} />
        </Reveal>
      </div>
    </section>
  );
}
