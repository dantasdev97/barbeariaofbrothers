"use client";

import { useState } from "react";
import {
  SearchField,
  useQueryNavigation,
} from "@/components/admin/search-field";
import { shortUnitName } from "@/lib/event-labels";
import { cn } from "@/lib/utils";

type UnitOption = { id: string; name: string };

/**
 * Busca e filtro de unidade da lista de clientes.
 *
 * Era um formulário com um botão "Buscar" laranja: escrever o nome, tirar a
 * mão do teclado, tocar no botão. Agora procura sozinho enquanto se escreve
 * e o filtro de unidade aplica-se ao ser mudado — o botão deixou de ter o que
 * fazer. O `<form method="get">` fica de pé por baixo, para o Enter continuar
 * a funcionar mesmo sem JavaScript.
 */
export function ClientsFilters({
  q,
  unit,
  units,
}: {
  q: string;
  unit: string;
  units: UnitOption[];
}) {
  const { go, pending } = useQueryNavigation("/admin/clientes");
  const [term, setTerm] = useState(q);
  const [unitId, setUnitId] = useState(unit);

  // A página volta sempre à primeira ao mudar de filtro: estar na página 3 de
  // "todos" e passar a "Of Brothers 2" dava uma lista vazia com paginação.
  function search(nextTerm: string, nextUnit: string, debounce: boolean) {
    go({ q: nextTerm, unit: nextUnit }, { debounce });
  }

  return (
    <form
      action="/admin/clientes"
      method="get"
      role="search"
      aria-label="Procurar clientes"
      className="mb-4 flex flex-wrap items-center gap-2"
    >
      <SearchField
        id="clientes-q"
        label="Buscar por nome, telefone ou email"
        placeholder="Buscar por nome, telefone ou email…"
        value={term}
        pending={pending}
        onValueChange={(value) => {
          setTerm(value);
          search(value, unitId, true);
        }}
        onClear={() => {
          setTerm("");
          search("", unitId, false);
        }}
        className="min-w-[220px] flex-1"
      />

      {/* Unidades em botões e não num `<select>`: são duas ou três, cabem
       * numa linha e a escolhida vê-se sem abrir nada. Um toque filtra. */}
      {units.length > 1 && (
        <div
          role="radiogroup"
          aria-label="Filtrar por unidade"
          className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:w-auto sm:px-0"
        >
          <input type="hidden" name="unit" value={unitId} />
          {[{ id: "", name: "Todas" }, ...units].map((u) => {
            const active = u.id === unitId;
            return (
              <button
                key={u.id || "todas"}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  if (active) return;
                  setUnitId(u.id);
                  search(term, u.id, false);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium",
                  "transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.95]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  active
                    ? "bg-foreground text-background"
                    : "bg-bg-surface text-muted-foreground ring-1 ring-border hover-fine:hover:text-foreground",
                )}
              >
                {shortUnitName(u.name)}
              </button>
            );
          })}
        </div>
      )}
    </form>
  );
}
