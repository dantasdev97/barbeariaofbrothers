"use client";

import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import {
  prefersReducedMotion,
  project,
  rubberband,
  tick,
  VelocityTracker,
} from "@/lib/gestures";
import { cn } from "@/lib/utils";

/** Largura da acção revelada (px). */
const ACTION = 88;
const SLOP = 8;
const SPRING = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * Linha que desliza para a esquerda e revela "Eliminar", como no Mail do iOS.
 *
 * - a linha segue o dedo 1:1; para lá da acção resiste (rubber-band);
 * - ao largar, decide pela velocidade projectada — um flick curto abre;
 * - um arrasto nunca conta como toque: o link por baixo não abre por engano;
 * - o botão revelado só pede a confirmação; eliminar continua a passar pelo
 *   diálogo, porque não se desfaz.
 *
 * No desktop (rato) não há gesto: o botão de eliminar da própria linha chega.
 */
export function SwipeRow({
  children,
  onAction,
  actionLabel = "Eliminar",
  enabled = true,
  peek = false,
  className,
}: {
  children: React.ReactNode;
  onAction: () => void;
  actionLabel?: string;
  enabled?: boolean;
  /**
   * Mostra o gesto uma vez: a linha espreita para a esquerda e volta. É a
   * orientação contextual da primeira utilização — sem ela, ninguém
   * descobre que a lista desliza.
   */
  peek?: boolean;
  className?: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);

  useEffect(() => {
    const row = rowRef.current;
    const content = contentRef.current;
    if (!enabled || !row || !content) return;

    let tracking = false;
    let locked = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let base = 0;
    let x = 0;
    const velocity = new VelocityTracker();

    const setX = (value: number, animate: boolean) => {
      x = value;
      content.style.transition = animate ? `transform 420ms ${SPRING}` : "none";
      content.style.transform = value ? `translate3d(${value}px,0,0)` : "";
      openRef.current = value !== 0;
    };

    const onDown = (e: PointerEvent) => {
      // Um toque novo começa sempre limpo, venha de onde vier.
      moved = false;
      if (e.pointerType === "mouse") return;
      tracking = true;
      locked = false;
      startX = e.clientX;
      startY = e.clientY;
      base = openRef.current ? -ACTION : 0;
      velocity.reset();
      velocity.add(base);
    };

    const onMove = (e: PointerEvent) => {
      if (!tracking) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!locked) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) < SLOP) return;
        locked = true;
        moved = true;
        row.setPointerCapture(e.pointerId);
      }
      let next = base + dx;
      // Para a direita de 0 e para lá da largura total: resistência.
      if (next > 0) next = rubberband(next, row.offsetWidth);
      else if (next < -ACTION * 2.2) {
        next = -ACTION * 2.2 + rubberband(next + ACTION * 2.2, row.offsetWidth);
      }
      velocity.add(next);
      setX(next, false);
    };

    const onUp = () => {
      if (!tracking) return;
      tracking = false;
      if (!locked) return;
      const projected = x + project(velocity.velocity(), 0.99);
      const open = projected < -ACTION / 2;
      if (open && !openRef.current) tick(6);
      setX(open ? -ACTION : 0, true);
    };

    // Um arrasto não é um toque: o clique que o browser gera no fim do
    // gesto é engolido antes de chegar ao link.
    const onClickCapture = (e: MouseEvent) => {
      const onAction = !!(e.target as Element).closest("[data-swipe-action]");
      if (moved && !onAction) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      } else if (openRef.current && !onAction) {
        // Linha aberta: tocar nela fecha-a, não navega.
        e.preventDefault();
        e.stopPropagation();
        setX(0, true);
      }
    };

    // Tocar fora fecha a linha aberta.
    const onOutside = (e: PointerEvent) => {
      if (openRef.current && !row.contains(e.target as Node)) setX(0, true);
    };

    row.addEventListener("pointerdown", onDown);
    row.addEventListener("pointermove", onMove);
    row.addEventListener("pointerup", onUp);
    row.addEventListener("pointercancel", onUp);
    row.addEventListener("click", onClickCapture, true);
    document.addEventListener("pointerdown", onOutside);
    return () => {
      row.removeEventListener("pointerdown", onDown);
      row.removeEventListener("pointermove", onMove);
      row.removeEventListener("pointerup", onUp);
      row.removeEventListener("pointercancel", onUp);
      row.removeEventListener("click", onClickCapture, true);
      document.removeEventListener("pointerdown", onOutside);
    };
  }, [enabled]);

  useEffect(() => {
    const content = contentRef.current;
    if (!peek || !enabled || !content || prefersReducedMotion()) return;
    const id = window.setTimeout(() => {
      content.animate(
        [
          { transform: "translateX(0)" },
          { transform: `translateX(-${ACTION * 0.7}px)`, offset: 0.4 },
          { transform: `translateX(-${ACTION * 0.7}px)`, offset: 0.6 },
          { transform: "translateX(0)" },
        ],
        { duration: 1400, easing: SPRING },
      );
    }, 700);
    return () => window.clearTimeout(id);
  }, [peek, enabled]);

  return (
    <div ref={rowRef} className={cn("relative touch-pan-y overflow-hidden", className)}>
      {enabled && (
        <button
          type="button"
          data-swipe-action
          tabIndex={-1}
          aria-hidden
          onClick={() => {
            const content = contentRef.current;
            if (content) {
              content.style.transition = `transform 420ms ${SPRING}`;
              content.style.transform = "";
            }
            openRef.current = false;
            onAction();
          }}
          className="absolute inset-y-0 right-0 flex w-[88px] flex-col items-center justify-center gap-1 bg-destructive text-[12px] font-semibold text-white"
        >
          <Trash2 className="h-[18px] w-[18px]" />
          {actionLabel}
        </button>
      )}
      <div ref={contentRef} className="relative bg-bg-surface will-change-transform">
        {children}
      </div>
    </div>
  );
}
