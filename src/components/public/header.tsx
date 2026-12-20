"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, LayoutGrid, ShoppingBag, UserRound } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { useCart } from "@/hooks/useCart";
import { useUnidade } from "@/hooks/useUnidade";
import { trackEvent } from "@/lib/analytics";
import { unitNumber } from "@/lib/unit-info";
import { ALL_UNITS_HREF } from "@/lib/unit-memory";
import { useT } from "@/components/public/locale-provider";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

type Props = {
  unit: UnitRow;
  units: UnitRow[];
  /** Marca o ícone do cartão com um ponto laranja para quem já o tem. */
  hasCard?: boolean;
  /** Sem barbeiros ativos não há secção de equipa para onde apontar. */
  hasBarbers?: boolean;
};

/**
 * Cabeçalho das páginas de unidade.
 *
 * Telemóvel: duas linhas — marca e atalhos em cima, navegação da página e
 * "Agendar" em baixo. Computador: uma só linha.
 *
 * Material translúcido: o conteúdo passa por baixo em vez de bater numa barra
 * opaca. A navegação aponta para secções da própria página (#servicos,
 * #equipa, #visita) — é uma página só, não precisa de três.
 */
const noopSubscribe = () => () => {};

export function Header({ unit, units, hasCard = false, hasBarbers = false }: Props) {
  const router = useRouter();
  const setSlug = useUnidade((s) => s.setSlug);
  const cartItems = useCart((s) => s.totalItems());
  // O carrinho vive no localStorage: o servidor não o conhece. Até hidratar
  // mostra-se sem contador, senão o HTML do servidor e o do cliente diferem.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const totalItems = hydrated ? cartItems : 0;
  const { t } = useT();

  const compact = useCompactOnScroll();
  const base = `/${unit.slug}`;
  const num = unitNumber(unit);

  function switchUnit(slug: string) {
    setSlug(slug);
    router.push(`/${slug}`);
  }

  const nav = [
    { href: `${base}#servicos`, label: t.nav.services },
    ...(hasBarbers ? [{ href: `${base}#equipa`, label: t.nav.team }] : []),
    { href: `${base}#visita`, label: t.nav.contact },
  ];

  const bookButton = (source: string, className: string) =>
    unit.buk_url ? (
      <a
        href={unit.buk_url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent({ type: "booking_click", unit_id: unit.id, meta: { source } })}
        className={className}
      >
        {/* Em ecrãs de 360px o ícone é o que sobra: sem ele as três ligações
         * do menu cabem inteiras ao lado do botão. */}
        <CalendarDays className="hidden h-[18px] w-[18px] min-[380px]:block" />
        {t.header.bookShort}
      </a>
    ) : null;

  return (
    <>
    <header
      className={`sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl backdrop-saturate-150 transition-[border-color] duration-300 lg:border-border ${
        compact.hidden ? "border-border" : "border-transparent"
      }`}
    >
      <div className="wrap flex h-[72px] items-center gap-3">
        <Link
          href={base}
          aria-label={`${unit.name} — ${t.nav.home}`}
          className="flex h-12 shrink-0 items-center transition-transform duration-150 ease-out-strong active:scale-[0.96]"
        >
          <Image src="/logo.png" alt="Barbearia Of Brothers" width={576} height={433} className="h-11 w-auto" priority />
        </Link>

        {/* Navegação — computador */}
        <nav aria-label={unit.name} className="ml-6 hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-full px-3.5 py-2 text-[15px] font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card pl-4 pr-3 text-[15px] font-semibold tracking-[-0.01em] transition-[border-color,transform] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:border-foreground">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />
              {t.header.unitLabel} {num}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
              {units.map((u) => (
                <DropdownMenuItem
                  key={u.id}
                  onClick={() => switchUnit(u.slug)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3"
                >
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold leading-tight">
                      {t.header.unitLabel} {unitNumber(u)}
                    </span>
                    {u.address && (
                      <span className="block truncate text-[12.5px] text-muted-foreground">
                        {u.address.split(",")[0]}
                      </span>
                    )}
                  </span>
                  {u.slug === unit.slug ? <Check className="h-4 w-4 shrink-0 text-brand-ink" /> : null}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem
                onClick={() => router.push(ALL_UNITS_HREF)}
                className="mt-1 flex min-h-11 items-center gap-2.5 rounded-xl border-t border-border px-3 text-[14px] text-muted-foreground"
              >
                <LayoutGrid aria-hidden className="h-4 w-4 shrink-0" />
                {t.header.allUnits}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Cartão fidelidade. Quem já é cliente chega ao cartão daqui: com
           * sessão abre-o logo, sem sessão passa pelo ecrã de entrada. O slug
           * segue no link para o cartão ser criado nesta barbearia se a conta
           * for nova. */}
          {/* Unidade fora do programa (desligada no painel): sem cartão, sem ícone. */}
          {unit.loyalty_active && (
            <Link
              href={hasCard ? "/minha-conta" : `/minha-conta?unidade=${unit.slug}`}
              onClick={() =>
                trackEvent({
                  type: "loyalty_click",
                  unit_id: unit.id,
                  meta: { source: hasCard ? "header-card" : "header-join" },
                })
              }
              className="icon-btn"
              aria-label={t.header.loyalty}
              title={t.header.loyalty}
            >
              <UserRound className="h-5 w-5" />
              {hasCard && (
                <span
                  aria-hidden="true"
                  className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-brand"
                />
              )}
            </Link>
          )}

          <Link href={`${base}/carrinho`} className="icon-btn" aria-label={t.header.cart}>
            <ShoppingBag className="h-5 w-5" />
            {totalItems > 0 && (
              // A chave muda com a contagem: o número salta a cada produto
              // adicionado e confirma que o toque em "Adicionar" pegou.
              <span
                key={totalItems}
                className="animate-tick absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold tabular-nums text-ink"
              >
                {totalItems}
              </span>
            )}
          </Link>

          {bookButton("header", "btn btn-sm btn-ink ml-1 hidden lg:inline-flex")}
        </div>
      </div>

    </header>

      {/* Navegação — telemóvel. Recolhe ao descer e volta ao subir: as duas
       * linhas fixas ocupavam quase um quarto do ecrã de um telemóvel, e a
       * marcação continua à mão na barra de baixo. Recebe foco → reaparece.
       *
       * Fica fora do <header>, com o seu próprio `sticky`, e esconde-se com
       * `transform` — desliza para trás da linha de cima. Antes recolhia a
       * altura (grid-rows): a página encolhia 56px, o browser corrigia o
       * scroll, isso contava como "subir" e a linha voltava a abrir. Em
       * páginas curtas (o /entrar) ficava presa a meio, cortada. Assim a
       * altura da página nunca muda e o scroll não se mexe sozinho. */}
      <nav
        aria-label={unit.name}
        onFocusCapture={() => compact.reveal()}
        className={`sticky top-[72px] z-30 border-b border-border bg-background/85 backdrop-blur-xl backdrop-saturate-150 transition-[transform,opacity] duration-300 ease-out-strong motion-reduce:transition-none lg:hidden ${
          compact.hidden ? "pointer-events-none -translate-y-full opacity-0" : ""
        }`}
      >
        <div className="wrap flex h-14 items-center justify-between gap-2 pb-2">
          {/* Mobile first: a lista desliza na horizontal se não couber (ecrãs
           * abaixo de 360px) e esbate-se na ponta, para se ver que há mais —
           * o botão de marcar nunca sai do ecrã. */}
          <ul className="no-scrollbar -ml-2 flex min-w-0 items-center overflow-x-auto [mask-image:linear-gradient(to_right,#000_94%,transparent)] min-[380px]:[mask-image:none]">
            {nav.map((item) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className="inline-flex h-11 items-center whitespace-nowrap px-1.5 text-[15px] min-[380px]:px-2 font-medium text-muted-foreground transition-colors duration-150 active:text-foreground min-[420px]:px-2.5 min-[420px]:text-[16px]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {bookButton("local-nav", "btn btn-sm btn-brand shrink-0 gap-1.5 px-4")}
        </div>
      </nav>
    </>
  );
}

/**
 * Esconde a segunda linha do cabeçalho enquanto se desce a página e mostra-a
 * mal se sobe — o padrão do Safari. Só depois dos primeiros 120px, para o
 * topo da página estar sempre completo, e com uma margem de 8px para um
 * tremor do dedo não a fazer piscar.
 */
function useCompactOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - last;
        if (y < 120) setHidden(false);
        else if (delta > 8) setHidden(true);
        else if (delta < -8) setHidden(false);
        if (Math.abs(delta) > 8 || y < 120) last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return { hidden, reveal: () => setHidden(false) };
}
