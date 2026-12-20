import Link from "next/link";
import { CalendarCheck2, Crown, EyeOff, Trophy } from "lucide-react";
import { BoardRow, Podium, Waiting } from "@/components/club/ranking-board";
import { monthName } from "@/lib/club/month";
import type { PublicRanking } from "@/lib/club/ranking";

/**
 * A página do ranking do mês, sem dados: recebe o que `getPublicRanking`
 * já projetou (nomes abreviados, nada de contagens de outros).
 */
export function ClubRankingView({
  ranking,
  unitName,
  slug,
  signedIn,
  hasCard,
}: {
  ranking: PublicRanking;
  unitName: string;
  slug: string;
  signedIn: boolean;
  hasCard: boolean;
}) {
  const month = monthName(ranking.month);
  const top3 = ranking.entries.slice(0, 3);
  const rest = ranking.entries.slice(3);
  const me = ranking.me;
  const meOutsideTop = me?.entry && me.entry.position > ranking.entries.length ? me.entry : null;

  return (
    <div className="client-app bg-background">
      <div className="mx-auto w-full max-w-xl px-5 pb-20 pt-6 sm:pt-10">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-ink">
          Of Brothers Club · {unitName}
        </p>
        <h1 className="mt-1.5 font-heading text-[30px] font-bold leading-[1.08] tracking-[-0.03em]">
          Ranking de {month}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          Quem ganhar mais pontos este mês leva a coroa 👑. Recomeça no dia 1.
        </p>

        {!ranking.available ? (
          <Notice icon={<Trophy />} title="O ranking abre em breve">
            Entretanto, cada visita já conta para o teu nível no cartão.
          </Notice>
        ) : ranking.entries.length === 0 ? (
          <Notice icon={<Crown />} title="Ainda ninguém este mês">
            O primeiro a ganhar pontos em {month} fica no topo.
          </Notice>
        ) : (
          <>
            <div className="mt-6">
              <Podium top3={top3} month={month} />
            </div>

            {(rest.length > 0 || meOutsideTop) && (
              <ol className="mt-4 overflow-hidden rounded-2xl border border-border/70 bg-card">
                {rest.map((e, i) => (
                  <BoardRow key={e.position} entry={e} index={i} />
                ))}
                {meOutsideTop && <BoardRow entry={meOutsideTop} index={0} separated />}
              </ol>
            )}
          </>
        )}

        {ranking.available && ranking.waiting.length > 0 && (
          <Waiting people={ranking.waiting} month={month} />
        )}

        <YourPlace
          available={ranking.available}
          signedIn={signedIn}
          hasCard={hasCard}
          me={me}
          slug={slug}
          month={month}
        />

        {ranking.lastCrown && (
          <p className="mt-6 flex items-center gap-2 text-[14px] text-muted-foreground">
            <Crown aria-hidden className="h-4 w-4 shrink-0 text-brand-ink" />
            Coroa de {monthName(ranking.lastCrown.month)}:{" "}
            <span className="font-semibold text-foreground">
              {ranking.lastCrown.names.join(", ")}
            </span>
          </p>
        )}

        <ul className="mt-8 space-y-3 border-t border-border/70 pt-6 text-[14px] text-muted-foreground">
          <Rule icon={<CalendarCheck2 />}>
            Contam os pontos ganhos este mês nesta barbearia (serviços e bónus). Trocar pontos não
            te faz descer. Empate: fica à frente quem lá chegou primeiro.
          </Rule>
          <Rule icon={<EyeOff />}>
            Só aparece quem escolheu participar, com o nome abreviado e o nível. Ninguém vê os
            pontos nem as visitas dos outros.
          </Rule>
          <Rule icon={<Crown />}>
            No fim do mês, o 1.º lugar ganha a coroa, que fica no cartão. Empate no topo: coroa
            partilhada.
          </Rule>
        </ul>
      </div>
    </div>
  );
}

function YourPlace({
  available,
  signedIn,
  hasCard,
  me,
  slug,
  month,
}: {
  available: boolean;
  signedIn: boolean;
  hasCard: boolean;
  me: PublicRanking["me"];
  slug: string;
  month: string;
}) {
  if (!available) return null;
  const cardHref = `/minha-conta?unidade=${slug}`;

  if (!signedIn) {
    return (
      <Cta
        title="Queres entrar no ranking?"
        text="Entra no teu cartão e ativa “Aparecer no ranking do mês”."
        href={`/entrar?unidade=${slug}&next=${encodeURIComponent(`/${slug}/club`)}`}
        action="Entrar no cartão"
      />
    );
  }
  if (!hasCard) {
    return (
      <Cta
        title="Cria o teu cartão"
        text="Com o cartão, cada visita conta para o nível e cada ponto para o ranking."
        href={cardHref}
        action="Criar cartão"
      />
    );
  }
  if (!me?.optedIn) {
    return (
      <Cta
        title="Não estás no ranking"
        text="Só tu decides. Ativa no cartão, em Of Brothers Club."
        href={cardHref}
        action="Abrir o meu cartão"
      />
    );
  }
  if (me.excluded) {
    return (
      <p className="mt-5 rounded-2xl bg-bg-surface p-4 text-[14px] text-muted-foreground">
        De momento estás fora do ranking desta barbearia. Fala connosco na próxima visita.
      </p>
    );
  }
  if (!me.position) {
    return (
      <p className="mt-5 rounded-2xl bg-bg-surface p-4 text-[14px] text-muted-foreground">
        Estás no ranking. Os teus primeiros pontos de {month} põem-te no quadro.
      </p>
    );
  }
  return null;
}

function Notice({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-6 flex flex-col items-center rounded-[28px] border border-border/70 bg-bg-surface px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink text-brand [&_svg]:h-7 [&_svg]:w-7">
        {icon}
      </span>
      <h2 className="mt-4 text-[19px] font-bold tracking-[-0.02em]">{title}</h2>
      <p className="mt-1.5 max-w-[30ch] text-[14.5px] text-muted-foreground">{children}</p>
    </div>
  );
}

function Cta({
  title,
  text,
  href,
  action,
}: {
  title: string;
  text: string;
  href: string;
  action: string;
}) {
  return (
    <div className="mt-5 rounded-2xl bg-ink p-5 text-white">
      <p className="text-[16px] font-semibold">{title}</p>
      <p className="mt-1 text-[14px] text-white/70">{text}</p>
      <Link href={href} className="btn btn-brand mt-4 w-full text-[15px]">
        {action}
      </Link>
    </div>
  );
}

function Rule({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden className="mt-0.5 shrink-0 text-foreground [&_svg]:h-[18px] [&_svg]:w-[18px]">
        {icon}
      </span>
      <span className="leading-relaxed">{children}</span>
    </li>
  );
}
