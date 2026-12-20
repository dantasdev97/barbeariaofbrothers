import type { Metadata } from "next";
import { getProgramaContext } from "@/lib/loyalty/programa";
import { rewardImages } from "@/lib/loyalty/reward-images";
import { getPublicRanking } from "@/lib/club/ranking";
import { getProductsByUnit } from "@/lib/data";
import { getServerI18n } from "@/lib/i18n/server";
import { unitShortName } from "@/lib/unit-media";
import { absoluteUrl } from "@/lib/utils";
import { ClientShell } from "@/components/cliente/client-shell";
import { ProgramView } from "./program-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programa de Pontos",
  // `?unidade=` muda a lista mas não é outra página: um só endereço canónico.
  alternates: { canonical: absoluteUrl("/programa") },
  description:
    "Ganha pontos em cada corte e troca por cortes, descontos e brindes da Barbearia Of Brothers.",
};

/**
 * O programa de fidelidade, numa página só, aberta a quem ainda não tem
 * conta: mostrar primeiro o que se ganha e só depois pedir o registo é o que
 * faz a pessoa criar conta. O desenho está em `program-view.tsx`.
 */
export default async function ProgramaPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const { unidade } = await searchParams;
  const { unit, units, hasCard, services, rewards, bonuses } = await getProgramaContext(unidade);
  const [{ dict }, ranking, products] = await Promise.all([
    getServerI18n(),
    // O pódio só existe onde o programa está ligado.
    unit?.loyalty_active ? getPublicRanking(unit.id, null) : Promise.resolve(null),
    unit ? getProductsByUnit(unit.id) : Promise.resolve([]),
  ]);

  const content = (
    <ProgramView
      t={dict.site.loyalty}
      slug={unit?.slug}
      place={unit ? unitShortName(unit, "") : ""}
      hasCard={hasCard}
      services={services}
      rewards={rewards}
      bonuses={bonuses}
      ranking={ranking}
      images={rewardImages(rewards, products)}
    />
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
