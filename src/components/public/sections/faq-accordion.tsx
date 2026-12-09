"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/seo";
import { cn } from "@/lib/utils";

/**
 * Perguntas em acordeão.
 *
 * As respostas estão todas no HTML, abertas ou não. A altura anima com
 * `grid-template-rows: 0fr → 1fr`, que não precisa de medir nada em JS e
 * acompanha o texto se a largura mudar. O "+" roda 45° e passa a "×" — é o
 * mesmo ícone, por isso o olho segue-o em vez de ver dois a trocar.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="surface overflow-hidden rounded-[1.5rem]">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-button-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-[4.25rem] w-full items-center justify-between gap-4 px-5 py-4 text-left text-[17px] font-semibold leading-snug tracking-[-0.015em] sm:px-6"
              >
                {item.q}
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-300 ease-out-strong",
                    isOpen ? "rotate-45 bg-brand text-ink" : "bg-bg-surface text-foreground",
                  )}
                >
                  <Plus className="h-[18px] w-[18px]" strokeWidth={2.25} />
                </span>
              </button>
            </h3>
            <div
              id={`faq-panel-${i}`}
              role="region"
              aria-labelledby={`faq-button-${i}`}
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-out-strong",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden" inert={!isOpen}>
                <p
                  className={cn(
                    "px-5 pb-5 pr-14 text-[16px] leading-relaxed text-muted-foreground transition-opacity duration-300 sm:px-6",
                    isOpen ? "opacity-100" : "opacity-0",
                  )}
                >
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
