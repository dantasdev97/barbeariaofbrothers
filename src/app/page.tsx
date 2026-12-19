import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { TrackedLink } from "@/components/public/tracked-link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { BarberRow, UnitRow } from "@/types/database.types";
import { getAllUnits, getBarbersByUnit, getLoyaltyUnits } from "@/lib/data";
import { getUnitProgram, startingPoints } from "@/lib/loyalty/unit-program";
import { allItems, getUnitCatalog } from "@/lib/catalog/servicos";
import { SERVICE_TILES, fromPrice } from "@/lib/catalog/paginas-servico";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import { ORGANIZATION_ID, buildOrganizationJsonLd, buildWebPageJsonLd, homeMetadata, imageUrls } from "@/lib/seo";
import { getServerI18n } from "@/lib/i18n/server";
import { streetLabel, unitNumber } from "@/lib/unit-info";
import { unitHeroMedia, unitShortName } from "@/lib/unit-media";
import { ContactLink } from "@/components/public/contact-link";
import { HomeStatus } from "@/components/public/home-status";
import { Reveal } from "@/components/public/reveal";
import { UnitMedia } from "@/components/public/unit-media";
import { HomeReviews } from "@/components/public/sections/home-reviews";
import { MarqueeBand } from "@/components/public/sections/marquee-band";
import { SectionHeader, euroFormatter } from "@/components/public/sections/unit-sections";
import { SiteFooter } from "@/components/public/site-chrome";
import { InstagramIcon, WhatsAppIcon } from "@/components/public/social-icons";

export const metadata = homeMetadata();

const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

/** Selo redondo com texto a rodar devagar. Decorativo: escondido dos leitores de ecrã. */
function SpinBadge() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="h-[72px] w-[72px] shrink-0 text-ink">
      <defs>
        <path id="badge-circle" d="M50 50m-39 0a39 39 0 1 1 78 0a39 39 0 1 1-78 0" />
      </defs>
      <g className="spin-badge origin-center animate-spin-slow">
        {/* `textLength` fecha o círculo exatamente, seja qual for a fonte carregada. */}
        <text className="fill-current text-[9px] font-semibold uppercase">
          <textPath href="#badge-circle" textLength="240" lengthAdjust="spacing">
            Of Brothers · Leiria · Desde 2012 ·
          </textPath>
        </text>
      </g>
      <circle cx="50" cy="50" r="5" className="fill-brand" />
    </svg>
  );
}

/** Etiquetas de cada casa, só com o que os dados dela dizem. */
function unitChips(unit: UnitRow, barbers: BarberRow[], t: Dictionary, euro: (n: number) => string): string[] {
  const h = t.site.home;
  const catalog = getUnitCatalog(unit.slug);
  const chips: string[] = [];

  if (barbers.length === 1) chips.push(barbers[0].name);
  else if (barbers.length > 1) chips.push(interpolate(h.barbers, { n: barbers.length }));

  if (catalog) {
    const items = allItems(catalog);
    const combos = catalog.groups.find((g) => g.id === "combos")?.items ?? [];
    const hasCare = Boolean(catalog.groups.find((g) => g.id === "outros")?.items.length);
    chips.push(interpolate(h.services, { n: items.length }));
    chips.push(hasCare ? h.care : h.cutsBeard);
    if (chips.length < 4 && combos.length) {
      chips.push(interpolate(h.combosFrom, { price: euro(Math.min(...combos.map((c) => c.price))) }));
    }
  }
  return chips.slice(0, 3);
}

