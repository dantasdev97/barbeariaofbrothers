import { ArrowUpRight, PenLine, Quote, Star } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { getGoogleReviews, type GoogleReview, type UnitGoogleReviews } from "@/lib/google-reviews";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { unitNumber } from "@/lib/unit-info";
import { Reveal } from "@/components/public/reveal";

/**
 * «O que dizem os clientes»: avaliações reais do Google, cada casa na sua fila.
 *
 * Na home há uma fila por unidade: a primeira corre para a direita, a segunda
 * para a esquerda. Na página de uma unidade aparece só a fila dela. Cada fila
 * tem a nota real da casa e o botão para deixar uma avaliação no Google.
 *
 * Sem chave da Google, ou sem avaliações para mostrar, não desenha nada. Vive
 * dentro de um `<Suspense>`: se a Google demorar, o resto da página não espera.
 *
 * Nada disto vai para o JSON-LD: a Google não aceita estrelas de avaliações
 * que o próprio negócio mostra sobre si (ver `src/lib/seo.ts`).
 */
export async function HomeReviews({ units, t, locale }: { units: UnitRow[]; t: Dictionary; locale: Locale }) {
  const data = await getGoogleReviews(units);
  if (!data) return null;
  const unitById = new Map(units.map((u) => [u.id, u]));

  return (
    <ReviewsSection t={t}>
      {data.map((item, n) => {
        const unit = unitById.get(item.unitId);
        if (!unit) return null;
        return (
          <ReviewRow
            key={item.unitId}
            data={item}
            unit={unit}
            t={t}
            locale={locale}
            showUnit
            // Fila de cima para a direita, a de baixo para a esquerda.
            direction={data.length > 1 && n % 2 === 0 ? "right" : "left"}
          />
        );
      })}
    </ReviewsSection>
  );
}

/** Só as avaliações desta casa, para a página da unidade. */
export async function UnitReviews({ unit, t, locale }: { unit: UnitRow; t: Dictionary; locale: Locale }) {
  const data = (await getGoogleReviews([unit]))?.[0];
  if (!data) return null;

  return (
    <ReviewsSection t={t}>
      <ReviewRow data={data} unit={unit} t={t} locale={locale} direction="left" />
    </ReviewsSection>
  );
}

function ReviewsSection({ t, children }: { t: Dictionary; children: React.ReactNode }) {
  const r = t.site.reviews;
  return (
    <section id="avaliacoes" aria-labelledby="avaliacoes-titulo" className="scroll-mt-36 overflow-hidden bg-bg-surface py-16 lg:scroll-mt-24 lg:py-28">
      <Reveal className="wrap">
        <p className="eyebrow">{r.eyebrow}</p>
        <h2 id="avaliacoes-titulo" className="display-2 mt-3">
          {r.title}
        </h2>
      </Reveal>
      <div className="mt-10 space-y-12 lg:space-y-14">{children}</div>
      <p className="wrap mt-8 text-[13.5px] text-muted-foreground">{r.source}</p>
    </section>
  );
}

/** Cartões que entram na metade do loop: o bastante para cobrir um ecrã largo. */
const MIN_CARDS_PER_LOOP = 8;
/** Segundos que cada cartão leva a passar: devagar o suficiente para se ler. */
const SECONDS_PER_CARD = 8;

