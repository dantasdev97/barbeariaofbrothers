import type { Metadata } from "next";
import type { BarberRow, ProductRow, UnitRow } from "@/types/database.types";
import { absoluteUrl } from "@/lib/utils";
import { dictionaries, interpolate } from "@/lib/i18n/dictionaries";
import {
  basePrice,
  formatEuro,
  getUnitCatalog,
  itemsInFamily,
  priceRange,
  type UnitCatalog,
} from "@/lib/catalog/servicos";
import { DAY_KEYS, intlPhone, parseAddress, streetLabel, summarizeHours, unitNumber } from "@/lib/unit-info";
import { unitZone } from "@/lib/unit-slugs";
import {
  SERVICE_PAGES,
  comboItems,
  fromPrice,
  soloItems,
  type ServicePage,
} from "@/lib/catalog/paginas-servico";

type PageSeo = {
  title?: string;
  description?: string;
  path?: string;
  ogImage?: string;
};

/**
 * Robots das páginas indexáveis. Sem `max-image-preview:large` o Google fica
 * pela pré-visualização "standard" e raramente põe a miniatura da página ao
 * lado do resultado no telemóvel.
 */
export const INDEX_ROBOTS = {
  index: true,
  follow: true,
  "max-image-preview": "large",
  "max-snippet": -1,
  "max-video-preview": -1,
} as const;

/**
 * Imagens que o Google pode usar como miniatura: só fotos e ilustrações, nunca
 * vídeos, e sem repetidos.
 */
export function imageUrls(...urls: (string | null | undefined)[]): string[] {
  const isImage = (u: string | null | undefined): u is string =>
    Boolean(u) && !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(u as string);
  return [...new Set(urls.filter(isImage))];
}

/**
 * `WebPage` com a imagem principal da página. É a forma que o Google documenta
 * para dizer qual imagem preferimos como miniatura no resultado — nas páginas
 * de produto havia várias candidatas (o logótipo, a foto da loja do
 * `BarberShop`, os produtos relacionados) e nenhuma marcada como principal.
 */
export function buildWebPageJsonLd({
  path,
  name,
  image,
  mainEntityId,
}: {
  path: string;
  name: string;
  image?: string | null;
  mainEntityId?: string;
}) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    inLanguage: "pt-PT",
    isPartOf: { "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"), name: "Barbearia Of Brothers" },
    ...(image
      ? {
          primaryImageOfPage: { "@type": "ImageObject", url: image },
          image,
          thumbnailUrl: image,
        }
      : {}),
    ...(mainEntityId ? { mainEntity: { "@id": mainEntityId } } : {}),
  };
}

/**
 * Data da última revisão dos textos legais. Fonte única para o `lastModified`
 * do sitemap e para a data mostrada em `/privacidade` e `/termos`, para que a
 * cópia visível e o sitemap não possam divergir.
 */
export const LEGAL_UPDATED = new Date("2026-05-14T00:00:00Z");

export const LEGAL_UPDATED_LABEL = "14 de maio de 2026";

/** Ordered by real Search Console ranking — "barbearia leiria" leads every page. */
export const KEYWORDS = [
  "barbearia leiria",
  "barbeiro leiria",
  "corte de cabelo leiria",
  "barba leiria",
  "degradê leiria",
  "cabeleireiro masculino leiria",
  "barbearia of brothers",
];

/**
 * Builder central de metadata. Todas as páginas fora da árvore de unidades
 * devem passar por aqui.
 *
 * `path` e `index` são obrigatórios de propósito: o root layout já não declara
 * `alternates.canonical`, porque no App Router esse campo é herdado por todas as
 * rotas que não o sobrescrevam — foi assim que páginas legais, admin, login e
 * todos os 404 passaram a declarar a homepage como canónico. Tornar os dois
 * campos obrigatórios faz com que esquecer-se deles seja um erro de compilação
 * em vez de um bug silencioso em produção.
 */
