import Link from "next/link";
import { ArrowRight, ChevronRight, Crown, Gift, QrCode, Trophy, UserPlus, UsersRound } from "lucide-react";
import { startingPoints, type EarnListBonuses } from "@/lib/loyalty/unit-program";
import { formatRewardValue, rewardKindLabel } from "@/lib/loyalty/rewards";
import type { PublicRanking } from "@/lib/club/ranking";
import { monthName } from "@/lib/club/month";
import { LEVELS } from "@/lib/club/levels";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { interpolate } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { ArtTile, rewardArt } from "@/components/cliente/reward-art";
import { EarnPoints } from "@/components/cliente/card-sections";
import { LevelBadge } from "@/components/club/level-badge";
import { Podium } from "@/components/club/ranking-board";
import { Reveal } from "@/components/public/reveal";
import { CardPreview } from "./card-preview";
import type { LoyaltyRewardRow, LoyaltyServiceRow } from "@/types/database.types";

/**
 * O conteúdo de `/programa`, sem ir à base: recebe tudo já resolvido.
 *
 * Todos os botões levam ao `/entrar` (criar conta ou iniciar sessão), onde a
 * pessoa escolhe Google ou email. Quem já tem cartão vai direto a ele.
 *
 * O pódio do ranking aparece **sem nomes nem fotos**: esta página está nos
 * motores de busca, e os nomes dos clientes não devem ir parar lá. O quadro
 * com nomes fica em `/[unidade]/club` (fora dos motores de busca) e no cartão.
 */
