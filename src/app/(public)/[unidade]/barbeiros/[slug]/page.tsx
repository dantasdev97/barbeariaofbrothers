import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from "@/components/public/social-icons";
import { getBarberBySlug, getBarbersByUnit, getUnitBySlug } from "@/lib/data";
import {
  buildBarberJsonLd,
  buildBreadcrumbJsonLd,
  buildUnitMetadata,
  buildUnitPageTitle,
  buildWebPageJsonLd,
  notFoundMetadata,
} from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";
import { BookingButton } from "@/components/public/booking-button";
import { TrackPageView } from "@/components/public/track-page-view";
import { getServerI18n } from "@/lib/i18n/server";
import { interpolate } from "@/lib/i18n/dictionaries";
import { unitShortName } from "@/lib/unit-media";

type Params = { unidade: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { unidade, slug } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) return notFoundMetadata("Unidade não encontrada");
  const b = await getBarberBySlug(unit.id, slug);
  if (!b) return notFoundMetadata("Barbeiro não encontrado");
  return buildUnitMetadata(unit, {
    title: buildUnitPageTitle(b.name, unit),
    description:
      b.description ?? b.speciality ?? `Agende com ${b.name} na ${unit.name}, em Leiria.`,
    path: `/${unit.slug}/barbeiros/${b.slug}`,
    ogImage: b.photo_url ?? undefined,
  });
}

export default async function BarberDetail({
  params,
}: {
  params: Promise<Params>;
}) {
  const { unidade, slug } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) notFound();
  const b = await getBarberBySlug(unit.id, slug);
  if (!b) notFound();
  const [{ dict: t }, team] = await Promise.all([getServerI18n(), getBarbersByUnit(unit.id)]);
  const others = team.filter((x) => x.id !== b.id);

  // A lista de barbeiros deixou de ter página própria (é a secção "Equipa" da
  // unidade), por isso o caminho passa direto da unidade para o barbeiro.
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Início", path: "/" },
    { name: unit.name, path: `/${unit.slug}` },
    { name: b.name, path: `/${unit.slug}/barbeiros/${b.slug}` },
  ]);

  const firstName = b.name.split(" ")[0];
  const place = unitShortName(unit, "");
  const socials = [
    { href: b.socials?.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: b.socials?.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: b.socials?.tiktok, label: "TikTok", Icon: TikTokIcon },
  ].filter((x): x is { href: string; label: string; Icon: typeof InstagramIcon } => !!x.href);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([
            buildWebPageJsonLd({
              path: `/${unit.slug}/barbeiros/${b.slug}`,
              name: buildUnitPageTitle(b.name, unit),
              image: b.photo_url,
              mainEntityId: absoluteUrl(`/${unit.slug}/barbeiros/${b.slug}#person`),
            }),
            breadcrumbJsonLd,
            buildBarberJsonLd(unit, b),
          ]) }}
      />
      <TrackPageView unitId={unit.id} type="barber_view" refId={b.id} />

      <div className="wrap pb-20 pt-6 sm:pt-10">
        <Link
          href={`/${unit.slug}#equipa`}
          className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.barberDetail.back}
        </Link>

        <article className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          {/* 4:3 no telemóvel: em 4:5 a foto enchia o ecrã e o nome e o botão
           * de marcar ficavam abaixo da dobra. */}
          <div className="media-reveal relative aspect-[4/3] overflow-hidden rounded-[22px] bg-ink sm:aspect-[4/5] sm:rounded-[28px]">
            {b.photo_url ? (
              <Image
                src={b.photo_url}
                alt={b.name}
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="media-settle object-cover"
                priority
              />
            ) : (
              // Sem foto: as iniciais sobre o escuro da marca, em vez de um
              // retrato genérico que não é de ninguém.
              <div className="flex h-full items-center justify-center">
                <span aria-hidden className="text-[88px] font-bold sm:text-[112px] tracking-[-0.06em] text-white/85">
                  {b.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div>
            <p className="rise eyebrow" style={{ "--i": 0 } as React.CSSProperties}>
              {b.speciality ?? t.site.team.role}
              {place ? ` · ${place}` : ""}
            </p>
            <h1 className="rise display-1 mt-3" style={{ "--i": 1 } as React.CSSProperties}>
              {b.name}
            </h1>

            {b.description && (
              <p className="rise lead mt-5 max-w-xl" style={{ "--i": 2 } as React.CSSProperties}>
                {b.description}
              </p>
            )}

            {socials.length > 0 && (
              <div className="rise mt-6 flex gap-2.5" style={{ "--i": 3 } as React.CSSProperties}>
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} de ${firstName}`}
                    className="icon-btn"
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </a>
                ))}
              </div>
            )}

            <div className="rise surface mt-8 p-6 sm:p-7" style={{ "--i": 4 } as React.CSSProperties}>
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {interpolate(t.barberDetail.bookIntro, { name: firstName })}
              </p>
              <BookingButton
                unit={unit}
                barber={b}
                source="barber-page"
                className="mt-5 w-full"
              />
            </div>
          </div>
        </article>

        {/* Quem não encontrou vaga com este barbeiro passa ao seguinte sem
         * voltar à página da unidade. */}
        {others.length > 0 && (
          <section className="mt-14 sm:mt-20 lg:max-w-xl">
            <h2 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t.barberDetail.others}
            </h2>
            <ul className="overflow-hidden rounded-2xl border border-border bg-card">
              {others.map((o) => (
                <li key={o.id} className="border-b border-border last:border-b-0">
                  <Link
                    href={`/${unit.slug}/barbeiros/${o.slug}`}
                    className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-bg-surface hover-fine:hover:bg-bg-surface"
                  >
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-[14px] font-bold text-white/85">
                      {o.photo_url ? (
                        <Image src={o.photo_url} alt="" fill sizes="44px" className="object-cover" />
                      ) : (
                        o.name
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">{o.name}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {o.speciality ?? t.site.team.role}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
