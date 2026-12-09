import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import type {
  BarberRow,
  LoyaltyRewardRow,
  ProductRow,
  UnitRow,
} from "@/types/database.types";
import type { Locale } from "@/lib/i18n/config";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import { allItems, getUnitCatalog } from "@/lib/catalog/servicos";
import { findLoyaltyService, normalizeName } from "@/lib/catalog/pontos";
import { startingPoints, type UnitProgram } from "@/lib/loyalty/unit-program";
import { streetLabel, unitNumber } from "@/lib/unit-info";
import { isVideoUrl, unitGallery, unitHeroMedia } from "@/lib/unit-media";
import { formatPrice, formatPriceOrAsk } from "@/lib/utils";
import { BookingButton } from "@/components/public/booking-button";
import { OpenStatusBadge } from "@/components/public/open-status";
import { Reveal } from "@/components/public/reveal";
import { UnitMedia } from "@/components/public/unit-media";
import { LoyaltyCalculator } from "@/components/public/sections/loyalty-calculator";
import { SectionHeader, euroFormatter } from "@/components/public/sections/unit-sections";

const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

/** Sublinhado à mão por baixo da segunda linha do título. */
export function Underline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 14"
      fill="none"
      className="pointer-events-none absolute -bottom-[0.14em] left-0 h-auto w-full overflow-visible"
    >
      <path
        className="draw"
        d="M3 9.5C46 4 92 11.5 141 7.5S236 3.5 297 8"
        pathLength={1}
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Preços "desde" de uma unidade, lidos do preçário dela. */
function unitPrices(slug: string) {
  const catalog = getUnitCatalog(slug);
  if (!catalog) return { cutFrom: null, comboFrom: null, hasCare: false };
  const cuts = allItems(catalog).filter(
    (item) =>
      item.families.length === 1 &&
      (item.families[0] === "degrade" || item.families[0] === "corte-tradicional"),
  );
  const combos = catalog.groups.find((g) => g.id === "combos")?.items ?? [];
  return {
    cutFrom: cuts.length ? Math.min(...cuts.map((c) => c.price)) : null,
    comboFrom: combos.length ? Math.min(...combos.map((c) => c.price)) : null,
    hasCare: Boolean(catalog.groups.find((g) => g.id === "outros")?.items.length),
  };
}

/**
 * Topo da página da unidade.
 *
 * A primeira linha do H1 ("Barbearia em Leiria · rua") é a que diz ao Google
 * e ao visitante onde está; o título grande é o da marca. A entrada é em
 * cascata, uma vez por visita: selo, título, texto, botões, foto, números.
 */
