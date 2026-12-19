"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import {
  prefersReducedMotion,
  project,
  rubberband,
  runsAsApp,
  tick,
  VelocityTracker,
} from "@/lib/gestures";
import { cn } from "@/lib/utils";

/** Zona da borda esquerda onde o gesto pode começar (px). */
const EDGE = 28;
/** Movimento mínimo antes de decidir se é horizontal ou scroll (px). */
const SLOP = 10;
/** Fracção da largura que, projectada, decide voltar. */
const COMMIT_RATIO = 0.4;

const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * Para onde vai o "voltar" quando não há histórico (app aberta directamente
 * numa ficha, por exemplo). `null` = o gesto fica desligado.
 */
function parentOf(pathname: string): string | null {
  const segs = pathname.split("/").filter(Boolean);
  if (segs.length <= 2) return null; // /admin ou /admin/clientes: raiz de separador
  // `/admin/operacao/cliente/[handle]` não tem página intermédia.
  if (segs[1] === "operacao") return "/admin/operacao";
  return `/${segs.slice(0, -1).join("/")}`;
}

function canGoBack(): boolean {
  const nav = (window as unknown as { navigation?: { canGoBack?: boolean } })
    .navigation;
  if (nav && typeof nav.canGoBack === "boolean") return nav.canGoBack;
  return window.history.length > 1;
}

/**
 * Voltar com o dedo a partir da borda esquerda, como no iOS.
 *
 * Num atalho do ecrã principal (PWA) o iPhone não tem botão nem gesto de
 * voltar — quem abria uma ficha ficava a depender do "← Voltar" no topo.
 * Isto devolve o gesto do sistema:
 *
 * - a página acompanha o dedo 1:1, desde onde foi agarrada;
 * - ao largar, projecta-se a velocidade (um flick curto também volta);
 * - abaixo do limite, regressa ao sítio a partir de onde está — nunca salta;
 * - o ecrã anterior entra da esquerda, o mesmo caminho por onde saiu.
 *
 * Tudo em `transform` aplicado à mão, fora do ciclo do React.
 */
