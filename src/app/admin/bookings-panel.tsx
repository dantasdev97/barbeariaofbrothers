import { CalendarCheck, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

export type BookingSplit = {
  id: string;
  name: string;
  count: number;
};

/**
 * Marcações: onde e como se clica em "Marcar".
 *
 * O cartão de cima diz quantas; este diz em que unidade, a partir de que
 * botão do site e com que barbeiro. É a resposta à pergunta que o número
 * sozinho levanta — "e isso foi para qual das casas?".
 *
 * As barras animam com `scaleX` (compositor), já com a largura final.
 */
export function BookingsPanel({
  total,
  units,
  sources,
  barbers,
  phone,
  whatsapp,
  subtitle,
  className,
}: {
  total: number;
  units: BookingSplit[];
  sources: BookingSplit[];
  barbers: BookingSplit[];
  phone: number;
  whatsapp: number;
  subtitle: string;
  className?: string;
}) {
  return (
    <section
      aria-labelledby="marcacoes"
      className={cn(
        "overflow-hidden rounded-[20px] border border-border/70 bg-bg-surface",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4 sm:px-6">
        <div>
          <h2 id="marcacoes" className="font-heading text-base font-semibold tracking-tight">
            Cliques em Marcar
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
          <CalendarCheck aria-hidden className="h-4 w-4" />
        </span>
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-center gap-2 border-t border-border/70 px-6 py-10 text-center">
          <CalendarCheck aria-hidden className="h-5 w-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Ninguém clicou em marcar neste período.
          </p>
          <p className="text-[12px] text-muted-foreground/80">
            Experimente um período mais longo no filtro acima.
          </p>
        </div>
      ) : (
        <>
          {/* Por unidade — o essencial, por isso primeiro e com mais peso. */}
          <ul className="stagger space-y-3 border-t border-border/70 px-5 py-4 sm:px-6">
            {units.map((u, i) => {
              const share = total ? Math.round((u.count / total) * 100) : 0;
              return (
                <li
                  key={u.id}
                  style={{ "--stagger-index": i } as React.CSSProperties}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[14px] font-semibold">{u.name}</span>
                    <span className="shrink-0 text-[12.5px] tabular-nums text-muted-foreground">
                      <span className="font-heading text-[17px] font-semibold text-foreground">
                        {u.count}
                      </span>{" "}
                      · {share}%
                    </span>
                  </div>
                  <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-background">
                    <div
                      className="progress-grow h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max(3, share)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {sources.length > 0 && (
            <Breakdown title="De que botão" rows={sources} total={total} />
          )}
          {barbers.length > 0 && (
            <Breakdown title="Com barbeiro escolhido" rows={barbers} total={total} />
          )}
        </>
      )}

      {/* Outros contactos: quem não marca pelo site liga ou escreve. Sem
       * isto, um mês com poucas marcações parecia um mês sem procura. */}
      {(phone > 0 || whatsapp > 0) && (
        <div className="flex items-center gap-4 border-t border-border/70 px-5 py-3 text-[12.5px] text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Phone aria-hidden className="h-3.5 w-3.5" />
            <span className="font-semibold tabular-nums text-foreground">{phone}</span>
            chamada{phone === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle aria-hidden className="h-3.5 w-3.5" />
            <span className="font-semibold tabular-nums text-foreground">{whatsapp}</span>
            WhatsApp
          </span>
        </div>
      )}
    </section>
  );
}

function Breakdown({
  title,
  rows,
  total,
}: {
  title: string;
  rows: BookingSplit[];
  total: number;
}) {
  return (
    <div className="border-t border-border/70 px-5 py-3 sm:px-6">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {title}
      </p>
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate text-[13px]">{r.name}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span
                aria-hidden
                className="h-1 w-12 overflow-hidden rounded-full bg-background"
              >
                <span
                  className="progress-grow block h-full rounded-full bg-emerald-500/70"
                  style={{ width: `${Math.max(6, Math.round((r.count / total) * 100))}%` }}
                />
              </span>
              <span className="w-7 text-right font-mono text-[12.5px] font-semibold tabular-nums">
                {r.count}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
