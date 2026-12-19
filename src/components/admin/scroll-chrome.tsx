"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/gestures";

function toTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * O que acompanha o scroll do admin, já que não há barra de topo no telemóvel:
 *
 * - Faixa da barra de estado: no atalho do ecrã principal a página corre por
 *   baixo do relógio; um vidro fosco com a altura da barra de estado mantém-no
 *   legível. Fora do atalho essa altura é zero e não existe.
 * - Título compacto: quando o título grande da página sai do ecrã, aparece um
 *   pequeno ao centro, como no iOS. Diz onde se está e tocar nele volta ao topo
 *   (o mesmo gesto que tocar na barra de estado do iPhone).
 * - Botão "voltar ao topo": aparece depois de uma página e meia de scroll, ao
 *   alcance do polegar, por cima da tab bar.
 */
export function ScrollChrome() {
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);
  const [far, setFar] = useState(false);
  const [title, setTitle] = useState("");

  useEffect(() => {
    let raf = 0;
    let wasCompact = false;
    const read = () => {
      raf = 0;
      const y = window.scrollY;
      const isCompact = y > 72;
      // O título vem do próprio `h1` da página — "Escanear cartão", o nome do
      // cliente… — e só é lido no momento em que a barra aparece.
      if (isCompact && !wasCompact) {
        setTitle(document.querySelector("main h1")?.textContent?.trim() ?? "");
      }
      wasCompact = isCompact;
      setCompact(isCompact);
      setFar(y > window.innerHeight * 1.5);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    raf = requestAnimationFrame(read);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 md:hidden print:hidden">
        <div className="h-[env(safe-area-inset-top)] bg-background/80 backdrop-blur-xl backdrop-saturate-150" />
        <button
          type="button"
          onClick={toTop}
          tabIndex={compact ? 0 : -1}
          aria-hidden={!compact}
          aria-label={title ? `${title} — voltar ao topo` : "Voltar ao topo"}
          className={cn(
            "flex h-11 w-full items-center justify-center border-b border-border/60 bg-background/80 px-14 backdrop-blur-xl backdrop-saturate-150",
            "transition-[opacity,transform] duration-200 ease-out-strong",
            compact ? "pointer-events-auto translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
          )}
        >
          <span className="truncate font-heading text-[15px] font-semibold">{title}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={toTop}
        tabIndex={far ? 0 : -1}
        aria-hidden={!far}
        aria-label="Voltar ao topo"
        className={cn(
          "fixed right-4 z-30 flex h-11 w-11 print:hidden items-center justify-center rounded-full border border-border/70 bg-bg-surface/90 text-foreground shadow-lg shadow-black/10 backdrop-blur-xl",
          "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:right-6 md:bottom-6",
          "transition-[opacity,transform] duration-200 ease-out-strong active:scale-90",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
          far ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-90 opacity-0",
        )}
      >
        <ArrowUp className="h-[18px] w-[18px]" />
      </button>
    </>
  );
}