export function buildPageMetadata({
  path,
  index,
  title,
  description,
  ogImage,
}: {
  /** Caminho absoluto a partir da raiz, ex. `/privacidade`. Vira canonical. */
  path: string;
  /** Decisão explícita de indexação. Sem default — tem de ser escolhida. */
  index: boolean;
  title?: string;
  description?: string;
  ogImage?: string;
}): Metadata {
  const canonical = absoluteUrl(path);

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical },
    robots: index ? INDEX_ROBOTS : { index: false, follow: false },
    openGraph: {
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      url: canonical,
      siteName: "Barbearia Of Brothers",
      locale: "pt_PT",
      type: "website",
      // Sem imagem própria, o cartão da marca: um `openGraph` definido na
      // página substitui o do layout, e as páginas de serviço ficavam sem
      // imagem nas partilhas.
      images: [ogImageEntry(ogImage ?? BRAND_OG_IMAGE())],
    },
  };
}

/**
 * Metadata para respostas 404. Um 404 nunca deve declarar-se indexável nem
 * apontar o canonical para outra página — em produção isto estava a fazer com
 * que cada URL partido dissesse ao Google que era a homepage.
 */
export function notFoundMetadata(title = "Página não encontrada"): Metadata {
  return {
    title,
    alternates: { canonical: null },
    robots: { index: false, follow: false },
  };
}

/** Preço base mais baixo de uma família de serviço entre as duas unidades. */
export function minBasePrice(family: Parameters<typeof basePrice>[1]): number | null {
  const prices = ["leiria-centro", "vale-de-lobos"]
    .map((s) => getUnitCatalog(s))
    .filter((c): c is UnitCatalog => Boolean(c))
    .map((c) => basePrice(c, family))
    .filter((p): p is number => typeof p === "number");
  return prices.length ? Math.min(...prices) : null;
}

/** "Degradê 15 €, corte 13 €. " — o mais barato entre as unidades, do catálogo. */
function homePriceLine(): string {
  const min = minBasePrice;
  const parts = [
    ["Degradê", min("degrade")],
    ["corte", min("corte-tradicional")],
  ].filter((x): x is [string, number] => typeof x[1] === "number");
  return parts.length ? `${parts.map(([n, p]) => `${n} ${formatEuro(p)}`).join(", ")}. ` : "";
}

