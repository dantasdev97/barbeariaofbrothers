import { ArrowUpRight, Star } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { getGoogleReviews, type GoogleReview } from "@/lib/google-reviews";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { unitNumber } from "@/lib/unit-info";
import { Reveal } from "@/components/public/reveal";

/**
 * «O que dizem os clientes»: avaliações reais do Google das duas casas.
 *
 * Sem chave da Google, ou sem avaliações para mostrar, não desenha nada.
 * Vive dentro de um `<Suspense>` na home: se a Google demorar, o resto da
 * página não espera por ela.
 *
 * Nada disto vai para o JSON-LD: a Google não aceita estrelas de avaliações
 * que o próprio negócio mostra sobre si (ver `src/lib/seo.ts`).
 */
export async function HomeReviews({ units, t, locale }: { units: UnitRow[]; t: Dictionary; locale: Locale }) {
  const data = await getGoogleReviews(units);
  if (!data) return null;

  const r = t.site.reviews;
  const unitById = new Map(units.map((u) => [u.id, u]));
  const ratingFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const countFormat = new Intl.NumberFormat(locale);
  const many = data.reviews.length > 1;
  const unitLabel = (unitId: string) => {
    const unit = unitById.get(unitId);
    return unit ? `${t.header.unitLabel} ${unitNumber(unit)}` : "";
  };

  return (
    <section aria-labelledby="avaliacoes-titulo" className="bg-bg-surface py-20 lg:py-28">
      <Reveal className="wrap flex flex-col gap-6">
        <div>
          <p className="eyebrow">{r.eyebrow}</p>
          <h2 id="avaliacoes-titulo" className="display-2 mt-3">
            {r.title}
          </h2>
        </div>

        {/* Nota e total reais de cada casa, com ligação para a lista completa. */}
        <ul className="flex flex-wrap gap-2">
          {data.units.map((u) => {
            const unit = unitById.get(u.unitId);
            return (
              <li key={u.unitId}>
                <a
                  href={u.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={interpolate(r.unitLink, { unit: unit?.name ?? "" })}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-medium transition-transform duration-150 ease-out-strong active:scale-[0.97]"
                >
                  <span className="text-muted-foreground">{unitLabel(u.unitId)}</span>
                  <span className="flex items-center gap-1 font-semibold tabular-nums">
                    <Star aria-hidden="true" className="h-4 w-4 fill-brand text-brand" />
                    {ratingFormat.format(u.rating)}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {interpolate(r.count, { n: countFormat.format(u.count) })}
                  </span>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                </a>
              </li>
            );
          })}
        </ul>
      </Reveal>

      <ul
        className={`snap-row mt-8 scroll-px-6 gap-4 px-6 pb-2 sm:scroll-px-8 sm:px-8 lg:mx-auto lg:grid lg:max-w-[1180px] lg:grid-cols-3 lg:gap-6 lg:overflow-visible`}
      >
        {data.reviews.map((review, idx) => (
          <li key={review.id} className={many ? "w-[85%] max-w-[360px] lg:w-auto lg:max-w-none" : "w-full max-w-[420px]"}>
            <Reveal index={idx} className="h-full">
              <ReviewCard review={review} unit={unitLabel(review.unitId)} t={t} locale={locale} />
            </Reveal>
          </li>
        ))}
      </ul>

      <p className="wrap mt-6 text-[13.5px] text-muted-foreground">{r.source}</p>
    </section>
  );
}

function ReviewCard({ review, unit, t, locale }: { review: GoogleReview; unit: string; t: Dictionary; locale: Locale }) {
  const when = relativeTime(review.publishTime, locale);
  return (
    <article className="surface flex h-full flex-col p-6">
      <p role="img" aria-label={interpolate(t.site.reviews.stars, { n: review.rating })} className="flex gap-0.5">
        {Array.from({ length: 5 }, (_, n) => (
          <Star
            key={n}
            aria-hidden="true"
            className={`h-[18px] w-[18px] ${n < review.rating ? "fill-brand text-brand" : "fill-border text-border"}`}
          />
        ))}
      </p>

      <blockquote className="mt-4 flex-1">
        <p className="line-clamp-6 whitespace-pre-line text-[16.5px] leading-[1.6]">{review.text}</p>
      </blockquote>

      <footer className="mt-6 flex items-center gap-3">
        {review.authorPhoto ? (
          // Foto servida pela Google ao lado do nome, como pede a atribuição.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={review.authorPhoto}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-10 w-10 shrink-0 rounded-full bg-bg-surface object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-surface text-[15px] font-semibold"
          >
            {review.author.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[15.5px] font-semibold">
            {review.authorUrl ? (
              <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="hover-fine:hover:underline">
                {review.author}
              </a>
            ) : (
              review.author
            )}
          </p>
          <p className="text-[13.5px] text-muted-foreground">
            {unit}
            {when && (
              <>
                {" · "}
                {review.url ? (
                  <a href={review.url} target="_blank" rel="noopener noreferrer" className="hover-fine:hover:underline">
                    <time dateTime={review.publishTime}>{when}</time>
                  </a>
                ) : (
                  <time dateTime={review.publishTime}>{when}</time>
                )}
              </>
            )}
          </p>
        </div>
      </footer>
    </article>
  );
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
];

/** "há 2 semanas", na língua do visitante, calculado a cada visita. */
function relativeTime(iso: string, locale: Locale): string | null {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  const seconds = Math.max(0, (Date.now() - time) / 1000);
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of STEPS) {
    if (seconds >= size) return fmt.format(-Math.floor(seconds / size), unit);
  }
  return fmt.format(0, "hour");
}
