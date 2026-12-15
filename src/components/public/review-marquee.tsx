"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/** Cartões que entram na metade do loop: o bastante para cobrir um ecrã largo. */
const MIN_ITEMS_PER_LOOP = 8;
/** Segundos que cada cartão leva a passar: devagar o suficiente para se ler. */
const SECONDS_PER_ITEM = 8;

const subscribe = () => () => {};

/**
 * Fila de cartões em movimento contínuo.
 *
 * O servidor envia os cartões uma só vez. As repetições do loop são feitas
 * aqui, no browser, depois de montar: escritas no HTML pesariam dezenas de KB
 * por cada fila (cada cartão repetido até 16 vezes, no HTML e nos dados do
 * React). Antes de montar, a fila mostra-se parada, com os cartões reais.
 *
 * As repetições ficam escondidas dos leitores de ecrã e fora do Tab, mas
 * clicáveis: são a maior parte dos cartões que se veem. (`inert` tiraria
 * também o rato.) A pausa ao passar o rato e o movimento reduzido estão em
 * globals.css (`.review-marquee`).
 */
export function ReviewMarquee({
  count,
  direction,
  children,
}: {
  /** Quantos cartões vêm em `children`. */
  count: number;
  direction: "left" | "right";
  /** Os `<li>` dos cartões. */
  children: React.ReactNode;
}) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const ref = useRef<HTMLDivElement>(null);

  const reps = Math.ceil(MIN_ITEMS_PER_LOOP / Math.max(1, count));
  const copies = reps * 2 - 1;
  const animation = `${direction === "right" ? "marquee-reverse" : "marquee"} ${reps * count * SECONDS_PER_ITEM}s linear infinite`;

  useEffect(() => {
    if (!mounted) return;
    ref.current?.querySelectorAll<HTMLElement>(".marquee-copy a, .marquee-copy button").forEach((el) => {
      el.tabIndex = -1;
    });
  }, [mounted, copies]);

  return (
    <div className="review-marquee -mb-5">
      <div ref={ref} className="marquee-track flex w-max py-5" style={mounted && count > 0 ? { animation } : undefined}>
        <ul className="flex shrink-0">{children}</ul>
        {mounted &&
          Array.from({ length: copies }, (_, n) => (
            <ul key={n} aria-hidden="true" className="marquee-copy flex shrink-0">
              {children}
            </ul>
          ))}
      </div>
    </div>
  );
}