export function UnitHero({
  unit,
  t,
  locale,
  barberCount,
  hasPoints,
}: {
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  barberCount: number;
  hasPoints: boolean;
}) {
  const h = t.site.hero;
  const fmt = euroFormatter(locale);
  const street = streetLabel(unit);
  const media = unitHeroMedia(unit);
  const { cutFrom, comboFrom, hasCare } = unitPrices(unit.slug);

  const stats = [
    { value: "2012", label: h.since },
    barberCount >= 2
      ? { value: String(barberCount), label: h.barbers }
      : comboFrom !== null
        ? { value: fmt(comboFrom), label: h.combosFrom }
        : null,
    cutFrom !== null ? { value: fmt(cutFrom), label: h.cutFrom } : null,
  ].filter((s): s is { value: string; label: string } => s !== null);

  const intro = [
    street ? interpolate(hasCare ? h.withCare : h.basic, { street }) : null,
    unit.buk_url ? (hasPoints ? h.bookPoints : h.book) : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className="overflow-hidden pb-12 pt-7 lg:pb-24 lg:pt-16">
      <div className="wrap lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16">
        <div>
          <div className="rise" style={i(0)}>
            <OpenStatusBadge hours={unit.hours} />
          </div>

          <h1 className="display-1 rise mt-6" style={i(1)}>
            <span className="eyebrow mb-4 block">
              {t.hero.leadingLine}
              {street && <> · {street}</>}
            </span>
            {h.title1}
            <br />
            <span className="relative inline-block">
              {h.title2}
              <Underline />
            </span>
          </h1>

          {intro && (
            <p className="rise mt-7 max-w-[34rem] text-[18px] leading-[1.6] text-muted-foreground lg:text-[19px]" style={i(2)}>
              {intro}
            </p>
          )}

          <div className="rise mt-7 flex flex-wrap gap-2.5" style={i(3)}>
            <BookingButton unit={unit} tone="ink" icon={false} source="hero" className="flex-1 sm:flex-none" />
            <a href="#servicos" className="btn btn-ghost flex-1 sm:flex-none">
              {h.secondary}
            </a>
          </div>
        </div>

        <div className="relative mt-9 lg:mt-0">
          <div
            className="media-reveal relative aspect-[4/3] overflow-hidden rounded-[28px] lg:aspect-[5/6] lg:max-h-[640px] lg:w-full"
            style={i(4)}
          >
            <div className="media-settle absolute inset-0">
              <UnitMedia
                video={media.video}
                image={media.image}
                alt={`${unit.name} — ${street ?? "Leiria"}`}
                priority
                sizes="(min-width: 1024px) 600px, 100vw"
              />
            </div>
            {/* Sombra em baixo: dá chão ao cartão dos números sobre qualquer imagem. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 to-transparent" />
          </div>

          <dl
            className="rise absolute bottom-4 left-4 flex rounded-[1.25rem] bg-white py-3 shadow-[0_12px_32px_-10px_rgba(19,18,16,0.35)] lg:bottom-6 lg:left-6 lg:py-4"
            style={i(7)}
          >
            {stats.map((s, idx) => (
              <div key={s.label} className={`flex flex-col-reverse px-4 lg:px-6 ${idx > 0 ? "border-l border-border" : ""}`}>
                <dt className="mt-0.5 text-[13px] text-muted-foreground">{s.label}</dt>
                <dd className="text-[23px] font-bold leading-tight tracking-[-0.03em] num lg:text-[28px]">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function instagramHandle(url: string | undefined): string | null {
  if (!url) return null;
  const handle = url.replace(/\/+$/, "").split("/").pop()?.replace(/^@/, "").split("?")[0];
  return handle ? `@${handle}` : null;
}

/**
 * Equipa em carrossel horizontal no telemóvel (scroll nativo com encaixe — o
 * dedo manda, com a inércia do sistema) e em grelha no computador.
 */
export function TeamSection({ unit, barbers, t }: { unit: UnitRow; barbers: BarberRow[]; t: Dictionary }) {
  if (!barbers.length) return null;
  const s = t.site.team;
  const many = barbers.length > 1;

  return (
    <section id="equipa" className="scroll-mt-36 bg-bg-surface py-16 lg:scroll-mt-24 lg:py-28">
      <Reveal className="wrap flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{s.eyebrow}</p>
          <h2 className="display-2 mt-3 max-w-[11ch] lg:max-w-none">{many ? s.title : s.titleOne}</h2>
        </div>
        {many && (
          <span aria-hidden="true" className="flex items-center gap-1 whitespace-nowrap pb-2 text-[15px] text-muted-foreground lg:hidden">
            {s.swipe} <ArrowRight className="h-4 w-4" />
          </span>
        )}
      </Reveal>

      <ul
        className={`snap-row mt-8 scroll-px-6 gap-4 px-6 pb-2 sm:scroll-px-8 sm:px-8 lg:mx-auto lg:grid lg:max-w-[1180px] lg:gap-6 lg:overflow-visible ${
          barbers.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        {barbers.map((b, idx) => {
          const handle = instagramHandle(b.socials?.instagram);
          const first = b.name.split(" ")[0];
          return (
            <li key={b.id} className={many ? "w-[78%] max-w-[330px] lg:w-auto lg:max-w-none" : "w-full max-w-[380px] lg:max-w-none"}>
              <Reveal index={idx} className="h-full">
                <article className="surface flex h-full flex-col p-3 pb-4">
                  <Link
                    href={`/${unit.slug}/barbeiros/${b.slug}`}
                    aria-label={interpolate(s.profile, { name: b.name })}
                    className="group relative block aspect-[5/6] overflow-hidden rounded-[1.25rem] bg-bg-surface"
                  >
                    {b.photo_url ? (
                      <Image
                        src={b.photo_url}
                        alt={b.name}
                        fill
                        sizes="(min-width: 1024px) 360px, 78vw"
                        className="object-cover transition-transform duration-500 ease-out-strong hover-fine:group-hover:scale-[1.04]"
                      />
                    ) : (
                      // Sem foto: as iniciais, grandes. Nunca um "foto aqui".
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center text-[104px] font-bold tracking-[-0.06em] text-ink/[0.12]"
                      >
                        {initials(b.name)}
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col px-2 pt-4">
                    <p className="text-[13px] font-semibold tabular-nums text-brand-ink">
                      {String(idx + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 text-[23px] font-bold leading-tight tracking-[-0.03em]">
                      <Link href={`/${unit.slug}/barbeiros/${b.slug}`}>{b.name}</Link>
                    </h3>
                    <p className="mt-1 text-[15.5px] text-muted-foreground">
                      {handle && b.socials?.instagram ? (
                        <a
                          href={b.socials.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-colors duration-150 hover-fine:hover:text-foreground"
                        >
                          {handle}
                        </a>
                      ) : (
                        (b.speciality ?? s.role)
                      )}
                    </p>
                    <BookingButton
                      unit={unit}
                      barber={b}
                      tone="ink"
                      icon={false}
                      label={interpolate(s.bookWith, { name: first })}
                      className="mt-5 w-full"
                    />
                  </div>
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Cartão fidelidade: o que dá pontos e a calculadora "quanto falta para…".
 * Só aparece se a unidade participa no programa e tem algo configurado.
 */
export function LoyaltySection({
  unit,
  t,
  program,
  hasCard,
}: {
  unit: UnitRow;
  t: Dictionary;
  program: UnitProgram;
  hasCard: boolean;
}) {
  const l = t.site.loyalty;
  const start = startingPoints(program.bonuses);
  const tiles = [
    ...(start.signup ? [{ label: l.signup, points: start.signup }] : []),
    ...(start.instagram ? [{ label: l.instagram, points: start.instagram }] : []),
    ...program.services.map((s) => ({ label: s.name, points: s.points_value })),
  ];
  if (!unit.loyalty_active || (!tiles.length && !program.rewards.length)) return null;

  const perCut = findLoyaltyService(program.services, "Corte")?.points_value ?? null;
  const perCombo =
    findLoyaltyService(program.services, "Corte e barba", "Corte + barba", "Corte com barba")
      ?.points_value ?? null;

  return (
    <section id="pontos" className="scroll-mt-36 bg-ink py-16 text-white lg:scroll-mt-24 lg:py-28">
      <div className="wrap lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        <Reveal>
          <p className="inline-flex min-h-8 items-center rounded-full bg-brand/15 px-3.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-brand">
            {l.badge}
          </p>
          <h2 className="display-2 mt-5">{l.title}</h2>
          <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/65">{l.text}</p>

          {tiles.length > 0 && (
            <ul className="mt-8 grid grid-cols-2 gap-2.5">
              {tiles.map((tile) => (
                <li key={tile.label} className="rounded-[14px] border border-white/[0.07] bg-ink-soft px-4 py-3.5">
                  <span className="block text-[15.5px] leading-snug text-white/65">{tile.label}</span>
                  <span className="mt-1 block text-[24px] font-bold leading-tight tracking-[-0.03em] num">
                    +{tile.points} <span className="text-[15px] font-semibold tracking-normal text-brand">{l.pts}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        <Reveal index={1} className="mt-8 lg:mt-0">
          <LoyaltyCalculator
            unitId={unit.id}
            unitSlug={unit.slug}
            hasCard={hasCard}
            rewards={program.rewards.map((r) => ({ id: r.id, name: r.name, cost: r.points_cost }))}
            start={start}
            perCut={perCut}
            perCombo={perCombo}
          />
        </Reveal>
      </div>
    </section>
  );
}

/**
 * Recompensa que corresponde a um produto, para o selo "ou 120 pts".
 * Só com nome igual (ou um a começar pelo outro): na dúvida, não mostra.
 */
function rewardForProduct(product: ProductRow, rewards: LoyaltyRewardRow[]): LoyaltyRewardRow | null {
  const name = normalizeName(product.name);
  return (
    rewards.find((r) => {
      const n = normalizeName(r.name);
      return n.length >= 4 && (n === name || name.startsWith(`${n} `) || n.startsWith(`${name} `));
    }) ?? null
  );
}

export function ShopSection({
  unit,
  products,
  rewards,
  t,
}: {
  unit: UnitRow;
  products: ProductRow[];
  rewards: LoyaltyRewardRow[];
  t: Dictionary;
}) {
  if (!products.length) return null;
  const s = t.site.shop;
  const matches = new Map(products.map((p) => [p.id, rewardForProduct(p, rewards)]));
  const anyPoints = [...matches.values()].some(Boolean);

  return (
    <section id="produtos" className="scroll-mt-36 py-16 lg:scroll-mt-24 lg:py-28">
      <Reveal className="wrap">
        <SectionHeader eyebrow={s.eyebrow} title={s.title} subtitle={anyPoints ? s.textPoints : s.text} />
      </Reveal>

      <ul className="snap-row mt-8 scroll-px-6 gap-4 px-6 pb-2 sm:scroll-px-8 sm:px-8 lg:mx-auto lg:grid lg:max-w-[1180px] lg:grid-cols-4 lg:gap-6 lg:overflow-visible">
        {products.map((p, idx) => {
          const out = p.out_of_stock || p.stock === 0;
          const reward = matches.get(p.id);
          const onSale = p.compare_at_price_cents != null && p.compare_at_price_cents > p.price_cents;
          return (
            <li key={p.id} className="w-[62%] max-w-[260px] lg:w-auto lg:max-w-none">
              <Reveal index={Math.min(idx, 4)} className="h-full">
                <Link
                  href={`/${unit.slug}/produtos/${p.slug}`}
                  className="group flex h-full flex-col transition-transform duration-150 ease-out-strong active:scale-[0.98]"
                >
                  <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-white">
                    {p.image_url ? (
                      <Image
                        src={p.image_url}
                        alt={p.name}
                        fill
                        sizes="(min-width: 1024px) 270px, 62vw"
                        className={`object-cover transition-transform duration-500 ease-out-strong hover-fine:group-hover:scale-[1.04] ${out ? "opacity-50 grayscale" : ""}`}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag className="h-9 w-9 text-ink/20" />
                      </div>
                    )}
                    {out ? (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold">
                        {t.shop.soldOut}
                      </span>
                    ) : reward ? (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold tabular-nums text-white">
                        {interpolate(s.orPoints, { n: reward.points_cost })}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3.5 line-clamp-2 text-[16px] font-semibold leading-snug tracking-[-0.01em]">
                    {p.name}
                  </h3>
                  <p className="mt-auto flex items-baseline gap-2 pt-1.5">
                    <span className={p.price_cents > 0 ? "text-[19px] font-bold tracking-[-0.03em] num" : "text-[15px] text-muted-foreground"}>
                      {formatPriceOrAsk(p.price_cents)}
                    </span>
                    {onSale && (
                      <s className="text-[13.5px] text-muted-foreground">{formatPrice(p.compare_at_price_cents!)}</s>
                    )}
                  </p>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * "Trabalhos": fotos e vídeos carregados no painel, em duas colunas
 * desencontradas. Os vídeos correm mudos e em repetição só enquanto estão no
 * ecrã (`UnitMedia`). Sem nada carregado a secção não existe — não se mostram
 * molduras vazias.
 */
export function GallerySection({ unit, t }: { unit: UnitRow; t: Dictionary }) {
  const photos = unitGallery(unit);
  if (!photos.length) return null;
  const columns = [photos.filter((_, n) => n % 2 === 0), photos.filter((_, n) => n % 2 === 1)];
  const label = `${t.header.unitLabel} ${unitNumber(unit)}`;

  return (
    <section id="trabalhos" className="scroll-mt-36 bg-bg-surface py-16 lg:scroll-mt-24 lg:py-28">
      <div className="wrap">
        <Reveal className="flex items-end justify-between gap-4">
          <h2 className="display-2">{t.site.gallery.title}</h2>
          {unit.socials?.instagram && (
            <a
              href={unit.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-1.5 inline-flex min-h-11 items-center gap-1.5 text-[16px] font-semibold text-foreground"
            >
              Instagram <ArrowRight className="h-4 w-4" />
            </a>
          )}
        </Reveal>

        <div className="mt-8 grid grid-cols-2 gap-3 lg:gap-5">
          {columns.map((col, c) => (
            <div key={c} className={`space-y-3 lg:space-y-5 ${c === 1 ? "pt-10 lg:pt-16" : ""}`}>
              {col.map((src, n) => {
                const number = n * 2 + c + 1;
                return (
                  <Reveal
                    key={src}
                    index={c}
                    className={`relative overflow-hidden rounded-[1.5rem] bg-border ${
                      (n + c) % 2 === 0 ? "aspect-[4/5]" : "aspect-square"
                    }`}
                  >
                    {isVideoUrl(src) ? (
                      <UnitMedia
                        video={src}
                        alt={interpolate(t.site.gallery.alt, { n: number, unit: label })}
                        sizes="(min-width: 1024px) 560px, 50vw"
                        preload="metadata"
                      />
                    ) : (
                      <Image
                        src={src}
                        alt={interpolate(t.site.gallery.alt, { n: number, unit: label })}
                        fill
                        sizes="(min-width: 1024px) 560px, 50vw"
                        className="object-cover"
                      />
                    )}
                  </Reveal>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
