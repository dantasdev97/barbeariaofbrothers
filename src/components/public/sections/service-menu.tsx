"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export type MenuTab = {
  id: string;
  label: string;
  items: { name: string; price: string; points: string | null }[];
};

type Props = {
  /** Prefixo dos ids, para duas listas poderem viver na mesma página. */
  id: string;
  unitId: string;
  bukUrl: string | null;
  tabs: MenuTab[];
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const tabClass =
  "inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-5 text-[16px] font-semibold tracking-[-0.01em]";

/**
 * Preçário por separadores.
 *
 * Os quatro painéis estão sempre no HTML (os inativos com `hidden`) — o Google
 * lê os preços todos, e trocar de separador não espera por rede nenhuma.
 *
 * A pílula preta que desliza entre separadores é uma segunda lista, igual à
 * primeira mas em negativo, recortada com `clip-path` à volta do separador
 * ativo. Ao mudar, anima-se o recorte: a cor do texto troca exatamente onde a
 * pílula passa, coisa que duas transições de cor separadas nunca acertam.
 */
export function ServiceMenu({ id, unitId, bukUrl, tabs }: Props) {
  const [active, setActive] = useState(0);
  // Só o toque anima o painel. Com as setas do teclado a troca é imediata:
  // quem navega assim passa por vários separadores seguidos.
  const [animate, setAnimate] = useState(false);
  const [clip, setClip] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const measure = () => {
      const tab = tabRefs.current[active];
      if (!list || !tab) return;
      const left = tab.offsetLeft;
      const right = list.offsetWidth - left - tab.offsetWidth;
      setClip(`inset(0 ${right}px 0 ${left}px round 999px)`);
    };
    measure();
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active]);

  function select(index: number, viaKeyboard: boolean) {
    setAnimate(!viaKeyboard);
    setActive(index);
    const tab = tabRefs.current[index];
    if (viaKeyboard) tab?.focus();
    tab?.scrollIntoView({ inline: "center", block: "nearest", behavior: viaKeyboard ? "auto" : "smooth" });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight" ? (active === last ? 0 : active + 1)
      : e.key === "ArrowLeft" ? (active === 0 ? last : active - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  }

  return (
    <div>
      <div className="no-scrollbar -mx-6 overflow-x-auto px-6 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        <div ref={listRef} role="tablist" onKeyDown={onKeyDown} className="relative flex w-max gap-2">
          {tabs.map((tab, i) => {
            const selected = i === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`${id}-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(i, false)}
                className={cn(
                  tabClass,
                  "transition-transform duration-150 ease-out-strong active:scale-[0.97]",
                  // Antes de medir (HTML do servidor) é o próprio botão que
                  // fica preto; depois disso quem pinta é a camada recortada.
                  selected && clip === null
                    ? "border-ink bg-ink text-white"
                    : "border-border bg-card text-foreground",
                )}
              >
                {tab.label}
                <span className="font-medium text-muted-foreground">{tab.items.length}</span>
              </button>
            );
          })}

          {clip !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex gap-2 transition-[clip-path] duration-300 ease-out-strong"
              style={{ clipPath: clip }}
            >
              {tabs.map((tab) => (
                <span key={tab.id} className={cn(tabClass, "border-ink bg-ink text-white")}>
                  {tab.label}
                  <span className="font-medium text-white/70">{tab.items.length}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="surface mt-5 overflow-hidden">
        {tabs.map((tab, i) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${id}-panel-${tab.id}`}
            aria-labelledby={`${id}-tab-${tab.id}`}
            hidden={i !== active}
            className={animate && i === active ? "animate-panel-in" : undefined}
          >
            <ul className="divide-y divide-border">
              {tab.items.map((item) => {
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-medium leading-snug tracking-[-0.01em]">
                        {item.name}
                      </span>
                      {item.points && (
                        <span className="mt-0.5 block text-[13.5px] font-semibold text-brand-ink">
                          {item.points}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[21px] font-bold tabular-nums tracking-[-0.03em]">
                      {item.price}
                    </span>
                  </>
                );
                return (
                  <li key={item.name}>
                    {bukUrl ? (
                      <a
                        href={bukUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent({
                            type: "booking_click",
                            unit_id: unitId,
                            meta: { source: "service-row", service: item.name },
                          })
                        }
                        className="flex min-h-[4.25rem] items-center gap-4 px-5 py-3.5 transition-colors duration-150 active:bg-bg-surface hover-fine:hover:bg-background sm:px-6"
                      >
                        {body}
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                      </a>
                    ) : (
                      <div className="flex min-h-[4.25rem] items-center gap-4 px-5 py-3.5 sm:px-6">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
