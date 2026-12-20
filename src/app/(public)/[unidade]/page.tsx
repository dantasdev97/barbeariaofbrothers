import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  getAllUnits,
  getBarbersByUnit,
  getProductsByUnit,
  getUnitBySlug,
} from "@/lib/data";
import { getCardState } from "@/lib/loyalty/session";
import { getUnitProgram } from "@/lib/loyalty/unit-program";
import { getUnitCatalog } from "@/lib/catalog/servicos";
import { TrackPageView } from "@/components/public/track-page-view";
import { getServerI18n } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildUnitFaq,
  buildUnitHomeTitle,
  buildWebPageJsonLd,
  imageUrls,
} from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";
import {
  FaqSection,
  UnitPriceList,
  UnitWhere,
  euroFormatter,
} from "@/components/public/sections/unit-sections";
import {
  GallerySection,
  LoyaltySection,
  ShopSection,
  TeamSection,
  UnitHero,
} from "@/components/public/sections/unit-page-sections";
import { MarqueeBand } from "@/components/public/sections/marquee-band";
import { UnitReviews } from "@/components/public/sections/home-reviews";
import { UnitRankingSection } from "@/components/public/sections/unit-ranking";

/**
 * Página de uma unidade — tudo o que é preciso para decidir e marcar, numa
 * página só: topo, preçário, equipa, cartão fidelidade, loja, trabalhos,
 * morada e perguntas.
 *
 * Cada secção lê só dados desta unidade (base de dados e preçário do Buk).
 * Uma secção sem dados não aparece.
 */
export default async function UnitHome({
  params,
}: {
  params: Promise<{ unidade: string }>;
}) {
  const { unidade } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) notFound();

  const [barbers, products, program, units, cardState, { dict: t, locale }] = await Promise.all([
    getBarbersByUnit(unit.id),
    getProductsByUnit(unit.id),
    unit.loyalty_active ? getUnitProgram(unit.id) : getUnitProgram(null),
    getAllUnits(),
    getCardState(),
    getServerI18n(),
  ]);

  const otherUnit = units.find((u) => u.id !== unit.id) ?? null;
  const hasLoyalty = unit.loyalty_active && program.services.length > 0;
  const faqExtra = { loyalty: hasLoyalty && program.rewards.length > 0, otherUnit };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Início", path: "/" },
    { name: unit.name, path: `/${unit.slug}` },
  ]);
  // Perguntas visíveis no idioma do visitante; o JSON-LD segue sempre a
  // versão pt, que é a que o Google indexa.
  const faq = buildUnitFaq(unit, t, euroFormatter(locale), faqExtra);
  const faqJsonLd = buildFaqJsonLd(
    buildUnitFaq(unit, dictionaries.pt, euroFormatter("pt"), faqExtra),
  );

  // Miniatura no Google: a foto real da casa (a mesma do topo da página).
  const webPageJsonLd = buildWebPageJsonLd({
    path: `/${unit.slug}`,
    name: unit.seo?.title ?? buildUnitHomeTitle(unit),
    image: imageUrls(unit.banner_url, ...(unit.gallery ?? []))[0] ?? null,
    mainEntityId: absoluteUrl(`/${unit.slug}#salon`),
  });

  // A faixa anuncia só o que esta casa faz: os serviços simples do preçário dela.
  const catalog = getUnitCatalog(unit.slug);
  const marquee = catalog
    ? catalog.groups
        .filter((g) => g.id !== "combos")
        .flatMap((g) => g.items.map((item) => item.name))
        .slice(0, 12)
    : undefined;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([webPageJsonLd, breadcrumbJsonLd, faqJsonLd]) }}
      />
      <TrackPageView unitId={unit.id} />

      <UnitHero unit={unit} t={t} locale={locale} barberCount={barbers.length} hasPoints={hasLoyalty} />
      <MarqueeBand items={marquee} />
      <UnitPriceList
        unit={unit}
        t={t}
        locale={locale}
        services={hasLoyalty ? program.services : []}
        servicesHref="/servicos"
        serviceLinks
      />
      <TeamSection unit={unit} barbers={barbers} t={t} />
      <LoyaltySection unit={unit} t={t} program={program} hasCard={cardState.hasCard} />
      {/* O ranking do mês, logo a seguir aos pontos. Em `Suspense`: vem da cache
          do quadro, mas numa cache fria nunca atrasa o resto da página. */}
      <Suspense fallback={null}>
        <UnitRankingSection unit={unit} t={t} locale={locale} hasCard={cardState.hasCard} />
      </Suspense>
      <ShopSection unit={unit} products={products} rewards={program.rewards} t={t} />
      <GallerySection unit={unit} t={t} />
      <UnitWhere unit={unit} t={t} />
      {/* Avaliações do Google só desta casa. Sem chave não aparece; em
          `Suspense` para a página não esperar pela Google. */}
      <Suspense fallback={null}>
        <UnitReviews unit={unit} t={t} locale={locale} />
      </Suspense>
      <FaqSection items={faq} t={t} />
    </>
  );
}
