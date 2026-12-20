import Link from "next/link";
import { Header } from "@/components/public/header";
import { Footer } from "@/components/public/footer";
import { ALL_UNITS_HREF } from "@/lib/unit-memory";
import type { UnitRow } from "@/types/database.types";

/**
 * Moldura das páginas do cliente — `/programa`, `/minha-conta`, `/entrar`.
 *
 * Estas rotas vivem fora de `(public)/[unidade]/`, que é quem monta o
 * cabeçalho e o rodapé do resto do site. Sem isto eram becos sem saída:
 * a pessoa aterrava no programa de pontos sem forma de voltar.
 *
 * Não dá para resolver com um layout partilhado — os layouts do App Router
 * não recebem `searchParams`, e é de lá (`?unidade=`) que vem a unidade do
 * `/programa`. Cada página resolve a sua e passa-a aqui.
 *
 * `app`: entrar, cartão e palavra-passe são uma ferramenta, não uma página de
 * marketing. Usam o tema do painel (branco, listas agrupadas, cantos
 * contidos) e um rodapé curto — o rodapé completo, com moradas e horários,
 * empurrava o cartão para longe num ecrã de telemóvel.
 *
 * Sem barra fixa de marcação de propósito: estas páginas são sobre o cartão,
 * não sobre marcar.
 */
export function ClientShell({
  unit,
  units,
  hasCard = false,
  app = false,
  children,
}: {
  unit: UnitRow;
  units: UnitRow[];
  /** Estas páginas já sabem a resposta sem consultar nada: passam-na ao nav. */
  hasCard?: boolean;
  app?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header unit={unit} units={units} hasCard={hasCard} />
      {/* Coluna flex (o layout público usa só `flex-1`): o `/entrar` é curto
       * e sem isto sobrava um vazio entre o conteúdo e o rodapé em ecrãs
       * altos. Assim o conteúdo cresce e o rodapé assenta no fundo. */}
      <main className={app ? "client-app flex flex-1 flex-col bg-background" : "flex flex-1 flex-col"}>
        {children}
      </main>
      {app ? <AppFooter unit={unit} /> : <Footer unit={unit} units={units} />}
    </>
  );
}

function AppFooter({ unit }: { unit: UnitRow }) {
  const link =
    "inline-flex min-h-11 items-center px-2 transition-colors duration-150 hover-fine:hover:text-foreground";
  return (
    <footer className="client-app border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
      <nav
        aria-label="Rodapé"
        className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-1 px-4 py-3 text-[13px] text-muted-foreground"
      >
        <Link href={`/${unit.slug}`} className={link}>
          {unit.name}
        </Link>
        <span aria-hidden>·</span>
        <Link href={ALL_UNITS_HREF} className={link}>
          Todas as barbearias
        </Link>
        <span aria-hidden>·</span>
        <Link href="/termos" className={link}>
          Termos
        </Link>
        <span aria-hidden>·</span>
        <Link href="/privacidade" className={link}>
          Privacidade
        </Link>
      </nav>
    </footer>
  );
}
