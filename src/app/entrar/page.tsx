import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLoyaltyUnits, getUnitBySlug } from "@/lib/data";
import { getUnitProgram, startingPoints } from "@/lib/loyalty/unit-program";
import { AuthScreen } from "@/components/cliente/email-auth-form";
import { safeNext as toSafeNext } from "@/lib/safe-next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar · Cartão Fidelidade",
  description: "Entra no teu cartão fidelidade da Barbearia Of Brothers.",
  robots: { index: false, follow: false },
};

/** A barra do browser no mesmo preto do ecrã, sem faixa branca por cima do vídeo. */
export const viewport: Viewport = { themeColor: "#131210" };

/**
 * A casa cujo vídeo abre o ecrã de entrada: a Brothers 1, a primeira. O
 * vídeo é o mesmo do topo da página dela, escolhido no painel, por isso
 * trocar lá também troca aqui.
 */
const HERO_UNIT_SLUG = "leiria-centro";

/**
 * Entrada do cliente — distinta do `/login`, que é do staff.
 *
 * Mantê-las separadas evita a confusão de um cliente aterrar num ecrã que
 * pede palavra-passe de painel, e deixa cada uma falar a linguagem do seu
 * público.
 */
export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erro?: string; unidade?: string; modo?: string }>;
}) {
  const { next, erro, unidade, modo } = await searchParams;

  // Quem chega aqui a partir de uma unidade traz o slug. Quem chega sem ele
  // — de um bookmark, do `/minha-conta` deslogado, do "voltar a entrar" do
  // `/redefinir` — não trazia nada, e acabava no ecrã a escolher a barbearia
  // depois de já ter criado conta. Quando só uma unidade participa no
  // programa, essa pergunta não tem outra resposta possível: resolve-se aqui,
  // como o `/programa` já fazia, e o slug segue no `next` e no cookie que o
  // botão da Google grava antes de sair do site.
  const loyaltyUnits = await getLoyaltyUnits();
  const resolvedSlug =
    unidade ?? (loyaltyUnits.length === 1 ? loyaltyUnits[0].slug : undefined);

  const fallbackNext = resolvedSlug
    ? `/minha-conta?unidade=${resolvedSlug}`
    : "/minha-conta";
  const safeNext = toSafeNext(next, fallbackNext);

  // Já autenticado: não faz sentido mostrar o ecrã de entrada.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(safeNext);

  // Ecrã inteiro, sem o cabeçalho do site: é a porta do cartão, e o botão
  // de voltar chega para sair. As duas leituras vêm da cache dos dados
  // públicos — e são a mesma quando a pessoa vem da Brothers 1.
  const [unit, heroUnit] = await Promise.all([
    resolvedSlug ? getUnitBySlug(resolvedSlug) : Promise.resolve(null),
    getUnitBySlug(HERO_UNIT_SLUG),
  ]);
  const hero = {
    video: heroUnit?.hero_video_url || null,
    image: heroUnit?.banner_url || null,
  };

  // Os pontos de boas-vindas só se mostram quando se sabe a casa: cada uma
  // configura o seu bónus.
  const program = resolvedSlug && unit ? await getUnitProgram(unit.id) : null;
  const welcome = program ? startingPoints(program.bonuses).signup : 0;

  const content = (
    <AuthScreen
      next={safeNext}
      unitSlug={resolvedSlug}
      initialMode={modo === "criar" ? "signup" : "signin"}
      backHref={unidade ? `/programa?unidade=${unidade}` : "/programa"}
      error={erro}
      welcomePoints={welcome || undefined}
      hero={hero}
    />
  );

  return <main className="client-app flex flex-1 flex-col">{content}</main>;
}
