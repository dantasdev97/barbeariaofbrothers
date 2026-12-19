"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion, tick } from "@/lib/gestures";
import { isNavActive, NAV, tabNav, visibleNav, type NavItem } from "@/components/admin/nav-items";
import { MoreMenu } from "@/components/admin/more-menu";

const OPERACAO = "/admin/operacao";
const SCAN = "/admin/operacao/scan";
const MENU_ID = "admin-more";

/** Tocar no separador onde já se está leva ao topo, como no iOS. */
function scrollTopIfActive(active: boolean) {
  return (e: React.MouseEvent) => {
    if (!active) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
}

/**
 * Barra de navegação do admin no telemóvel (no desktop é a sidebar).
 *
 * [ separadores ] [ QR ] [ separadores · Mais ]
 *
 * O botão do meio abre o scanner: é o gesto que mais se repete ao balcão, por
 * isso é o maior, o único colorido e o único que se mexe. A Operação (procurar
 * cliente, validar cupão) passa para o "Mais" — exceto para o barbeiro, que
 * fica com ela como separador, porque é a única página que tem.
 *
 * O indicador do separador activo desliza com `transform` em CSS: a barra anima
 * precisamente quando a página nova está a carregar, que é quando animação em
 * JS perde frames.
 */
export function MobileTabBar({ role, email }: { role: string; email: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const canScan = visibleNav(role).some((i) => i.href === OPERACAO);
  let sideTabs = tabNav(role).filter((i) => i.href !== OPERACAO);
  if (sideTabs.length === 0) sideTabs = NAV.filter((i) => i.href === OPERACAO && canScan);
  const moreItems = visibleNav(role).filter((i) => !sideTabs.includes(i));

  const split = Math.ceil(sideTabs.length / 2);
  const left = sideTabs.slice(0, split);
  const right = sideTabs.slice(split);

  // Ordem dos lugares, para o indicador deslizante.
  type Slot = { kind: "tab"; item: NavItem } | { kind: "scan" } | { kind: "more" };
  const slots: Slot[] = [
    ...left.map((item) => ({ kind: "tab" as const, item })),
    ...(canScan ? [{ kind: "scan" as const }] : []),
    ...right.map((item) => ({ kind: "tab" as const, item })),
    { kind: "more" as const },
  ];

  const scanActive = pathname === SCAN;
  const moreActive = moreItems.some((i) => isNavActive(i, pathname)) && !scanActive;
  const activeIndex = slots.findIndex((s) =>
    s.kind === "tab" ? isNavActive(s.item, pathname) && !scanActive : s.kind === "more" ? moreActive || menuOpen : false,
  );
  const indicatorIndex = menuOpen ? slots.length - 1 : activeIndex;

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden print:hidden"
        aria-label="Navegação principal"
      >
        <div className="relative flex items-stretch">
          {indicatorIndex >= 0 && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 transition-transform duration-[260ms] ease-out-strong"
              style={{
                width: `${100 / slots.length}%`,
                transform: `translateX(${indicatorIndex * 100}%)`,
              }}
            >
              <div className="absolute inset-x-0 top-0 mx-auto h-0.5 w-10 rounded-full bg-brand" />
              <div className="absolute inset-x-0 top-0 mx-auto h-8 w-16 rounded-full bg-brand/12 blur-xl" />
            </div>
          )}

          {slots.map((slot) => {
            if (slot.kind === "scan") {
              return <ScanTab key="scan" active={scanActive} onNavigate={closeMenu} />;
            }
            if (slot.kind === "more") {
              const on = moreActive || menuOpen;
              return (
                <button
                  key="more"
                  ref={moreRef}
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="dialog"
                  aria-expanded={menuOpen}
                  aria-controls={MENU_ID}
                  className={cn(
                    "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 py-2",
                    "transition-[transform,color] duration-150 ease-out-strong active:scale-[0.92]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50",
                    on ? "text-brand" : "text-muted-foreground",
                  )}
                >
                  {/* Os três pontos rodam e dão lugar ao X: o mesmo botão abre e fecha. */}
                  <span aria-hidden className="relative h-[22px] w-[22px]">
                    <Ellipsis
                      className={cn(
                        "absolute inset-0 h-[22px] w-[22px] transition-[transform,opacity] duration-200 ease-out-strong",
                        menuOpen ? "rotate-90 scale-50 opacity-0" : "opacity-100",
                      )}
                    />
                    <X
                      className={cn(
                        "absolute inset-0 h-[22px] w-[22px] transition-[transform,opacity] duration-200 ease-out-strong",
                        menuOpen ? "opacity-100" : "-rotate-90 scale-50 opacity-0",
                      )}
                    />
                  </span>
                  <span className="truncate text-[10px] font-medium leading-none">Mais</span>
                </button>
              );
            }
            const { item } = slot;
            const { href, label, icon: Icon } = item;
            const active = isNavActive(item, pathname) && !scanActive;
            return (
              <Link
                key={href}
                href={href}
                onClick={(e) => {
                  closeMenu();
                  scrollTopIfActive(active)(e);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 py-2",
                  "transition-[transform,color] duration-150 ease-out-strong active:scale-[0.92]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50",
                  active && !menuOpen ? "text-brand" : "text-muted-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-[22px] w-[22px] transition-transform duration-[260ms] ease-out-strong",
                    active && !menuOpen && "scale-110",
                  )}
                />
                {/* Peso fixo: alternar para semibold mudava a largura do label e
                 * provocava um salto a cada navegação. */}
                <span className="truncate text-[10px] font-medium leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <MoreMenu
        id={MENU_ID}
        open={menuOpen}
        onClose={closeMenu}
        items={moreItems}
        email={email}
        role={role}
        returnFocusRef={moreRef}
      />
    </>
  );
}

/**
 * Botão central: abre o scanner. Levantado acima da barra, laranja, com uma
 * mira e um feixe que varre o QR (diz "câmara" antes de se ler o texto). Ao
 * carregar a página manda três ondas e para — chama a atenção sem ficar a
 * pulsar para sempre. Ao premir afunda e volta com um ligeiro ressalto.
 */
function ScanTab({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  return (
    <div className="relative flex min-h-14 flex-1 flex-col items-center justify-end pb-2.5">
      <Link
        href={SCAN}
        onPointerDown={() => tick(10)}
        onClick={onNavigate}
        aria-label="Escanear cartão do cliente"
        aria-current={active ? "page" : undefined}
        className={cn(
          "tab-scan group relative -mt-7 mb-1 flex h-[58px] w-[58px] items-center justify-center rounded-full text-[#0e0a07]",
          "transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-[0.88] active:duration-100",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40",
          active && "tab-scan-active",
        )}
      >
        <span aria-hidden className="tab-scan-halo" />
        <span aria-hidden className="relative flex h-9 w-9 items-center justify-center overflow-hidden">
          <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
            <path d="M4 12V7a3 3 0 0 1 3-3h5M28 4h5a3 3 0 0 1 3 3v5M36 28v5a3 3 0 0 1-3 3h-5M12 36H7a3 3 0 0 1-3-3v-5" />
            <g fill="currentColor" stroke="none">
              <rect x="11" y="11" width="7" height="7" rx="1.5" />
              <rect x="22" y="11" width="7" height="7" rx="1.5" />
              <rect x="11" y="22" width="7" height="7" rx="1.5" />
              <rect x="23" y="23" width="2.6" height="2.6" rx="0.6" />
              <rect x="26.4" y="26.4" width="2.6" height="2.6" rx="0.6" />
            </g>
          </svg>
          <span className="scan-glyph-beam absolute inset-x-1 top-1/2 h-[2px] rounded-full bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.8)]" />
        </span>
      </Link>
      <span
        aria-hidden
        className={cn("text-[10px] font-medium leading-none", active ? "text-brand" : "text-foreground/80")}
      >
        Escanear
      </span>
    </div>
  );
}
