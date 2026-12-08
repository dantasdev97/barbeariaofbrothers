"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, ChevronDown, Check, ShoppingBag, UserRound } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { useCart } from "@/hooks/useCart";
import { useUnidade } from "@/hooks/useUnidade";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";
import { LanguageSwitcher } from "@/components/public/language-switcher";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

type Props = {
  unit: UnitRow;
  units: UnitRow[];
  /**
   * Quem já tem cartão vai direito a ele; quem não tem passa primeiro pelo
   * programa. Vem do servidor (`getCardState`) porque o cabeçalho não pode
   * consultar a base — e sem isto o ícone prometeria "os meus pontos" a
   * quem ainda não tem nenhum.
   */
  hasCard?: boolean;
  /** Sem barbeiros ativos, a página da equipa está vazia e não entra na navegação. */
  hasBarbers?: boolean;
};

export function Header({ unit, units, hasCard = false, hasBarbers = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const setSlug = useUnidade((s) => s.setSlug);
  const totalItems = useCart((s) => s.totalItems());
  const { t } = useT();

  const base = `/${unit.slug}`;

  const unitNum = unit.name.replace(/\D/g, "") || unit.slug.replace(/\D/g, "") || "1";

  function switchUnit(slug: string) {
    setSlug(slug);
    router.push(`/${slug}`);
  }

  function onBook(source: string) {
    trackEvent({ type: "booking_click", unit_id: unit.id, meta: { source } });
  }

  // Navegação local da unidade. Antes não existia: as páginas de equipa e de
  // contacto só eram alcançáveis a partir da homepage.
  const localNav = [
    { href: `${base}#servicos`, label: t.nav.services, match: null },
    ...(hasBarbers
      ? [{ href: `${base}/barbeiros`, label: t.nav.team, match: `${base}/barbeiros` }]
      : []),
    { href: `${base}/contato`, label: t.nav.contact, match: `${base}/contato` },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href={base} className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={36}
            height={36}
            className="h-9 w-auto"
            priority
          />
          <div className="hidden sm:block">
            <div className="font-heading text-[13px] font-bold uppercase tracking-[0.04em] leading-none text-foreground">
              Barbearia Of Brothers
            </div>
            <div className="mt-0.5 text-[11px] leading-none text-muted-foreground">
              {t.header.unitLabel} {unitNum}
            </div>
          </div>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Unit switcher dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border px-3 py-2 text-[13px] font-medium transition-colors duration-150 hover-fine:hover:border-foreground sm:px-3.5">
              <span className="h-2 w-2 rounded-full bg-brand shadow-[0_0_0_3px_rgba(243,146,0,0.2)]" />
              {t.header.unitLabel} {unitNum}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {units.map((u) => (
                <DropdownMenuItem
                  key={u.id}
                  onClick={() => switchUnit(u.slug)}
                  className="flex items-center justify-between gap-2"
                >
                  <span>{u.name}</span>
                  {u.slug === unit.slug ? (
                    <Check className="h-4 w-4 text-brand" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Book now — desktop. No telemóvel vive na barra local, abaixo. */}
          {unit.buk_url && (
            <a
              href={unit.buk_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBook("header")}
              className="hidden rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-[background-color,color,scale] duration-150 ease-out-strong hover-fine:hover:bg-brand hover-fine:hover:text-[#1a1410] active:scale-[0.97] sm:inline-flex"
            >
              {t.header.bookNow}
            </a>
          )}

          {/* Language switcher */}
          <LanguageSwitcher />

          {/* Cartão fidelidade. O slug vai sempre no link de quem ainda não
           * tem cartão: é o que permite criá-lo sozinho do outro lado do
           * login, em vez de voltar a perguntar a barbearia. */}
          <Link
            href={hasCard ? "/minha-conta" : `/programa?unidade=${unit.slug}`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg-surface text-foreground transition-colors duration-150 hover-fine:hover:bg-border"
            aria-label={t.header.loyalty}
            title={t.header.loyalty}
          >
            <UserRound className="h-4 w-4" />
            {hasCard && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brand" />
            )}
          </Link>

          {/* Cart */}
          <Link
            href={`${base}/carrinho`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg-surface text-foreground transition-colors duration-150 hover-fine:hover:bg-border"
            aria-label={t.header.cart}
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-[#1a1410]">
                {totalItems}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* ── Barra local ──
       * O mesmo material translúcido do cabeçalho, separado por uma linha fina.
       * Links com nome do que contêm (não "Mais"), e a marcação como ação
       * principal à direita no telemóvel — onde o botão de cima não cabe. */}
      <nav
        aria-label={unit.name}
        className="border-t border-border/60"
      >
        <div className="mx-auto flex h-11 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <ul className="-ml-2 flex min-w-0 items-center overflow-x-auto [scrollbar-width:none] sm:-ml-3">
            {localNav.map((item) => {
              const active = item.match !== null && pathname === item.match;
              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-11 items-center px-2 text-[13px] font-medium tracking-[0.01em] transition-colors duration-150 sm:px-3",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover-fine:hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {unit.buk_url && (
            <a
              href={unit.buk_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBook("local-nav")}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[13px] font-semibold text-primary-foreground transition-[background-color,scale] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-brand-hover sm:hidden"
            >
              <Calendar className="h-3.5 w-3.5" />
              {t.header.bookShort}
            </a>
          )}
        </div>
      </nav>
    </header>
  );
}