export function ProgramView({
  t,
  slug,
  place,
  hasCard,
  services,
  rewards,
  bonuses,
  ranking,
  images,
}: {
  t: Dictionary["site"]["loyalty"];
  slug?: string;
  /** "Leiria Centro" */
  place: string;
  hasCard: boolean;
  services: LoyaltyServiceRow[];
  rewards: LoyaltyRewardRow[];
  bonuses: EarnListBonuses | null;
  ranking: PublicRanking | null;
  /** Foto do produto da loja, por recompensa. */
  images: Record<string, string>;
}) {

  const q = slug ? `?unidade=${slug}` : "";
  const start = startingPoints(bonuses);

  const signupHref = `/entrar?${slug ? `unidade=${slug}&` : ""}modo=criar`;
  const signinHref = `/entrar${q}`;
  const cardHref = `/minha-conta${q}`;
  /** Para onde vai qualquer botão "de ação": o cartão, ou criar conta. */
  const go = hasCard ? cardHref : signupHref;

  const ctaLabel = hasCard
    ? t.myCard
    : start.signup > 0
      ? interpolate(t.cta, { n: start.signup })
      : t.ctaPlain;

  const cta = (
    <div className="w-full sm:max-w-sm">
      <Link href={go} className="btn btn-brand group w-full">
        {hasCard ? <QrCode aria-hidden className="h-[18px] w-[18px]" /> : <UserPlus aria-hidden className="h-[18px] w-[18px]" />}
        {ctaLabel}
        <ArrowRight
          aria-hidden
          className="h-4 w-4 transition-transform duration-200 ease-out-strong group-hover:translate-x-0.5"
        />
      </Link>
      {!hasCard && (
        <p className="mt-3 text-center text-[14px] text-white/70">
          {t.haveAccount}{" "}
          <Link href={signinHref} className="font-semibold text-white underline underline-offset-4">
            {t.signIn}
          </Link>
        </p>
      )}
    </div>
  );

  const month = ranking ? monthName(ranking.month) : null;
  const participants = ranking ? ranking.entries.length + ranking.waiting.length : 0;
  const firstReward = rewards[0] ? { name: rewards[0].name, cost: rewards[0].points_cost } : null;

  const content = (
    <div className="flex-1 pb-20">
      {/* Topo escuro, com o cartão que a pessoa vai ter a sair de baixo. */}
      <section className="wrap pt-5 sm:pt-10">
        <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 pb-9 pt-9 text-white sm:px-12 sm:pt-14 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:pb-14">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-brand/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.3)_1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,#000,transparent_55%)]"
          />
          <div className="relative max-w-2xl">
            <p className="rise eyebrow text-brand" style={{ "--i": 0 } as React.CSSProperties}>
              {t.badge}
              {place ? ` · ${place}` : ""}
            </p>
            <h1 className="rise display-1 mt-3" style={{ "--i": 1 } as React.CSSProperties}>
              {t.title}
            </h1>
            <p
              className="rise mt-4 max-w-xl text-[16.5px] leading-relaxed text-white/75"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              {t.text}
            </p>

            {/* Os três trunfos, de relance. */}
            <ul
              className="rise mt-5 flex flex-wrap gap-2"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              {start.signup > 0 && (
                <Chip icon={<Gift />}>+{start.signup} pts ao criar conta</Chip>
              )}
              {ranking?.available && <Chip icon={<Crown />}>Ranking do mês</Chip>}
              <Chip icon={<LevelBadge level="ouro" size={13} />}>3 níveis</Chip>
            </ul>

            <div className="rise mt-7" style={{ "--i": 4 } as React.CSSProperties}>
              {cta}
            </div>
          </div>

          <div className="relative mt-10 px-1 sm:px-10 lg:mt-0">
            <CardPreview welcome={start.signup} unitName={place || null} firstReward={firstReward} />
          </div>
        </div>
      </section>

      {/* Como funciona: três passos com uma linha a ligá-los. */}
      <section aria-labelledby="como" className="wrap mt-14 lg:mt-20">
        <Reveal>
          <p className="eyebrow">Como funciona</p>
          <h2 id="como" className="display-3 mt-1.5">
            Três passos, zero papel
          </h2>
        </Reveal>
        <ol className="relative mt-6 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: <UserPlus />,
              title: "Cria a conta",
              text:
                start.signup > 0
                  ? `Grátis, com Google ou email. Começas com ${start.signup} pts.`
                  : "Grátis, com Google ou email.",
            },
            {
              icon: <QrCode />,
              title: "Mostra o teu QR",
              text: "No fim do serviço o barbeiro lê o código e os pontos entram.",
            },
            {
              icon: <Gift />,
              title: "Troca por recompensas",
              text: "Cortes, descontos e produtos da casa, direto no cartão.",
            },
          ].map((step, i) => (
            <Reveal key={step.title} index={i}>
              <li className="relative flex h-full gap-4 rounded-2xl border border-border/70 bg-card p-4 sm:flex-col sm:gap-3">
                <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink text-brand [&_svg]:h-5 [&_svg]:w-5">
                  {step.icon}
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand font-heading text-[11px] font-bold text-ink ring-2 ring-card">
                    {i + 1}
                  </span>
                </span>
                <span>
                  <span className="block text-[16px] font-semibold tracking-[-0.01em]">{step.title}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted-foreground">
                    {step.text}
                  </span>
                </span>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Ranking: o pódio do mês, anónimo. */}
      {ranking?.available && month && (
        <section aria-labelledby="ranking" className="wrap mt-14 lg:mt-20">
          <div className="lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
            <Reveal>
              <p className="eyebrow">Of Brothers Club</p>
              <h2 id="ranking" className="display-3 mt-1.5">
                Ranking de {month}
              </h2>
              <p className="lead mt-2">
                Quem mais visitar a barbearia este mês leva a coroa 👑, que fica no cartão.
                Recomeça no dia 1. Só aparece quem escolhe participar.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-surface px-3 py-1.5 font-semibold">
                  <UsersRound aria-hidden className="h-4 w-4" />
                  {participants} {participants === 1 ? "participante" : "participantes"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-surface px-3 py-1.5 font-semibold">
                  <Trophy aria-hidden className="h-4 w-4" />
                  {ranking.daysLeft === 1 ? "Último dia" : `Faltam ${ranking.daysLeft} dias`}
                </span>
              </div>
            </Reveal>
            <Reveal index={1} className="mt-6 lg:mt-0">
              <Podium top3={ranking.entries.slice(0, 3)} month={month} anonymous />
              <Link
                href={hasCard ? `${cardHref}#ranking` : signupHref}
                className="btn btn-ink mt-3 w-full"
              >
                <Crown aria-hidden className="h-[18px] w-[18px] text-brand" />
                {hasCard ? "Ver a minha posição" : "Entrar no ranking"}
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* Níveis: a forma muda com o nível, não só a cor. */}
      <section aria-labelledby="niveis" className="wrap mt-14 lg:mt-20">
        <Reveal>
          <h2 id="niveis" className="display-3">
            Sobe de nível
          </h2>
          <p className="lead mt-2">Conta uma visita por dia com serviço, nos últimos 12 meses.</p>
        </Reveal>
        <ul className="mt-5 grid grid-cols-3 gap-2.5">
          {LEVELS.map((l, i) => (
            <Reveal key={l.key} index={i}>
              <li className="flex h-full flex-col items-center rounded-2xl border border-border/70 bg-card px-2 py-4 text-center">
                <LevelBadge level={l.key} size={44} title={`Nível ${l.label}`} />
                <span className="mt-2 text-[15px] font-bold">{l.label}</span>
                <span className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
                  {l.minVisits === 0 ? "Ao criar conta" : `${l.minVisits} visitas`}
                </span>
              </li>
            </Reveal>
          ))}
        </ul>
      </section>

      <div className="wrap mt-14 grid gap-14 lg:mt-20 lg:grid-cols-2 lg:gap-12">
        <section aria-labelledby="ganhar">
          <Reveal>
            <h2 id="ganhar" className="display-3">
              {t.earnTitle}
            </h2>
            <p className="lead mt-2">
              Os pontos entram no fim de cada serviço. O barbeiro lê o teu código e fica feito.
            </p>
          </Reveal>
          <Reveal index={1} className="mt-5">
            <EarnPoints
              services={services}
              instagram={bonuses?.instagram.active ? { points: bonuses.instagram.points } : null}
              instagramHref={go}
            />
          </Reveal>
        </section>

        <section aria-labelledby="resgatar">
          <Reveal>
            <h2 id="resgatar" className="display-3">
              {t.rewardsTitle}
            </h2>
            <p className="lead mt-2">
              Trocas no teu cartão e recebes um código para mostrar na barbearia.
            </p>
          </Reveal>
          <Reveal index={1} className="mt-5">
            {rewards.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
                {t.rewardsEmpty}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {rewards.map((r) => (
                  <li key={r.id}>
                    <RewardLink reward={r} image={images[r.id]} href={go} />
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </section>
      </div>

      {/* Fecho: a mesma ação do topo, para quem leu até ao fim. */}
      {!hasCard && (
        <section className="wrap mt-16">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-9 text-center text-white">
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/30 blur-3xl"
              />
              <p className="relative font-heading text-[26px] font-bold leading-tight tracking-[-0.025em]">
                {start.signup > 0 ? `Começa hoje com ${start.signup} pts` : "Começa hoje"}
              </p>
              <p className="relative mx-auto mt-2 max-w-[34ch] text-[15px] text-white/70">
                Leva menos de um minuto. O próximo corte já conta.
              </p>
              <div className="relative mx-auto mt-6 flex max-w-sm justify-center">{cta}</div>
            </div>
          </Reveal>
        </section>
      )}
    </div>
  );

  return content;
}

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[12.5px] font-medium text-white/90 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:text-brand">
      {icon}
      {children}
    </li>
  );
}

/** Uma recompensa: a foto do produto ou a ilustração, e o custo. Leva ao login. */
function RewardLink({
  reward,
  image,
  href,
}: {
  reward: LoyaltyRewardRow;
  image?: string;
  href: string;
}) {
  const value = formatRewardValue(reward.kind, reward.value_cents, reward.percent);
  const sameText = value && reward.name.replace(/\s+/g, " ").includes(value.replace(/\s+/g, " "));
  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-3 pr-3.5 transition-[transform,border-color,box-shadow] duration-200 ease-out-strong active:scale-[0.985] hover-fine:hover:border-brand/40 hover-fine:hover:shadow-[0_12px_30px_-20px_rgba(19,18,16,0.45)]"
    >
      {image ? (
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-[16px] bg-[#F1EBE3]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </span>
      ) : (
        <ArtTile art={rewardArt(reward.name, reward.kind)} size={56} />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug">
          {reward.name}
          {value && !sameText && <span className="ml-1.5 text-[13px] text-brand-ink">{value}</span>}
        </span>
        <span className="mt-0.5 block text-[12.5px] text-muted-foreground">{rewardKindLabel(reward.kind)}</span>
      </span>
      <span
        className={cn(
          "shrink-0 rounded-full bg-ink px-2.5 py-1 text-[13px] font-bold tabular-nums text-white",
        )}
      >
        {reward.points_cost} <span className="text-brand">pts</span>
      </span>
      <ChevronRight
        aria-hidden
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </Link>
  );
}