export function homeMetadata(): Metadata {
  const title = "Barbearia em Leiria | Of Brothers — Cortes, Barba e Degradê";
  // "cabeleireiro masculino": 1 300 pesquisas/mês para "cabeleireiros leiria"
  // (Semrush, pt, dez. 2026) sem nenhuma barbearia no top 30.
  //
  // Search Console (16 meses até dez. 2026): "barbearia leiria" em 3,5.º com
  // CTR de 5,7% — baixo para essa posição. Preços reais e o tempo de marcação
  // dão a quem compara resultados um motivo para clicar neste.
  const description = `Barbearia e cabeleireiro masculino em Leiria desde 2012. ${homePriceLine()}Duas casas: Leiria Centro e Vale de Lobos. Marque online em 1 minuto.`;

  return {
    title: { absolute: title },
    description,
    keywords: KEYWORDS,
    alternates: { canonical: absoluteUrl("/") },
    openGraph: {
      title,
      description,
      url: absoluteUrl("/"),
      siteName: "Barbearia Of Brothers",
      locale: "pt_PT",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * Limite prático do que o Google mostra antes de truncar.
 * Acima disto o título aparece cortado com reticências nos resultados.
 */
export const TITLE_MAX = 60;

/**
 * Título das páginas internas de unidade.
 *
 * Produzia `Barbeiros — Barbearia em Leiria (Barbearia Of Brothers)` e o
 * template do root layout somava mais ` · Barbearia Of Brothers`: 79
 * caracteres, truncados no Google, com a marca repetida duas vezes. Agora
 * devolve um título absoluto (o template não lhe toca) e degrada por etapas
 * até caber, em vez de rebentar com nomes de produto longos.
 */
export function buildUnitPageTitle(label: string, unit: UnitRow): string {
  // O nome da unidade já contém a marca; só interessa o que a distingue.
  const unitNumber = unit.name.match(/(\d+)\s*$/)?.[1];
  const zone = unitZone(unit.slug);
  const unitSuffix = zone ? ` · ${zone}` : unitNumber ? ` · Unidade ${unitNumber}` : "";

  const candidates = [
    `${label} — Barbearia em Leiria${unitSuffix}`,
    `${label} — Barbearia em Leiria`,
    `${label}${unitSuffix}`,
    label,
  ];
  return candidates.find((c) => c.length <= TITLE_MAX) ?? label;
}

/**
 * Título da página de unidade. A rua é o que distingue as duas casas — antes os
 * títulos diferiam só num "2". Degrada até caber nos 60 caracteres.
 */
export function buildUnitHomeTitle(unit: UnitRow): string {
  const street = streetLabel(unit);
  // Com zona, o título começa por ela e deixa "Barbearia em Leiria" para a
  // homepage: antes as três páginas abriam com as mesmas palavras e o Google
  // alternava entre elas para "barbearia leiria".
  const zone = unitZone(unit.slug);
  if (zone) {
    const place = /leiria/i.test(zone) ? zone : `${zone}, Leiria`;
    const zoned = [
      ...(street ? [`Barbearia ${place} · ${street} | Of Brothers`] : []),
      `Barbearia ${place} | Of Brothers`,
      `Barbearia ${place}`,
    ];
    const fit = zoned.find((c) => c.length <= TITLE_MAX);
    if (fit) return fit;
  }
  const brand = /\d+\s*$/.test(unit.name) ? `Of Brothers ${unit.name.match(/(\d+)\s*$/)![1]}` : "Of Brothers";
  const candidates = street
    ? [
        `Barbearia em Leiria · ${street} | ${brand}`,
        `Barbearia em Leiria · ${street}`,
        `${street} | Barbearia ${brand}`,
      ]
    : [];
  candidates.push(`Barbearia em Leiria — ${unit.name}`);
  return candidates.find((c) => c.length <= TITLE_MAX) ?? candidates[candidates.length - 1];
}

/**
 * Meta description da unidade com preços e horário reais, lidos do catálogo e
 * da base de dados — o que mais pesa no clique a partir do Google e do Maps.
 */
export function buildUnitHomeDescription(unit: UnitRow): string {
  const catalog = getUnitCatalog(unit.slug);
  const parsed = parseAddress(unit.address);
  const where = parsed ? ` na ${parsed.street}, ${parsed.locality}` : " em Leiria";
  const parts: string[] = [];
  if (catalog) {
    const fade = basePrice(catalog, "degrade");
    const cut = basePrice(catalog, "corte-tradicional");
    const beard = itemsInFamily(catalog, "barba").filter((i) => i.families.length === 1)[0];
    if (fade) parts.push(`Degradê ${formatEuro(fade)}`);
    if (cut) parts.push(`corte ${formatEuro(cut)}`);
    if (beard) parts.push(`barba desde ${formatEuro(beard.price)}`);
  }
  const hours = summarizeHours(unit.hours, dictionaries.pt.contato.daysShort);
  return [
    `${unit.name}${where}.`,
    parts.length ? `${parts.join(", ")}.` : "",
    hours ? `${hours}.` : "",
    "Marque online.",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Os cartões gerados (`/api/og`, `opengraph-image`) são 1200×630. As fotos de
 * produto e de barbeiro são quadradas: declarar 1200×630 nelas era falso e
 * fazia as redes recortarem-nas mal.
 */
function ogImageEntry(url: string) {
  return /\/api\/og\/|\/opengraph-image/.test(url) ? { url, width: 1200, height: 630 } : { url };
}

/** Cartão de partilha da marca (`src/app/opengraph-image.tsx`). */
const BRAND_OG_IMAGE = () => absoluteUrl("/opengraph-image");

export function buildUnitMetadata(unit: UnitRow, page?: PageSeo): Metadata {
  const title = page?.title ?? unit.seo?.title ?? buildUnitHomeTitle(unit);
  const description =
    page?.description ?? unit.seo?.description ?? buildUnitHomeDescription(unit);
  const path = page?.path ?? `/${unit.slug}`;
  const ogImage =
    page?.ogImage ??
    unit.seo?.og_image ??
    absoluteUrl(`/api/og/${unit.slug}`);

  return {
    // Absoluto: o template do root (` · Barbearia Of Brothers`) somaria 24
    // caracteres e voltaria a empurrar os títulos para lá dos 60.
    title: { absolute: title },
    description,
    keywords: KEYWORDS,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      siteName: "Barbearia Of Brothers",
      locale: "pt_PT",
      type: "website",
      images: ogImage ? [ogImageEntry(ogImage)] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : [],
    },
  };
}

/**
 * Catálogo de preços em schema.org, a partir das listas reais do Buk. Substitui
 * o antigo `makesOffer`, que era igual nas duas unidades e anunciava serviços
 * que nenhuma delas faz (pigmentação).
 */
function offerCatalogJsonLd(catalog: UnitCatalog, unitName: string) {
  const labels = dictionaries.pt.unitPage.groups;
  return {
    "@type": "OfferCatalog",
    name: `Serviços e preços — ${unitName}`,
    itemListElement: catalog.groups.map((g) => ({
      "@type": "OfferCatalog",
      name: labels[g.id],
      itemListElement: g.items.map((i) => ({
        "@type": "Offer",
        price: i.price.toFixed(2),
        priceCurrency: "EUR",
        itemOffered: { "@type": "Service", name: i.name },
      })),
    })),
  };
}

export const ORGANIZATION_ID = () => absoluteUrl("/#organization");

export function buildLocalBusinessJsonLd(unit: UnitRow) {
  const catalog = getUnitCatalog(unit.slug);
  const range = catalog ? priceRange(catalog) : null;
  const address = parseAddress(unit.address);
  const street = streetLabel(unit);

  return {
    "@context": "https://schema.org",
    "@type": "BarberShop",
    "@id": absoluteUrl(`/${unit.slug}#salon`),
    name: unit.name,
    description: street
      ? `Barbearia em Leiria, na ${street}. Degradê, corte tradicional e barba, com marcação online. Desde 2012.`
      : "Barbearia em Leiria. Degradê, corte tradicional e barba, com marcação online. Desde 2012.",
    image: unit.banner_url ?? unit.logo_url ?? absoluteUrl("/logo.png"),
    logo: absoluteUrl("/logo.png"),
    url: absoluteUrl(`/${unit.slug}`),
    telephone: unit.phone || unit.whatsapp ? intlPhone((unit.phone || unit.whatsapp) as string) : undefined,
    // Intervalo real do preçário em vez do genérico "€€".
    priceRange: range ? `${formatEuro(range.min)} – ${formatEuro(range.max)}` : undefined,
    currenciesAccepted: "EUR",
    areaServed: { "@type": "City", name: "Leiria" },
    address: address
      ? {
          "@type": "PostalAddress",
          streetAddress: address.street,
          postalCode: address.postalCode ?? undefined,
          addressLocality: address.locality,
          addressRegion: "Leiria",
          addressCountry: "PT",
        }
      : undefined,
    hasMap: unit.maps_url ?? undefined,
    parentOrganization: { "@id": ORGANIZATION_ID() },
    // Sem `aggregateRating`: estava fixo em 4.9/120 para todas as unidades, sem
    // qualquer avaliação visível na página. Marcação de avaliações não
    // verificáveis viola a política de dados estruturados do Google e arrisca
    // ação manual. Só voltar quando houver avaliações reais renderizadas.
    sameAs: [
      unit.socials?.instagram,
      unit.socials?.facebook,
      unit.socials?.tiktok,
    ].filter(Boolean),
    openingHoursSpecification: hoursToSpecification(unit.hours ?? null),
    ...(catalog ? { hasOfferCatalog: offerCatalogJsonLd(catalog, unit.name) } : {}),
  };
}

/** `Person` para a página de cada barbeiro, ligado à barbearia onde trabalha. */
export function buildBarberJsonLd(unit: UnitRow, barber: BarberRow) {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": absoluteUrl(`/${unit.slug}/barbeiros/${barber.slug}#person`),
    name: barber.name,
    jobTitle: "Barbeiro",
    url: absoluteUrl(`/${unit.slug}/barbeiros/${barber.slug}`),
    ...(barber.photo_url ? { image: barber.photo_url } : {}),
    ...(barber.description ? { description: barber.description } : {}),
    worksFor: { "@id": absoluteUrl(`/${unit.slug}#salon`) },
  };
  const sameAs = [barber.socials?.instagram, barber.socials?.facebook, barber.socials?.tiktok].filter(
    (v): v is string => Boolean(v),
  );
  return sameAs.length > 0 ? { ...person, sameAs } : person;
}

export type FaqItem = { q: string; a: string };

/**
 * Perguntas frequentes da unidade, só com respostas que os dados sustentam
 * (preçário, horário, morada, link de marcação). Usado tanto no HTML visível
 * como no JSON-LD, para nunca divergirem.
 */
export function buildUnitFaq(
  unit: UnitRow,
  dict: (typeof dictionaries)["pt"],
  formatPrice: (n: number) => string,
  extra: {
    /** A unidade tem cartão fidelidade com recompensas: entram as perguntas dos pontos. */
    loyalty?: boolean;
    /** A outra casa, para "Têm outra unidade?". */
    otherUnit?: UnitRow | null;
  } = {},
): FaqItem[] {
  const f = dict.faq;
  const vars = { unit: unit.name };
  const items: FaqItem[] = [];
  const catalog = getUnitCatalog(unit.slug);

  if (unit.buk_url) {
    items.push({ q: interpolate(f.qBook, vars), a: interpolate(f.aBook, { cta: dict.site.hero.primary }) });
  }
  if (catalog) {
    const fade = basePrice(catalog, "degrade");
    const combo = itemsInFamily(catalog, "degrade").find(
      (i) => i.families.length === 2 && i.families.includes("barba"),
    );
    if (fade && combo) {
      items.push({
        q: interpolate(f.qFade, vars),
        a: interpolate(f.aFade, { price: formatPrice(fade), combo: formatPrice(combo.price) }),
      });
    }
    const beard = itemsInFamily(catalog, "barba").filter((i) => i.families.length === 1)[0];
    if (beard) {
      items.push({ q: interpolate(f.qBeard, vars), a: interpolate(f.aBeard, { price: formatPrice(beard.price) }) });
    }
  }
  const hours = summarizeHours(unit.hours, dict.contato.daysShort);
  if (hours) items.push({ q: interpolate(f.qHours, vars), a: interpolate(f.aHours, { hours }) });
  if (unit.address) {
    items.push({ q: interpolate(f.qWhere, vars), a: interpolate(f.aWhere, { address: unit.address }) });
  }
  // Como o cartão funciona de facto: os pontos entram quando o barbeiro lê o QR
  // no fim do serviço, e a troca é feita pelo cliente no cartão, que recebe um
  // código para mostrar ao balcão.
  const s = dict.site.faq;
  if (extra.loyalty) {
    items.splice(Math.min(1, items.length), 0, { q: s.qRedeem, a: s.aRedeem }, { q: s.qWhen, a: s.aWhen });
  }
  if (extra.otherUnit?.address) {
    items.push({
      q: s.qOther,
      a: interpolate(s.aOther, { name: extra.otherUnit.name, address: extra.otherUnit.address }),
    });
  }
  return items;
}

export function buildFaqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

/**
 * JSON-LD `Product` + `Offer` para as páginas de produto, que já mostram preço
 * e disponibilidade mas não os expunham em marcação nenhuma.
 *
 * Sem `aggregateRating`/`review`: só devem entrar quando houver avaliações
 * reais e visíveis na página.
 */
export function buildProductJsonLd(unit: UnitRow, product: ProductRow) {
  const url = absoluteUrl(`/${unit.slug}/produtos/${product.slug}`);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description:
      product.seo_description ??
      product.description ??
      `${product.name} — à venda na ${unit.name}, em Leiria.`,
    image: product.image_url ?? undefined,
    sku: product.slug,
    // `price_cents: 0` é renderizado como "Sob consulta" na página. Emitir uma
    // Offer nesse caso anunciaria €0,00 ao Google, por isso omite-se.
    ...(product.price_cents > 0
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "EUR",
            price: (product.price_cents / 100).toFixed(2),
            itemCondition: "https://schema.org/NewCondition",
            availability:
              product.out_of_stock || product.stock <= 0
                ? "https://schema.org/OutOfStock"
                : "https://schema.org/InStock",
            seller: { "@type": "Organization", name: unit.name },
          },
        }
      : {}),
  };
}

