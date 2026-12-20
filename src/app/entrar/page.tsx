import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAllUnits, getLoyaltyUnits, getUnitBySlug } from "@/lib/data";
import { getUnitProgram, startingPoints } from "@/lib/loyalty/unit-program";
import { UNIT_COOKIE, isUnitSlug } from "@/lib/unit-memory";
import { ClientShell } from "@/components/cliente/client-shell";
import { AuthScreen } from "@/components/cliente/email-auth-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar · Cartão Fidelidade",
  description: "Entra no teu cartão fidelidade da Barbearia Of Brothers.",
  robots: { index: false, follow: false },
};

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
  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : fallbackNext;

  // Já autenticado: não faz sentido mostrar o ecrã de entrada.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(safeNext);

  // A casa do cabeçalho: a pedida, senão a última visitada, senão a primeira.
  const saved = (await cookies()).get(UNIT_COOKIE)?.value;
  const shellSlug = unidade ?? resolvedSlug ?? (isUnitSlug(saved) ? saved : undefined);
  const [unit, units] = await Promise.all([
    shellSlug ? getUnitBySlug(shellSlug) : Promise.resolve(null),
    // Todas as unidades: aqui `units` só alimenta o seletor do cabeçalho,
    // que tem de continuar a mostrar o site inteiro.
    getAllUnits(),
  ]);
  const shellUnit = unit ?? units[0] ?? null;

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
    />
  );

  if (!shellUnit) return <main className="client-app flex flex-1 flex-col">{content}</main>;

  return (
    <ClientShell unit={shellUnit} units={units} app>
      {content}
    </ClientShell>
  );
}
