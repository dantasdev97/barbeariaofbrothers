"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = React.ComponentProps<"div"> & {
  /** Posição na cascata: cada passo atrasa 60ms. */
  index?: number;
};

/**
 * Revela o conteúdo quando entra no ecrã.
 *
 * O HTML sai do servidor sempre visível. Só depois de montado, e só se o
 * elemento estiver abaixo da dobra, é que fica escondido à espera — por isso
 * não há salto no que já se vê, e sem JavaScript (ou para o Google) não há
 * nada escondido.
 *
 * O estado vive num atributo e não em `useState`: revelar vinte blocos não
 * precisa de vinte renders.
 */
export function Reveal({ index = 0, className, style, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    el.dataset.reveal = "pending";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          delete el.dataset.reveal;
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("reveal", className)}
      style={index ? ({ ...style, "--i": index } as React.CSSProperties) : style}
      {...rest}
    >
      {children}
    </div>
  );
}
