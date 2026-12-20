"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Settings2 } from "lucide-react";
import { ArtIcon, rewardArt, serviceArt, type Art } from "@/components/cliente/reward-art";
import type { HistoryEntry, HistoryKind } from "@/lib/loyalty/history";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * O extracto do cartão.
 *
 * - **Agrupado por mês**, com o saldo do mês no cabeçalho ("+48 pts"): é
 *   assim que uma pessoa procura no seu histórico ("foi em agosto").
 * - **Filtro segmentado** (Tudo · Ganhos · Trocas), como numa app de banco.
 * - Cada linha leva a ilustração do que aconteceu (corte, barba, boné…) em
 *   vez de um ícone igual para todos.
 * - **Ver mais**: 10 de cada vez em vez de cinquenta linhas.
 */

const KIND_LABEL: Record<HistoryKind, string> = {
  earn: "Ganho",
  bonus: "Bónus",
  redeem: "Troca",
  adjust: "Ajuste",
};

function artFor(e: HistoryEntry): Art | null {
  if (e.kind === "earn") return serviceArt(e.label);
  if (e.kind === "redeem") return rewardArt(e.label, "gift");
  if (e.kind === "bonus") return /instagram/i.test(e.label) ? "instagram" : "sparkle";
  return null;
}

type Filter = "all" | "earn" | "redeem";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tudo" },
  { id: "earn", label: "Ganhos" },
  { id: "redeem", label: "Trocas" },
];

const PAGE = 10;

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

export function LoyaltyHistory({
  entries,
  emptyText = "Ainda sem movimentos.",
  showUnit = false,
  className,
}: {
  entries: HistoryEntry[];
  emptyText?: string;
  /** Mostrar a unidade em cada linha. Só interessa a quem usa as duas casas. */
  showUnit?: boolean;
  className?: string;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [visible, setVisible] = useState(PAGE);

  const filtered = useMemo(() => {
    if (filter === "earn") return entries.filter((e) => e.kind === "earn" || e.kind === "bonus");
    if (filter === "redeem") return entries.filter((e) => e.kind === "redeem");
    return entries;
  }, [entries, filter]);

  // Saldo de cada mês, sobre o filtro: o cabeçalho diz o mesmo que as linhas.
  const monthSum = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of filtered) m.set(e.monthKey, (m.get(e.monthKey) ?? 0) + e.points);
    return m;
  }, [filtered]);

  const shown = filtered.slice(0, visible);

  // A lista já vem ordenada do servidor: basta cortar quando o mês muda.
  const groups = useMemo(() => {
    const out: { key: string; label: string; items: HistoryEntry[] }[] = [];
    for (const entry of shown) {
      const last = out[out.length - 1];
      if (last && last.key === entry.monthKey) last.items.push(entry);
      else out.push({ key: entry.monthKey, label: entry.monthLabel, items: [entry] });
    }
    return out;
  }, [shown]);

  if (entries.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-9 text-center",
          className,
        )}
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F1EBE3]">
          <ArtIcon art="scissors" className="h-9 w-9" />
        </span>
        <p className="mt-3 max-w-[28ch] text-[14px] text-muted-foreground">{emptyText}</p>
      </div>
    );
  }

  const active = FILTERS.findIndex((f) => f.id === filter);
  let index = 0;

  return (
    <div className={className}>
      {/* Controlo segmentado: a pastilha desliza para o separador ativo. */}
      <div
        role="tablist"
        aria-label="Filtrar histórico"
        className="relative mb-4 grid grid-cols-3 rounded-xl bg-black/[0.05] p-1"
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-[9px] bg-card shadow-[0_1px_3px_rgba(0,0,0,0.12),0_1px_1px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-out-strong"
          style={{ width: "calc((100% - 0.5rem) / 3)", transform: `translateX(${active * 100}%)` }}
        />
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setVisible(PAGE);
            }}
            className={cn(
              "relative z-10 h-9 rounded-[9px] text-[13.5px] font-semibold transition-colors duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              filter === f.id ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {filter === "redeem" ? "Ainda não trocaste pontos." : "Nada neste filtro."}
        </p>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => {
            const sum = monthSum.get(group.key) ?? 0;
            return (
              <div key={group.key}>
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    {group.label}
                  </h3>
                  <span
                    className={cn(
                      "text-[12.5px] font-semibold tabular-nums",
                      sum > 0 ? "text-good-ink" : "text-muted-foreground",
                    )}
                  >
                    {signed(sum)} pts
                  </span>
                </div>
                <ul className="stagger overflow-hidden rounded-2xl border border-border/70 bg-card">
                  {group.items.map((e) => {
                    const art = artFor(e);
                    const row = index++;
                    const positive = e.points > 0;
                    return (
                      <li
                        key={e.id}
                        {...staggerIndex(row)}
                        className="flex min-h-[64px] items-center gap-3 border-b border-border/70 px-3.5 py-2.5 last:border-b-0"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "grid h-11 w-11 shrink-0 place-items-center rounded-[14px]",
                            e.kind === "redeem" ? "bg-ink/[0.06]" : "bg-[#F1EBE3]",
                          )}
                        >
                          {art ? (
                            <ArtIcon art={art} className="h-8 w-8" />
                          ) : (
                            <Settings2 className="h-5 w-5 text-muted-foreground" />
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14.5px] font-semibold leading-tight">{e.label}</p>
                          <p
                            className="mt-1 truncate text-[12px] leading-tight text-muted-foreground"
                            title={e.fullDate}
                          >
                            <span
                              className={cn(
                                "mr-1.5 inline-block rounded-[5px] px-1.5 py-px text-[10.5px] font-bold uppercase tracking-[0.04em]",
                                e.kind === "redeem"
                                  ? "bg-ink text-white"
                                  : e.kind === "bonus"
                                    ? "bg-brand/15 text-brand-ink"
                                    : e.kind === "earn"
                                      ? "bg-good/12 text-good-ink"
                                      : "bg-muted text-muted-foreground",
                              )}
                            >
                              {KIND_LABEL[e.kind]}
                            </span>
                            {showUnit && e.unitName ? `${e.unitName} · ` : ""}
                            {e.dayLabel} · {e.timeLabel}
                          </p>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2.5 py-1 font-heading text-[14px] font-bold tabular-nums",
                            positive ? "bg-good/10 text-good-ink" : "bg-black/[0.05] text-foreground",
                          )}
                        >
                          {signed(e.points)}
                          <span aria-hidden className="text-[11.5px] font-semibold"> pts</span>
                          <span className="sr-only"> pontos</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          {filtered.length > visible && (
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE)}
              className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl border border-border bg-card text-[14px] font-semibold text-foreground transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.99] hover-fine:hover:bg-bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {filtered.length - visible > PAGE
                ? `Ver mais ${PAGE}`
                : `Ver os últimos ${filtered.length - visible}`}
              <ChevronDown aria-hidden className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