export default async function HomePage() {
  const [units, loyaltyUnits, { dict: t, locale }] = await Promise.all([
    getAllUnits(),
    getLoyaltyUnits(),
    getServerI18n(),
  ]);
  const [barbersByUnit, program] = await Promise.all([
    Promise.all(units.map((u) => getBarbersByUnit(u.id))),
    getUnitProgram(loyaltyUnits[0]?.id),
  ]);
  const euro = euroFormatter(locale);
  const h = t.site.home;
  const signup = startingPoints(program.bonuses).signup;

  // Um só botão de WhatsApp no topo só faz sentido se as casas partilharem o
  // número. Com números diferentes, cada um fica na página da sua unidade.
  const whatsapps = [...new Set(units.map((u) => u.whatsapp).filter(Boolean))];
  const whatsapp = whatsapps.length === 1 ? whatsapps[0] : null;
  const instagram = units.map((u) => u.socials?.instagram).find(Boolean);

  const jsonLd = [
    buildWebPageJsonLd({
      path: "/",
      name: "Barbearia em Leiria | Of Brothers",
      image: imageUrls(...units.map((u) => u.banner_url))[0] ?? null,
      mainEntityId: ORGANIZATION_ID(),
    }),
    buildOrganizationJsonLd(units),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="min-h-[100dvh] bg-background text-foreground">
        <header className="wrap flex items-center justify-between gap-3 pb-2 pt-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Barbearia Of Brothers"
              className="flex h-14 shrink-0 items-center"
            >
              <Image src="/logo.png" alt="Barbearia Of Brothers" width={576} height={433} priority className="h-14 w-auto" />
            </Link>
            <SpinBadge />
          </div>
          <div className="flex items-center gap-2">
            {instagram && (
              <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="icon-btn h-12 w-12">
                <InstagramIcon className="h-5 w-5" />
              </a>
            )}
            {whatsapp && (
              <ContactLink
                kind="whatsapp"
                number={whatsapp}
                source="home-header"
                aria-label="WhatsApp"
                className="icon-btn h-12 w-12"
              >
                <WhatsAppIcon className="h-[22px] w-[22px]" />
              </ContactLink>
            )}
          </div>
        </header>

        {/* ───────────────────────── Escolha da casa ───────────────────────── */}
        <section className="wrap pb-16 pt-8 lg:pb-24 lg:pt-14">
          <div className="rise" style={i(0)}>
            <HomeStatus units={units.map((u) => ({ number: unitNumber(u), hours: u.hours }))} />
          </div>

          <h1 className="display-1 rise mt-6" style={i(1)}>
            <span className="eyebrow mb-4 block">{h.eyebrow}</span>
            {h.title1}
            <br />
            <span className="text-brand-strong">{h.title2}</span>
          </h1>

          <p className="rise mt-6 max-w-[36rem] text-[18px] leading-[1.6] text-muted-foreground lg:text-[19px]" style={i(2)}>
            {h.intro}
          </p>

          {units.length === 0 ? (
            <div className="surface mt-10 p-6">
              <h2 className="display-3">{t.home.noUnitsTitle}</h2>
              <p className="mt-3 text-muted-foreground">{t.home.noUnitsDesc}</p>
            </div>
          ) : (
            <ul className="mt-9 grid gap-4 lg:grid-cols-2 lg:gap-6">
              {units.map((unit, n) => {
                const media = unitHeroMedia(unit);
                const street = streetLabel(unit);
                const short = unitShortName(unit, street ?? unit.name);
                const label = `${t.header.unitLabel} ${unitNumber(unit)}`;
                return (
                  <li key={unit.id} className="rise" style={i(3 + n)}>
                    <TrackedLink
                      href={`/${unit.slug}`}
                      event="unit_select"
                      params={{ unit: unit.slug, source: "home-card" }}
                      aria-label={`${label} — ${short}. ${unit.address ?? ""}`}
                      className="surface group block overflow-hidden p-2.5 transition-transform duration-200 ease-out-strong active:scale-[0.985]"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem]">
                        <UnitMedia
                          video={media.video}
                          image={media.image}
                          alt={`${unit.name} — ${street ?? "Leiria"}`}
                          priority={n === 0}
                          sizes="(min-width: 1024px) 560px, 100vw"
                          className="transition-transform duration-700 ease-out-strong hover-fine:group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-white">
                          {label}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-4 px-3 pt-5">
                        <div className="min-w-0">
                          <h2 className="text-[30px] font-bold leading-none tracking-[-0.03em] lg:text-[36px]">
                            {short}
                          </h2>
                          {unit.address && (
                            <p className="mt-2 text-[16px] leading-snug text-muted-foreground">{unit.address}</p>
                          )}
                        </div>
                        <span
                          aria-hidden="true"
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-ink transition-transform duration-200 ease-out-strong hover-fine:group-hover:translate-x-1"
                        >
                          <ArrowRight className="h-5 w-5" />
                        </span>
                      </div>

                      <ul className="flex flex-wrap gap-2 px-3 pb-3 pt-5">
                        {unitChips(unit, barbersByUnit[n], t, euro).map((chip) => (
                          <li key={chip} className="chip">
                            {chip}
                          </li>
                        ))}
                      </ul>
                    </TrackedLink>
                  </li>
                );
              })}
            </ul>
          )}

          {loyaltyUnits.length > 0 && (
            <Reveal className="mt-4 lg:mt-6">
              <Link
                href="/programa"
                className="group flex items-center justify-between gap-5 rounded-[1.75rem] bg-ink p-6 text-white transition-transform duration-200 ease-out-strong active:scale-[0.985] sm:p-8"
              >
                <div>
                  <h2 className="display-3">{h.loyaltyTitle}</h2>
                  <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/65">
                    {signup ? interpolate(h.loyaltyText, { n: signup }) : h.loyaltyTextPlain}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 transition-[background-color,color] duration-200 hover-fine:group-hover:bg-brand hover-fine:group-hover:text-ink"
                >
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </Link>
            </Reveal>
          )}
        </section>

        <MarqueeBand />

        {/* ───────────────────────────── Serviços ──────────────────────────── */}
        {/* Renderiza a partir de `t.homeLanding.services`, a mesma lista que
            alimenta o `makesOffer` do JSON-LD em `src/lib/seo.ts`, para que o
            conteúdo visível e a marcação não possam divergir. Cada linha leva
            à página do serviço, com o preço mais baixo das duas unidades. */}
        <section className="py-20 lg:py-28">
          <div className="wrap lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <Reveal className="lg:sticky lg:top-12 lg:self-start">
              <SectionHeader
                eyebrow={t.homeLanding.servicesEyebrow}
                title={t.homeLanding.servicesTitle}
                subtitle={t.homeLanding.servicesSubtitle}
              />
            </Reveal>

            <Reveal index={1} className="mt-8 lg:mt-0">
              <ul className="surface divide-y divide-border overflow-hidden">
                {t.homeLanding.services.map((name, n) => {
                  const tile = SERVICE_TILES[n];
                  const price = tile ? fromPrice(tile.family) : null;
                  return (
                    <li key={name}>
                      <Link
                        href={tile?.href ?? "/servicos"}
                        className="group flex min-h-[4.25rem] items-center gap-4 px-5 py-3.5 transition-colors duration-150 active:bg-bg-surface hover-fine:hover:bg-background sm:px-6"
                      >
                        <span className="min-w-0 flex-1 text-[18px] font-semibold tracking-[-0.015em]">{name}</span>
                        {price !== null && (
                          <span className="shrink-0 text-[15px] tabular-nums text-muted-foreground">
                            {interpolate(t.homeLanding.fromPrice, { price: euro(price) })}
                          </span>
                        )}
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out-strong hover-fine:group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link
                href="/servicos"
                className="mt-4 inline-flex min-h-11 items-center text-[15px] font-semibold underline decoration-border decoration-2 underline-offset-[5px] transition-colors duration-150 hover-fine:hover:decoration-brand"
              >
                {t.homeLanding.allServices}
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ───────────────────────── Avaliações Google ─────────────────────── */}
        {/* Sem chave da Google não aparece. Em `Suspense` para que a home nunca
            fique à espera da Google. */}
        <Suspense fallback={null}>
          <HomeReviews units={units} t={t} locale={locale} />
        </Suspense>
      </main>

      <SiteFooter units={units} />
    </>
  );
}
