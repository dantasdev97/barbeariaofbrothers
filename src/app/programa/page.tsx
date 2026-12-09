import Link from "next/link";
import type { Metadata } from "next";
import { getProgramaContext } from "@/lib/loyalty/programa";
import { startingPoints } from "@/lib/loyalty/unit-program";
import { getServerI18n } from "@/lib/i18n/server";
import { interpolate } from "@/lib/i18n/dictionaries";
import { unitShortName } from "@/lib/unit-media";
import { absoluteUrl } from "@/lib/utils";
import { ClientShell } from "@/components/cliente/client-shell";
import { EarnList } from "@/components/cliente/earn-list";
import { RewardsList } from "@/components/cliente/rewards-list";
import { GoogleSignInButton } from "@/components/cliente/google-signin-button";
import { Reveal } from "@/components/public/reveal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programa de Pontos",
  // `?unidade=` muda a lista mas não é outra página: um só endereço canónico.
  alternates: { canonical: absoluteUrl("/programa") },
  description:
    "Ganha pontos em cada corte e troca por cortes, descontos e brindes da Barbearia Of Brothers.",
};

/**
 * O programa de fidelidade, numa página só.
 *
 * Fica aberta a quem ainda não tem conta de propósito: mostrar primeiro o
 * que se ganha e só depois pedir o registo é o que faz a pessoa criar conta.
 *
 * As duas listas viviam em páginas próprias (`/programa/ganhar` e
 * `/programa/resgatar`). Eram dois toques para ler oito linhas: agora estão
 * aqui, uma a seguir à outra, e os endereços antigos redirecionam para cá.
 */
export default async function ProgramaPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const { unidade } = await searchParams;
  const { unit, units, hasCard, services, rewards, bonuses } =
    await getProgramaContext(unidade);
  const { dict } = await getServerI18n();
  const t = dict.site.loyalty;

  const slug = unit?.slug;
  const q = slug ? `?unidade=${slug}` : "";
  const start = startingPoints(bonuses);
  const place = unit ? unitShortName(unit, "") : "";

  const cta = hasCard ? (
    <Link href="/minha-conta" className="btn btn-brand w-full sm:w-auto">
      {t.myCard}
    </Link>
  ) : (
    <div className="w-full sm:max-w-sm">
      <GoogleSignInButton
        next={`/minha-conta${q}`}
        unitSlug={slug}
        label={
          // Só o bónus de registo: é o que entra mesmo ao criar a conta.
          start.signup > 0 ? interpolate(t.cta, { n: start.signup }) : t.ctaPlain
        }
        className="min-h-[3.25rem] rounded-full border-transparent bg-brand text-ink hover-fine:hover:bg-brand-hover"
      />
      <p className="mt-3 text-center text-[14px] text-white/70">
        {t.haveAccount}{" "}
        <Link
          href={`/entrar${q}`}
          className="font-semibold text-white underline underline-offset-4"
        >
          {t.signIn}
        </Link>
      </p>
    </div>
  );

  const content = (
    <div className="flex-1 pb-20">
      {/* Topo escuro: é o mesmo cartão que a pessoa vai ter no bolso. */}
      <section className="wrap pt-6 sm:pt-10">
        <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white sm:px-12 sm:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-brand/25 blur-3xl"
          />
          <div className="relative max-w-2xl">
            <p className="rise eyebrow text-brand" style={{ "--i": 0 } as React.CSSProperties}>
              {t.badge}
              {place ? ` · ${place}` : ""}
            </p>
            <h1 className="rise display-1 mt-4" style={{ "--i": 1 } as React.CSSProperties}>
              {t.title}
            </h1>
            <p
              className="rise mt-5 max-w-xl text-[17px] leading-relaxed text-white/75"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              {t.text}
            </p>
            <div className="rise mt-8" style={{ "--i": 3 } as React.CSSProperties}>
              {cta}
            </div>
          </div>
        </div>
      </section>

      <div className="wrap mt-14 grid gap-14 lg:mt-20 lg:grid-cols-2 lg:gap-12">
        <section aria-labelledby="ganhar">
          <Reveal>
            <h2 id="ganhar" className="display-3">
              {t.earnTitle}
            </h2>
            <p className="lead mt-2">
              Os pontos entram no fim de cada serviço. O barbeiro lê o teu
              código e fica feito.
            </p>
          </Reveal>
          <Reveal index={1}>
            <EarnList services={services} bonuses={bonuses} className="mt-6" />
          </Reveal>
        </section>

        <section aria-labelledby="resgatar">
          <Reveal>
            <h2 id="resgatar" className="display-3">
              {t.rewardsTitle}
            </h2>
            <p className="lead mt-2">
              Resgatas no teu cartão e recebes um código para mostrar na
              barbearia.
            </p>
          </Reveal>
          <Reveal index={1}>
            <RewardsList rewards={rewards} className="mt-6" />
          </Reveal>
        </section>
      </div>
    </div>
  );

  // Sem unidade não há cabeçalho nem rodapé para montar (ambos são por
  // unidade). Só acontece com a base vazia; a página continua a abrir.
  if (!unit) return <main className="flex-1">{content}</main>;

  return (
    <ClientShell unit={unit} units={units} hasCard={hasCard}>
      {content}
    </ClientShell>
  );
}
