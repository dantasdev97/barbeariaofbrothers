import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUnitBySlug } from "@/lib/data";
import { notFoundMetadata } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { readClubPrefs } from "@/lib/club/preferences";
import { getPublicRanking, monthKey, monthName } from "@/lib/club/ranking";
import { unitShortName } from "@/lib/unit-media";
import { ClubRankingView } from "@/components/club/ranking-view";

type Params = { unidade: string };

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { unidade } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) return notFoundMetadata("Unidade não encontrada");
  return {
    title: `Ranking de ${monthName(monthKey())} · Of Brothers Club`,
    // Nomes de clientes, ainda que abreviados: fora dos motores de busca.
    robots: { index: false, follow: false },
    alternates: { canonical: null },
  };
}

/**
 * Ranking do mês de uma unidade — `/[unidade]/club`.
 *
 * Mostra só quem autorizou: posição, nome abreviado, avatar e nível. O
 * próprio vê a sua linha destacada e a sua contagem; de mais ninguém se
 * vê quantas visitas tem.
 */
export default async function ClubRankingPage({ params }: { params: Promise<Params> }) {
  const { unidade } = await params;
  const unit = await getUnitBySlug(unidade);
  if (!unit) notFound();

  // Quem está a ver: só o id do cartão e a autorização atual.
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  let clientId: string | null = null;
  if (user) {
    const { data } = await sb.from("clients").select("id").eq("auth_user_id", user.id).maybeSingle();
    clientId = data?.id ?? null;
  }
  const optedIn = user ? readClubPrefs(user.user_metadata).ranking : null;

  const ranking = await getPublicRanking(
    unit.id,
    clientId ? { clientId, optedIn } : null,
  );
  return (
    <ClubRankingView
      ranking={ranking}
      unitName={unitShortName(unit, unit.name)}
      slug={unit.slug}
      signedIn={!!user}
      hasCard={!!clientId}
    />
  );
}
