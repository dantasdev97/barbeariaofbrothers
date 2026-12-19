"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNavActive, ROLE_LABEL, type NavItem } from "@/components/admin/nav-items";
import { useLogout } from "@/components/admin/use-logout";

/** `gerencia@ofbrothers.pt` → `GE`. Sem nome no perfil, o email é o que há. */
function initials(email: string): string {
  const name = email.split("@")[0] ?? "";
  const parts = name.split(/[._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return letters.toUpperCase() || "?";
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Menu "Mais": cresce a partir do botão que o abriu (canto inferior direito),
 * como os menus do iOS, em vez de entrar por um lado que nada tem a ver com o
 * toque. Tem o resto das páginas, o perfil e Sair.
 *
 * Acessível: é um diálogo modal — o foco entra no primeiro destino, fica preso
 * lá dentro (Tab e Shift+Tab dão a volta), Escape fecha, e ao fechar volta ao
 * botão "Mais". Fechado, fica `inert`: fora do teclado e dos leitores de ecrã.
 */
export function MoreMenu({
  id,
  open,
  onClose,
  items,
  email,
  role,
  returnFocusRef,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  items: NavItem[];
  email: string;
  role: string;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const { logout, pending } = useLogout();

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const returnTo = returnFocusRef.current;
    // Depois do primeiro frame: o painel ainda está `inert` no commit.
    const raf = requestAnimationFrame(() => {
      panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const nodes = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      returnTo?.focus({ preventScroll: true });
    };
  }, [open, onClose, returnFocusRef]);

  const roleLabel = ROLE_LABEL[role] ?? role;

  return (
    <div
      // Abaixo da tab bar (z-40): o botão "Mais", agora um X, continua à
      // vista e é ele que fecha — o menu fica ligado ao sítio de onde saiu.
      className={cn("fixed inset-0 z-[35] md:hidden print:hidden", open ? "visible" : "invisible delay-200")}
      inert={!open}
    >
      {/* Fundo: escurece pouco — o menu é uma escolha rápida, não uma tarefa. */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity ease-out-strong",
          open ? "opacity-100 duration-300" : "opacity-0 duration-200",
        )}
      />

      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className={cn(
          "absolute right-3 left-3 ml-auto flex max-w-sm origin-bottom-right flex-col overflow-hidden",
          // Acima do botão do meio, que sobe 1,75rem para lá da barra.
          "bottom-[calc(5.75rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-7.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))]",
          "rounded-2xl border border-border/70 bg-bg-surface/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] backdrop-blur-xl",
          "transition-[transform,opacity] will-change-transform",
          // Abre com a curva de gaveta; fecha mais depressa — já se decidiu.
          open
            ? "translate-y-0 scale-100 opacity-100 duration-[320ms] ease-drawer"
            : "translate-y-2 scale-[0.92] opacity-0 duration-150 ease-out-strong",
        )}
      >
        <h2 id={`${id}-title`} className="sr-only">
          Mais opções
        </h2>

        {/* Perfil */}
        <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 font-heading text-sm font-bold text-brand"
          >
            {initials(email)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{email}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{roleLabel}</span>
          </span>
        </div>

        {/* Páginas */}
        {items.length > 0 && (
          <nav aria-label="Outras páginas" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
            <ul>
              {items.map((item, i) => {
                const { href, label, hint, icon: Icon } = item;
                const active = isNavActive(item, pathname);
                return (
                  <li
                    key={href}
                    // Entrada em cascata curta: lê-se como uma lista a
                    // desdobrar-se do botão, não como um bloco a aparecer.
                    className={cn(
                      "transition-[transform,opacity] duration-300 ease-out-strong",
                      open ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
                    )}
                    style={{ transitionDelay: open ? `${40 + i * 22}ms` : "0ms" }}
                  >
                    <Link
                      href={href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-lg px-2.5 py-2",
                        "transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.98] active:bg-muted",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
                        active ? "bg-brand/10" : "hover-fine:hover:bg-muted/70",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          active ? "bg-brand text-primary-foreground" : "bg-muted text-foreground/70",
                        )}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[15px] font-medium leading-tight", active && "text-brand")}>
                          {label}
                        </span>
                        {hint && (
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{hint}</span>
                        )}
                      </span>
                      {active ? (
                        <span className="text-[11px] font-medium text-brand">Aqui</span>
                      ) : (
                        <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {/* Sair: separado e em vermelho, longe das páginas, para não se tocar sem querer. */}
        <div className="border-t border-border/70 p-1.5">
          <button
            type="button"
            onClick={logout}
            disabled={pending}
            className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-red-600 transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.98] active:bg-red-500/10 hover-fine:hover:bg-red-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-60"
          >
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
              {pending ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <LogOut className="h-[18px] w-[18px]" />}
            </span>
            <span className="text-[15px] font-medium">{pending ? "A sair…" : "Sair"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