function ReviewRow({
  data,
  unit,
  t,
  locale,
  direction,
  showUnit = false,
}: {
  data: UnitGoogleReviews;
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  direction: "left" | "right";
  showUnit?: boolean;
}) {
  const r = t.site.reviews;
  const label = `${t.header.unitLabel} ${unitNumber(unit)}`;
  const rating = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(data.rating);
  const count = new Intl.NumberFormat(locale).format(data.count);

  // Com poucas avaliações, repetem-se até encher o ecrã. A segunda metade é
  // uma cópia exata, para o loop não ter costura.
  const reps = Math.ceil(MIN_CARDS_PER_LOOP / data.reviews.length);
  const perLoop = reps * data.reviews.length;
  const animation = `${direction === "right" ? "marquee-reverse" : "marquee"} ${perLoop * SECONDS_PER_CARD}s linear infinite`;

  return (
    <Reveal>
      <div className="wrap flex flex-wrap items-center justify-between gap-3">
        <a
          href={data.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={interpolate(r.unitLink, { unit: unit.name })}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-medium transition-transform duration-150 ease-out-strong active:scale-[0.97]"
        >
          {showUnit && <span className="font-semibold">{label}</span>}
          <span className="flex items-center gap-1 font-semibold tabular-nums">
            <Star aria-hidden="true" className="h-4 w-4 fill-brand text-brand" />
            {rating}
          </span>
          <span className="tabular-nums text-muted-foreground">{interpolate(r.count, { n: count })}</span>
          <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        </a>
        <a
          href={data.writeReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={interpolate(r.writeLabel, { unit: unit.name })}
          className="btn btn-sm btn-ink gap-2 transition-transform duration-150 ease-out-strong active:scale-[0.97]"
        >
          <PenLine aria-hidden="true" className="h-4 w-4" />
          {r.write}
        </a>
      </div>

      {/* O espaço vertical extra deixa a sombra do cartão levantado à vista. */}
      <div className="review-marquee -mb-5 mt-0">
        <div className="marquee-track flex w-max py-5" style={{ animation }}>
          <ul className="flex shrink-0">
            {data.reviews.map((review) => (
              <li key={review.id} className="flex pl-4">
                <ReviewCard review={review} t={t} locale={locale} />
              </li>
            ))}
          </ul>
          {/* Repetições do loop: escondidas dos leitores de ecrã e fora do Tab,
              mas clicáveis — são a maioria dos cartões que se veem. (`inert`
              tiraria também o rato.) */}
          {Array.from({ length: reps * 2 - 1 }, (_, copy) => (
            <div key={copy} aria-hidden="true" className="marquee-copy flex shrink-0">
              {data.reviews.map((review) => (
                <div key={review.id} className="flex pl-4">
                  <ReviewCard review={review} t={t} locale={locale} copy />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

function ReviewCard({
  review,
  t,
  locale,
  copy = false,
}: {
  review: GoogleReview;
  t: Dictionary;
  locale: Locale;
  /** Cópia do loop: as ligações saem do Tab. */
  copy?: boolean;
}) {
  const when = relativeTime(review.publishTime, locale);
  const tab = copy ? -1 : undefined;
  return (
    <article className="surface review-card flex w-[290px] flex-col p-6 sm:w-[340px]">
      <div className="flex items-start justify-between gap-4">
        <p role="img" aria-label={interpolate(t.site.reviews.stars, { n: review.rating })} className="flex gap-0.5">
          {Array.from({ length: 5 }, (_, n) => (
            <Star
              key={n}
              aria-hidden="true"
              className={`h-[18px] w-[18px] ${n < review.rating ? "fill-brand text-brand" : "fill-border text-border"}`}
            />
          ))}
        </p>
        <Quote aria-hidden="true" className="-mt-1 h-8 w-8 shrink-0 fill-bg-surface text-transparent" />
      </div>

      <blockquote className="mt-4 flex-1">
        <p className="line-clamp-5 whitespace-pre-line text-[16px] leading-[1.6]">{review.text}</p>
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
              <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" tabIndex={tab} className="hover-fine:hover:underline">
                {review.author}
              </a>
            ) : (
              review.author
            )}
          </p>
          {when && (
            <p className="text-[13.5px] text-muted-foreground">
              {review.url ? (
                <a href={review.url} target="_blank" rel="noopener noreferrer" tabIndex={tab} className="hover-fine:hover:underline">
                  <time dateTime={review.publishTime}>{when}</time>
                </a>
              ) : (
                <time dateTime={review.publishTime}>{when}</time>
              )}
            </p>
          )}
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
