import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { getAllUnits, getProductBySlug, getProductsByUnit, getUnitBySlug } from "@/lib/data";
import { primaryProduct, productPath } from "@/lib/product-canonical";
import {
  buildBreadcrumbJsonLd,
  buildUnitMetadata,
  buildProductJsonLd,
  buildUnitPageTitle,
  buildWebPageJsonLd,
  notFoundMetadata,
} from "@/lib/seo";
import { TrackPageView } from "@/components/public/track-page-view";
import { ProductActions } from "@/components/public/product-actions";
import { formatPrice, formatPriceOrAsk, absoluteUrl } from "@/lib/utils";
import { WhatsAppIcon, FacebookIcon, PinterestIcon } from "@/components/public/social-icons";
import { getServerI18n } from "@/lib/i18n/server";

type Params = { unidade: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { unidade, slug } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) return notFoundMetadata("Unidade não encontrada");
  const p = await getProductBySlug(unit.id, slug);
  if (!p) return notFoundMetadata("Produto não encontrado");

  // O mesmo produto na outra casa: o canonical aponta para a versão principal.
  const units = await getAllUnits();
  const all = (
    await Promise.all(
      units.map(async (u) =>
        (await getProductsByUnit(u.id)).map((x) => ({ unitSlug: u.slug, slug: x.slug, image_url: x.image_url })),
      ),
    )
  ).flat();
  const self = { unitSlug: unit.slug, slug: p.slug, image_url: p.image_url };
  const primary = primaryProduct(self, all);

  return buildUnitMetadata(unit, {
    title: p.seo_title ?? buildUnitPageTitle(p.name, unit),
    description:
      p.seo_description ??
      p.description ??
      `${p.name} — à venda na Barbearia Of Brothers em Leiria.`,
    path: productPath(primary),
    ogImage: p.image_url ?? undefined,
  });
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<Params>;
}) {
  const { unidade, slug } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) notFound();
  const p = await getProductBySlug(unit.id, slug);
  if (!p) notFound();
  const { dict: t } = await getServerI18n();

  const productUrl = absoluteUrl(`/${unit.slug}/produtos/${p.slug}`);
  const shareText = encodeURIComponent(`${p.name} — Barbearia Of Brothers\n${productUrl}`);
  const whatsappUrl = `https://wa.me/?text=${shareText}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`;
  const pinterestUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(productUrl)}${p.image_url ? `&media=${encodeURIComponent(p.image_url)}` : ""}&description=${encodeURIComponent(p.name)}`;

  const allProducts = await getProductsByUnit(unit.id);
  const related = allProducts
    .filter((x) => x.id !== p.id && x.category_id === p.category_id)
    .slice(0, 4);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Início", path: "/" },
    { name: unit.name, path: `/${unit.slug}` },
    { name: p.name, path: `/${unit.slug}/produtos/${p.slug}` },
  ]);
  // Um único <script> pode conter um array de nós JSON-LD.
  const productJsonLd = buildProductJsonLd(unit, p);
  const jsonLd = [
    buildWebPageJsonLd({
      path: `/${unit.slug}/produtos/${p.slug}`,
      name: p.seo_title ?? p.name,
      image: p.image_url,
      mainEntityId: productJsonLd["@id"],
    }),
    breadcrumbJsonLd,
    productJsonLd,
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TrackPageView unitId={unit.id} type="product_view" refId={p.id} />

      <div className="wrap pb-20 pt-6 sm:pt-10">
        <Link
          href={`/${unit.slug}#produtos`}
          className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.productDetail.back}
        </Link>

        <article className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
          {/* Image */}
          <div className="media-reveal relative aspect-square overflow-hidden rounded-[28px] bg-white">
            {p.image_url ? (
              <Image
                src={p.image_url}
                alt={p.name}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="media-settle object-cover"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <ShoppingBag className="h-24 w-24 text-muted-foreground/20" />
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <p className="eyebrow mb-3">
              {t.site.shop.eyebrow}
            </p>
            <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.025em] sm:text-[40px]">
              {p.name}
            </h1>
            <div className="mt-4 flex items-baseline gap-3">
              {p.compare_at_price_cents != null && p.compare_at_price_cents > p.price_cents && (
                <s className="text-xl text-muted-foreground">{formatPrice(p.compare_at_price_cents)}</s>
              )}
              <p className="text-[28px] font-bold tracking-[-0.03em] text-foreground">
                {formatPriceOrAsk(p.price_cents)}
              </p>
              {(p.out_of_stock || p.stock === 0) && (
                <span className="chip">
                  {t.shop.soldOut}
                </span>
              )}
            </div>

            <ProductActions
              unit={unit}
              outOfStock={p.out_of_stock || p.stock === 0}
              product={{
                id: p.id,
                name: p.name,
                slug: p.slug,
                price_cents: p.price_cents,
                image_url: p.image_url,
              }}
              className="mt-6"
            />

            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
              {t.productDetail.whatsappNote}
            </p>

            {/* A descrição vem depois dos botões: no telemóvel o texto longo
             * empurrava o "Adicionar" para baixo da dobra. */}
            {p.description && (
              <p className="mt-6 text-[16px] leading-relaxed text-muted-foreground">
                {p.description}
              </p>
            )}

            {/* Share */}
            <div className="mt-6 flex items-center gap-3">
              <span className="text-sm text-muted-foreground">{t.productDetail.share}</span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.productDetail.shareWhatsapp}
                className="icon-btn"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.productDetail.shareFacebook}
                className="icon-btn"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href={pinterestUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.productDetail.sharePinterest}
                className="icon-btn"
              >
                <PinterestIcon className="h-4 w-4" />
              </a>
            </div>

          </div>
        </article>

        {/* Related products */}
        {related.length > 0 && (
          <section className="mt-16 sm:mt-24">
            <div className="mb-6">
              <h2 className="display-3">
                {t.productDetail.otherProducts}
              </h2>
            </div>
            <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 sm:-mx-8 sm:px-8">
              {related.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/${unit.slug}/produtos/${rp.slug}`}
                  className="group flex w-[200px] shrink-0 snap-start flex-col transition-[scale] duration-200 ease-out-strong active:scale-[0.97] sm:w-[240px]"
                >
                  <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-white">
                    {rp.image_url ? (
                      <Image
                        src={rp.image_url}
                        alt={rp.name}
                        fill
                        sizes="25vw"
                        className="object-cover hover-fine:group-hover:scale-105 transition-[scale] duration-300 ease-out-strong"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col pt-3">
                    <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em]">
                      {rp.name}
                    </h3>
                    <span className="mt-auto pt-2 text-[15px] font-medium text-muted-foreground">
                      {formatPriceOrAsk(rp.price_cents)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