/**
 * JSON-LD da homepage.
 *
 * A homepage é o URL com mais autoridade do domínio e não tinha marcação
 * nenhuma. Emite a marca como `Organization` e aponta para as lojas pelos `@id`
 * que `buildLocalBusinessJsonLd` já emite em cada página de unidade — em vez de
 * redefinir as lojas aqui e arriscar que as duas definições divirjam.
 *
 * Sem `aggregateRating`, pelas razões documentadas acima.
 */
export function buildOrganizationJsonLd(units: UnitRow[]) {
  const sameAs = [
    ...new Set(
      units.flatMap((u) =>
        [u.socials?.instagram, u.socials?.facebook, u.socials?.tiktok].filter(
          Boolean,
        ),
      ),
    ),
  ];

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID(),
    name: "Barbearia Of Brothers",
    url: absoluteUrl("/"),
    logo: absoluteUrl("/logo.png"),
    ...(imageUrls(...units.map((u) => u.banner_url)).length
      ? { image: imageUrls(...units.map((u) => u.banner_url)) }
      : {}),
    description:
      "Barbearia em Leiria desde 2012. Corte, barba, degradê e acabamentos de precisão.",
    areaServed: { "@type": "City", name: "Leiria" },
    foundingDate: "2012",
    ...(sameAs.length ? { sameAs } : {}),
    subOrganization: units.map((u) => ({
      "@type": "BarberShop",
      "@id": absoluteUrl(`/${u.slug}#salon`),
      name: u.name,
      url: absoluteUrl(`/${u.slug}`),
    })),
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const SCHEMA_DAY = {
  mon: "https://schema.org/Monday",
  tue: "https://schema.org/Tuesday",
  wed: "https://schema.org/Wednesday",
  thu: "https://schema.org/Thursday",
  fri: "https://schema.org/Friday",
  sat: "https://schema.org/Saturday",
  sun: "https://schema.org/Sunday",
} as const;

/** Um `OpeningHoursSpecification` por bloco de horário igual. */
function hoursToSpecification(hours: UnitRow["hours"]) {
  if (!hours) return undefined;
  const groups = new Map<string, string[]>();
  for (const day of DAY_KEYS) {
    const slot = hours[day];
    if (!slot?.open || !slot?.close) continue;
    const key = `${slot.open}-${slot.close}`;
    groups.set(key, [...(groups.get(key) ?? []), SCHEMA_DAY[day]]);
  }
  if (!groups.size) return undefined;
  return [...groups].map(([key, days]) => {
    const [opens, closes] = key.split("-");
    return { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens, closes };
  });
}

/* ───────────────────────────── Páginas de serviço ───────────────────────── */

/** "Unidade 1 (Av. Nossa Senhora de Fátima)" — como as pessoas distinguem as casas. */
export function unitLabelPt(unit: UnitRow): string {
  const street = streetLabel(unit);
  return `Unidade ${unitNumber(unit)}${street ? ` (${street})` : ""}`;
}

function listItems(items: { name: string; price: number }[]): string {
  return items.map((i) => `${i.name} ${formatEuro(i.price)}`).join(", ");
}

/**
 * FAQ de uma página de serviço. As respostas de preço são montadas a partir do
 * catálogo de cada unidade: se o Buk mudar, muda `servicos.ts` e as respostas
 * acompanham. Serve o HTML visível e o JSON-LD.
 */
export function buildServiceFaq(page: ServicePage, units: UnitRow[]): FaqItem[] {
  const perUnit = units
    .map((u) => ({ u, catalog: getUnitCatalog(u.slug) }))
    .filter((x): x is { u: UnitRow; catalog: UnitCatalog } => Boolean(x.catalog));

  const items: FaqItem[] = [];
  const prices = perUnit
    .map(({ u, catalog }) => ({ u, list: soloItems(catalog, page.family) }))
    .filter((x) => x.list.length > 0);
  if (prices.length) {
    items.push({
      q: page.priceQ,
      a: prices.map(({ u, list }) => `${unitLabelPt(u)}: ${listItems(list)}.`).join(" ") +
        " Os preços são os mesmos que aparecem no Buk ao marcar.",
    });
  }
  const combos = perUnit
    .map(({ u, catalog }) => ({ u, list: comboItems(catalog, page.family) }))
    .filter((x) => x.list.length > 0);
  if (combos.length) {
    items.push({
      q: page.combosQ,
      a: "Sim, com preço próprio. " +
        combos.map(({ u, list }) => `${unitLabelPt(u)}: ${listItems(list)}.`).join(" "),
    });
  }
  return [...items, ...page.faq];
}

/**
 * `Service` com uma `Offer` por linha do preçário de cada unidade, cada uma
 * oferecida pela `BarberShop` respetiva (o mesmo `@id` das páginas de unidade).
 */
export function buildServiceJsonLd(page: ServicePage, units: UnitRow[]) {
  const url = absoluteUrl(`/servicos/${page.slug}`);
  const offers = units.flatMap((u) => {
    const catalog = getUnitCatalog(u.slug);
    if (!catalog) return [];
    return [...soloItems(catalog, page.family), ...comboItems(catalog, page.family)].map((i) => ({
      "@type": "Offer",
      name: i.name,
      price: i.price,
      priceCurrency: "EUR",
      offeredBy: { "@id": absoluteUrl(`/${u.slug}#salon`) },
      ...(u.buk_url ? { url: u.buk_url } : {}),
    }));
  });
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: page.name,
    serviceType: page.name,
    description: page.lead,
    url,
    areaServed: { "@type": "City", name: "Leiria" },
    provider: units.map((u) => ({ "@id": absoluteUrl(`/${u.slug}#salon`) })),
    offers,
  };
}

/** Lista das páginas de serviço, para a página /servicos. */
export function buildServicesItemListJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: SERVICE_PAGES.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: absoluteUrl(`/servicos/${p.slug}`),
    })),
  };
}

/** Preço "desde" formatado para títulos e descrições. */
export function serviceFromPriceLabel(page: ServicePage): string {
  const p = fromPrice(page.family);
  return p === null ? "" : formatEuro(p);
}
