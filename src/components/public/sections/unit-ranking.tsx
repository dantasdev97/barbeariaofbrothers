import Link from "next/link";
import { ArrowRight, Crown, EyeOff } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import type { Locale } from "@/lib/i18n/config";
import { interpolate, type Dictionary } from "@/lib/i18n/dictionaries";
import { getPublicRanking, type PublicRanking } from "@/lib/club/ranking";
import { Podium, RankRow } from "@/components/club/rank";
import { Reveal } from "@/components/public/reveal";

/** Quantos lugares cabem na página da unidade; o resto está no ranking completo. */
const PREVIEW = 5;

function monthLabel(key: string, locale: Locale) {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

/**
 * O ranking do mês na página da barbearia, para quem chega ver logo quem
 * está à frente.
 *
 * É a vista pública, igual para toda a gente (sem "o teu lugar"): vem da cache
 * do quadro, por isso não pesa na página, e entra em `Suspense` para nunca a
 * atrasar. A posição de cada um está no ranking completo e no cartão.
 *
 * Mostra só o que a página do ranking já mostra: nome abreviado, avatar e
 * nível de quem autorizou. Sem migração, ou sem fidelidade na casa, não
 * aparece.
 */
export async function UnitRankingSection({
  unit,
  t,
  locale,
  hasCard,
}: {
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  hasCard: boolean;
}) {
  if (!unit.loyalty_active) return null;
  const ranking = await getPublicRanking(unit.id, null).catch(() => null);
  if (!ranking?.available) return null;
  return <UnitRankingView unit={unit} t={t} locale={locale} hasCard={hasCard} ranking={ranking} />;
}

/** A secção já com os dados (separada para se poder ver com dados de exemplo). */
export function UnitRankingView({
  unit,
  t,
  locale,
  hasCard,
  ranking,
}: {
  unit: UnitRow;
  t: Dictionary;
  locale: Locale;
  hasCard: boolean;
  ranking: PublicRanking;
}) {
  const r = t.site.ranking;
  const month = monthLabel(ranking.month, locale);
  const top = ranking.entries.slice(0, PREVIEW);
  const top3 = top.slice(0, 3);
  const rest = top.slice(3);
  const fullHref = `/${unit.slug}/club`;
  const joinHref = `/entrar?unidade=${unit.slug}&next=${encodeURIComponent(`/minha-conta?unidade=${unit.slug}`)}`;

  return (
    <section id="ranking" className="scroll-mt-36 py-16 lg:scroll-mt-24 lg:py-28">
      <div className="wrap lg:grid lg:grid-cols-[1fr_minmax(0,460px)] lg:items-center lg:gap-16">
        <Reveal>
          <p className="eyebrow">{r.eyebrow}</p>
          <h2 className="display-2 mt-3 first-letter:uppercase">
            {interpolate(r.title, { month })}
          </h2>
          <p className="lead mt-4 max-w-xl">{r.text}</p>

          {ranking.lastCrown && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand/10 px-3.5 py-2 text-[14.5px]">
              <Crown aria-hidden className="h-4 w-4 shrink-0 text-brand-ink" />
              <span className="first-letter:uppercase">
                {interpolate(r.lastCrown, { month: monthLabel(ranking.lastCrown.month, locale) })}
              </span>
              <span aria-hidden className="text-muted-foreground">·</span>
              <span className="font-semibold">{ranking.lastCrown.names.join(", ")}</span>
            </p>
          )}

          {/* No telemóvel os botões ficam por baixo do pódio; aqui, ao lado. */}
          <Actions className="mt-8 hidden lg:flex" r={r} fullHref={fullHref} joinHref={hasCard ? null : joinHref} />
        </Reveal>

        <Reveal index={1} className="mt-8 lg:mt-0">
          {top.length === 0 ? (
            <div className="flex flex-col items-center rounded-[28px] border border-border bg-bg-surface px-6 py-12 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink text-brand">
                <Crown aria-hidden className="h-7 w-7" />
              </span>
              <p className="mt-5 text-[19px] font-bold tracking-[-0.02em]">{r.emptyTitle}</p>
              <p className="mt-1.5 max-w-[28ch] text-[15px] leading-relaxed text-muted-foreground">
                {r.emptyText}
              </p>
            </div>
          ) : (
            <>
              <div
                role="group"
                aria-label={interpolate(r.podium, { month })}
                className="overflow-hidden rounded-[28px] border border-border bg-bg-surface px-4 pt-8"
              >
                <Podium top3={top3} />
              </div>
              {rest.length > 0 && (
                <ol start={4} className="mt-3 overflow-hidden rounded-2xl border border-border bg-background">
                  {rest.map((e) => (
                    <RankRow key={e.position} entry={e} />
                  ))}
                </ol>
              )}
            </>
          )}

          <p className="mt-4 flex items-start gap-2 text-[13.5px] leading-relaxed text-muted-foreground">
            <EyeOff aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {r.privacy}
          </p>

          <Actions className="mt-6 flex lg:hidden" r={r} fullHref={fullHref} joinHref={hasCard ? null : joinHref} />
        </Reveal>
      </div>
    </section>
  );
}

function Actions({
  r,
  fullHref,
  joinHref,
  className,
}: {
  r: Dictionary["site"]["ranking"];
  fullHref: string;
  joinHref: string | null;
  className?: string;
}) {
  return (
    <div className={`flex-col gap-2.5 sm:flex-row ${className ?? ""}`}>
      <Link href={fullHref} className="btn btn-ink">
        {r.full}
        <ArrowRight aria-hidden className="h-[18px] w-[18px]" />
      </Link>
      {joinHref && (
        <Link href={joinHref} className="btn btn-ghost">
          {r.join}
        </Link>
      )}
    </div>
  );
}
