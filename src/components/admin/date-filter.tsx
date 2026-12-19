"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CalendarRange, Check, X } from "lucide-react";
import { dayKey, PRESETS, shiftDayKey, type DateRange } from "@/lib/date-range";
import { tick } from "@/lib/gestures";
import { cn } from "@/lib/utils";

/**
 * Filtro de datas do painel.
 *
 * Um controlo segmentado à iOS: os quatro períodos do dia-a-dia mais um
 * "Período" que abre, por baixo, o intervalo personalizado. Antes as duas
 * datas e o botão "Aplicar" estavam sempre abertos — três campos vazios a
 * ocupar meio ecrã do telemóvel para uma coisa que se usa uma vez por mês, e
 * a segunda data saía pela direita do ecrã no iPhone.
 *
 * O estado continua no URL (partilhável, sobrevive ao refresh, o "voltar"
 * funciona) e o filtro é aplicado na consulta do servidor. O que mudou é a
 * resposta: o segmento desliza no instante do toque, antes de o servidor
 * responder, e uma barra fina diz que os números estão a chegar.
 */
export function DateFilter({
  range,
  basePath,
  keep = {},
  className,
}: {
  range: DateRange;
  basePath: string;
  /** Outros parâmetros do URL a preservar ao mudar de período (ex. `tipo`). */
  keep?: Record<string, string | undefined>;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const today = dayKey();

  const serverIndex = range.preset
    ? PRESETS.findIndex((p) => p.value === range.preset)
    : PRESETS.length;
  // Índice optimista: o segmento muda no toque, não quando a página chega.
  const [optimistic, setOptimistic] = useState<number | null>(null);
  const active = pending && optimistic !== null ? optimistic : serverIndex;
  const [customOpen, setCustomOpen] = useState(false);

  const [from, setFrom] = useState(range.fromKey);
  const [to, setTo] = useState(range.toKey);
  const invalid = from > to;

  const hrefFor = (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...keep, ...params })) {
      if (v) qs.set(k, v);
    }
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  function go(index: number, href: string) {
    setOptimistic(index);
    tick(4);
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  }

  function choosePreset(index: number) {
    const value = PRESETS[index].value;
    setCustomOpen(false);
    if (index === serverIndex && !pending) return;
    go(index, hrefFor({ dias: value === "30" ? undefined : value }));
  }

  function applyCustom(de: string, ate: string) {
    if (de > ate) return;
    setFrom(de);
    setTo(ate);
    setCustomOpen(false);
    go(PRESETS.length, hrefFor({ de, ate }));
  }

  // Atalhos do intervalo personalizado: são as perguntas concretas que
  // levam alguém a abrir o calendário.
  const monthStart = `${today.slice(0, 8)}01`;
  const prevMonthEnd = shiftDayKey(monthStart, -1);
  const prevMonthStart = `${prevMonthEnd.slice(0, 8)}01`;
  const quick = [
    { label: "Este mês", de: monthStart, ate: today },
    { label: "Mês passado", de: prevMonthStart, ate: prevMonthEnd },
    { label: "Este ano", de: `${today.slice(0, 4)}-01-01`, ate: today },
  ];

  const segments = [...PRESETS.map((p) => p.label), "Período"];

  return (
    <section aria-label="Filtrar por data" className={cn("mb-5", className)}>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        {/* Controlo segmentado. O "polegar" branco desliza em CSS no
         * compositor — continua fluido enquanto a página nova carrega. */}
        <div
          role="radiogroup"
          aria-label="Período"
          className="relative grid w-full grid-cols-5 rounded-[12px] bg-muted p-[3px] lg:w-[440px]"
        >
          <span
            aria-hidden
            className="absolute inset-y-[3px] left-[3px] rounded-[9px] bg-background shadow-[0_1px_2px_rgba(15,23,42,0.08),0_3px_10px_rgba(15,23,42,0.06)] transition-transform duration-[380ms] ease-drawer"
            style={{
              width: `calc((100% - 6px) / ${segments.length})`,
              transform: `translateX(${active * 100}%)`,
            }}
          />
          {segments.map((label, i) => {
            const isCustom = i === PRESETS.length;
            const selected = active === i;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-controls={isCustom ? "periodo-personalizado" : undefined}
                onClick={() =>
                  isCustom ? setCustomOpen((o) => !o) : choosePreset(i)
                }
                className={cn(
                  "relative z-10 flex h-9 items-center justify-center gap-1 rounded-[9px] text-[13px] font-medium",
                  "transition-[color,transform] duration-200 ease-out-strong active:scale-[0.95]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  selected ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {isCustom && <CalendarRange aria-hidden className="h-3.5 w-3.5" />}
                {label}
              </button>
            );
          })}
        </div>

        {/* Resumo do que se está a ver. Com um intervalo personalizado é aqui
         * que se lê qual, e se limpa. */}
        <div className="flex min-h-6 items-center gap-2 px-1 text-[12.5px] text-muted-foreground">
          <span className="tabular-nums">
            {formatKey(range.fromKey)} – {formatKey(range.toKey)}
          </span>
          <span aria-hidden>·</span>
          <span>
            {range.days} {range.days === 1 ? "dia" : "dias"}
          </span>
          {!range.preset && (
            <button
              type="button"
              onClick={() => choosePreset(PRESETS.findIndex((p) => p.value === "30"))}
              className="ml-1 inline-flex h-6 items-center gap-1 rounded-full bg-muted px-2 text-[11.5px] font-medium text-foreground transition-transform duration-150 ease-out-strong active:scale-[0.95]"
            >
              <X aria-hidden className="h-3 w-3" /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* Barra de progresso: o toque já respondeu, os números vêm a caminho. */}
      <div aria-hidden className="relative mt-2 h-0.5 overflow-hidden rounded-full">
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-1/3 rounded-full bg-brand transition-opacity duration-200",
            pending ? "animate-[loading-sweep_900ms_ease-in-out_infinite] opacity-100" : "opacity-0",
          )}
        />
      </div>

      {/* Intervalo personalizado: divulgação progressiva. Abre a partir do
       * segmento que o chamou, empurrando o conteúdo — não é um modal. A
       * altura anima com grid-rows 0fr → 1fr, sem medir nada em JS. */}
      <div
        id="periodo-personalizado"
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[380ms] ease-drawer",
          customOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
        inert={!customOpen}
      >
        <div className="min-h-0 overflow-hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyCustom(from, to);
            }}
            className="mt-2 rounded-2xl border border-border bg-bg-surface p-3 sm:p-4"
          >
            <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 no-scrollbar">
              {quick.map((q) => {
                const isCurrent = !range.preset && range.fromKey === q.de && range.toKey === q.ate;
                return (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => applyCustom(q.de, q.ate)}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium",
                      "transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.95]",
                      isCurrent
                        ? "bg-brand/15 text-brand"
                        : "bg-background text-foreground ring-1 ring-border",
                    )}
                  >
                    {isCurrent && <Check aria-hidden className="h-3 w-3" />}
                    {q.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <DateField id="range-de" label="De" value={from} max={today} onChange={setFrom} invalid={invalid} />
              <DateField id="range-ate" label="Até" value={to} max={today} onChange={setTo} invalid={invalid} />
            </div>

            {/* Validação animada: diz o problema no momento, ao lado dos
             * campos, em vez de devolver zero resultados sem explicação. */}
            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-200 ease-out-strong",
                invalid ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
              aria-live="polite"
            >
              <p className="flex min-h-0 items-center gap-1.5 overflow-hidden pt-2 text-[12px] font-medium text-destructive">
                <AlertCircle aria-hidden className="h-3.5 w-3.5 shrink-0" />
                {invalid ? "A data inicial tem de ser antes da final." : ""}
              </p>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13.5px] font-medium text-muted-foreground transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:bg-background"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={invalid}
                className="inline-flex h-10 flex-[2] items-center justify-center rounded-[10px] bg-brand text-[13.5px] font-semibold text-[#0e0a07] transition-[opacity,transform] duration-150 ease-out-strong active:scale-[0.97] disabled:opacity-40"
              >
                Ver período
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

const keyFmt = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-12-19" → "19/12" curto e legível ("19 dez."). */
function formatKey(key: string) {
  return keyFmt.format(new Date(`${key}T12:00:00Z`)).replace(".", "");
}

/**
 * Campo de data que cabe no ecrã.
 *
 * O `<input type="date">` do iOS tem largura mínima própria e ignorava a
 * grelha — a segunda data saía pela direita. `appearance-none` + `min-w-0`
 * devolvem-lhe a largura da coluna.
 */
function DateField({
  id,
  label,
  value,
  max,
  invalid,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: string;
  invalid: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1">
      <span className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {label}
      </span>
      <input
        id={id}
        type="date"
        required
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn(
          "block h-11 w-full min-w-0 appearance-none rounded-[10px] border bg-background px-3 text-[15px] tabular-nums",
          "transition-[border-color,box-shadow] duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          "[&::-webkit-date-and-time-value]:text-left",
          invalid ? "border-destructive/60" : "border-border",
        )}
      />
    </label>
  );
}