export function SwipeBack({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // A página anterior pode diferir só na query (`?page=2`): conta como chegada.
  const location = `${pathname}?${useSearchParams().toString()}`;
  const pageRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const committing = useRef(false);
  const [enabled, setEnabled] = useState(false);

  // Só como app — ver `runsAsApp`. Decide-se depois de montar: o servidor
  // não sabe como a página foi aberta.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só existe no cliente
    setEnabled(runsAsApp() && window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Chegou a página anterior: limpa o transform sem transição e deixa-a
  // entrar da esquerda, o lado de onde o utilizador a puxou.
  useEffect(() => {
    if (!committing.current) return;
    committing.current = false;
    const page = pageRef.current;
    if (!page) return;
    page.style.transition = "none";
    page.style.transform = "";
    page.style.boxShadow = "";
    hide(hintRef.current);
    if (!prefersReducedMotion()) {
      page.animate(
        [
          { transform: "translateX(-28%)", opacity: 0.6 },
          { transform: "translateX(0)", opacity: 1 },
        ],
        { duration: 340, easing: EASE_DRAWER },
      );
    }
  }, [location]);

  useEffect(() => {
    if (!enabled) return;
    const page = pageRef.current;
    if (!page) return;

    let tracking = false;
    let locked = false;
    let startX = 0;
    let startY = 0;
    let x = 0;
    let armed = false;
    const velocity = new VelocityTracker();

    const target = () => {
      if (canGoBack()) return "back" as const;
      return parentOf(window.location.pathname);
    };

    const onStart = (e: TouchEvent) => {
      if (committing.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX > EDGE) return;
      if (!target()) return;
      tracking = true;
      locked = false;
      armed = false;
      startX = t.clientX;
      startY = t.clientY;
      x = 0;
      velocity.reset();
      velocity.add(0);
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!locked) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
          tracking = false; // é scroll vertical: o gesto desiste
          return;
        }
        if (dx < SLOP) return;
        locked = true;
        page.style.transition = "none";
        page.style.willChange = "transform";
        page.style.boxShadow = "-12px 0 32px -8px rgba(15, 23, 42, 0.18)";
      }

      // A partir daqui o dedo é do gesto, não do scroll.
      e.preventDefault();
      const width = window.innerWidth;
      x = dx < 0 ? rubberband(dx, width) : dx - SLOP;
      velocity.add(x);
      page.style.transform = `translate3d(${x}px,0,0)`;

      const progress = Math.min(1, Math.max(0, x / (width * COMMIT_RATIO)));
      const nowArmed = progress >= 1;
      if (nowArmed !== armed) {
        armed = nowArmed;
        if (armed) tick(6);
      }
      show(hintRef.current, progress, armed);
    };

    const onEnd = () => {
      if (!tracking) return;
      tracking = false;
      if (!locked) return;

      const width = window.innerWidth;
      const v = velocity.velocity();
      // Decide pela projecção e pelo sentido do movimento: um dedo que já
      // vinha a recuar não volta, mesmo que tenha passado o limite.
      const projected = x + project(v);
      const commit = projected > width * COMMIT_RATIO && v > -300;

      page.style.willChange = "";
      if (commit) {
        const dest = target();
        if (!dest) return settle();
        committing.current = true;
        // A saída herda a velocidade do dedo: rápido se veio rápido.
        const remaining = Math.max(1, width - x);
        const duration = Math.max(160, Math.min(320, (remaining / Math.max(v, 1)) * 1000));
        page.style.transition = `transform ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
        page.style.transform = `translate3d(${width}px,0,0)`;
        hide(hintRef.current);
        window.setTimeout(() => {
          if (dest === "back") router.back();
          else router.push(dest);
        }, duration * 0.6);
        // Rede de segurança: se a navegação não acontecer, a página não pode
        // ficar fora do ecrã.
        window.setTimeout(() => {
          if (committing.current) {
            committing.current = false;
            settle();
          }
        }, 4000);
      } else {
        settle();
      }
    };

    // Regressa a partir de onde está — o CSS transition parte do valor
    // actual, por isso não há salto.
    function settle() {
      page!.style.transition = `transform 380ms ${EASE_DRAWER}, box-shadow 380ms ${EASE_DRAWER}`;
      page!.style.transform = "translate3d(0,0,0)";
      page!.style.boxShadow = "";
      hide(hintRef.current);
      window.setTimeout(() => {
        // `transform: none` e não translate(0): um transform, mesmo nulo,
        // prende os `position: fixed` da página (overlays do scanner).
        if (!committing.current) {
          page!.style.transform = "";
          page!.style.transition = "";
        }
      }, 400);
    }

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled, router]);

  return (
    <>
      <main ref={pageRef} className={className}>
        {children}
      </main>
      {enabled && (
        <div
          ref={hintRef}
          aria-hidden
          className={cn(
            "pointer-events-none fixed left-2 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full",
            "border border-border bg-bg-surface/90 text-muted-foreground shadow-premium backdrop-blur-xl",
            "opacity-0 transition-[background-color,color] duration-150",
            "data-[armed=true]:border-brand data-[armed=true]:bg-brand data-[armed=true]:text-[#0e0a07]",
          )}
        >
          <ChevronLeft className="h-5 w-5" />
        </div>
      )}
    </>
  );
}

function show(el: HTMLDivElement | null, progress: number, armed: boolean) {
  if (!el) return;
  el.dataset.armed = String(armed);
  el.style.opacity = String(Math.min(1, progress * 1.4));
  // Cresce na direcção do gesto — telegrafa para onde vai.
  el.style.transform = `translate3d(${progress * 12}px,-50%,0) scale(${0.6 + progress * 0.4})`;
}

function hide(el: HTMLDivElement | null) {
  if (!el) return;
  el.dataset.armed = "false";
  el.style.opacity = "0";
  el.style.transform = "";
}
