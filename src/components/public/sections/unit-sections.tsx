import Link from "next/link";
import { ChevronDown, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getUnitCatalog } from "@/lib/catalog/servicos";
import { DAY_KEYS, lisbonNow, parseAddress } from "@/lib/unit-info";
import type { FaqItem } from "@/lib/seo";
import { formatPhonePT } from "@/lib/utils";
import { BookingButton } from "@/components/public/booking-button";
import { ContactLink } from "@/components/public/contact-link";

/** "15 €" em pt/de/fr/es, "€15" em en — o formato que cada leitor espera. */
export function euroFormatter(locale: Locale) {
  const nf = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  return (n: number) => nf.format(n);
}

export function SectionHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
      <h2 className="font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-5xl">
        {title}
      </h2>
      {subtitle && <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

/**
 * Preçário da unidade, a partir das listas reais do Buk.
 *
 * É o conteúdo que as duas páginas de unidade não partilham: a Unidade 1 tem
 * 26 serviços, a Unidade 2 tem 8. Linhas finas, preço alinhado à direita em
 * algarismos tabulares — lê-se como uma carta, não como uma grelha de cartões.
 */
export function UnitPriceList({
  unit,
  t,
  locale,
  servicesHref,
  id = "servicos",
  heading,
  servicesLabel,
  bookLabel,
}: {
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  /** Link para a página geral de serviços, quando existir. */
  servicesHref?: string;
  /** Âncora da secção; a página /servicos mostra duas e precisa de ids distintos. */
  id?: string;
  /** Substitui o cabeçalho "Preçário desta unidade" fora da página da unidade. */
  heading?: { eyebrow: string; title: string; subtitle?: string };
  /** Texto do link `servicesHref`; por omissão "Ver todos os serviços e preços". */
  servicesLabel?: string;
  /** Rótulo fixo do botão, para páginas que não seguem o idioma do visitante. */
  bookLabel?: string;
}) {
  const catalog = getUnitCatalog(unit.slug);
  if (!catalog) return null;
  const fmt = euroFormatter(locale);
  const h = heading ?? {
    eyebrow: t.unitPage.pricesEyebrow,
    title: t.unitPage.pricesTitle,
    subtitle: t.unitPage.pricesSubtitle,
  };

  return (
    <section id={id} className="scroll-mt-32 px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <SectionHeader eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} />

        {/* `columns` em vez de grelha: os grupos têm alturas muito diferentes
            (1 a 9 linhas) e as colunas equilibram-se sozinhas. */}
        <div className="columns-1 gap-6 lg:columns-2">
          {catalog.groups.map((group) => (
            <div
              key={group.id}
              className="mb-6 break-inside-avoid rounded-2xl border border-border bg-card px-6 pb-3 pt-6 sm:px-8 sm:pt-7"
            >
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
                {t.unitPage.groups[group.id]}
              </h3>
              <ul className="mt-2 divide-y divide-border">
                {group.items.map((item) => (
                  <li key={item.name} className="flex items-baseline justify-between gap-6 py-3.5">
                    <span className="text-[15px] leading-snug text-foreground">{item.name}</span>
                    <span className="shrink-0 font-heading text-[17px] font-semibold tabular-nums tracking-[-0.01em]">
                      {fmt(item.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col items-center gap-4">
          <BookingButton
            unit={unit}
            label={bookLabel}
            className="rounded-full px-7 py-3.5 text-[15px] font-medium"
          />
          {servicesHref && (
            <Link
              href={servicesHref}
              className="text-sm font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
            >
              {servicesLabel ?? t.homeLanding.allServices}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Morada, horário e contactos diretos — na própria página da unidade, que antes
 * só os tinha no rodapé. O dia de hoje fica destacado.
 */
export function UnitWhere({ unit, t }: { unit: UnitRow; t: Dictionary }) {
  const address = parseAddress(unit.address);
  const phone = unit.phone ?? unit.whatsapp;
  const today = lisbonNow().day;

  return (
    <section className="px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <SectionHeader eyebrow={t.unitPage.whereEyebrow} title={t.unitPage.whereTitle} />

        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
              <MapPin className="h-3.5 w-3.5" />
              {t.contato.address}
            </div>
            {address ? (
              <address className="mt-4 not-italic">
                <span className="block font-heading text-2xl font-semibold leading-tight tracking-[-0.01em]">
                  {address.street}
                </span>
                <span className="mt-1 block text-[15px] text-muted-foreground">
                  {[address.postalCode, address.locality].filter(Boolean).join(" ")}
                </span>
              </address>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">{t.contato.notSet}</p>
            )}

            <div className="mt-8 flex flex-wrap gap-2">
              {unit.maps_url && (
                <a
                  href={unit.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-foreground hover-fine:hover:text-background"
                >
                  <Navigation className="h-4 w-4" />
                  Google Maps
                </a>
              )}
              {unit.whatsapp && (
                <ContactLink
                  kind="whatsapp"
                  number={unit.whatsapp}
                  unitId={unit.id}
                  source="unit-where"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-foreground hover-fine:hover:text-background"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </ContactLink>
              )}
              {phone && (
                <ContactLink
                  kind="phone"
                  number={phone}
                  unitId={unit.id}
                  source="unit-where"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium tabular-nums transition-[background-color,color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-foreground hover-fine:hover:text-background"
                >
                  <Phone className="h-4 w-4" />
                  {formatPhonePT(phone)}
                </ContactLink>
              )}
            </div>
          </div>

          {unit.hours && (
            <div className="rounded-2xl border border-border bg-bg-surface p-6 sm:p-8">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
                {t.contato.hoursTitle}
              </div>
              <dl className="mt-3 divide-y divide-border">
                {DAY_KEYS.map((day) => {
                  const slot = unit.hours?.[day];
                  const isToday = day === today;
                  return (
                    <div
                      key={day}
                      className="flex items-center justify-between py-2.5 text-[15px]"
                      aria-current={isToday ? "date" : undefined}
                    >
                      <dt className={isToday ? "font-semibold text-foreground" : "text-muted-foreground"}>
                        {t.contato.days[day]}
                      </dt>
                      <dd
                        className={
                          slot?.open && slot?.close
                            ? `tabular-nums ${isToday ? "font-semibold text-foreground" : ""}`
                            : "text-muted-foreground/60"
                        }
                      >
                        {slot?.open && slot?.close ? `${slot.open} — ${slot.close}` : t.contato.closed}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Perguntas frequentes com `<details>` nativo: acessível por teclado e leitor
 * de ecrã sem JavaScript. Abre sem animação de altura — é informação, e a
 * resposta tem de estar lá no instante do toque.
 */
export function FaqSection({ items, t }: { items: FaqItem[]; t: Dictionary }) {
  if (!items.length) return null;
  return (
    <section className="px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <SectionHeader eyebrow={t.unitPage.faqEyebrow} title={t.unitPage.faqTitle} />
        <div className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-left font-heading text-[17px] font-medium leading-snug tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out-strong group-open:rotate-180" />
              </summary>
              <p className="pb-5 pr-10 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
