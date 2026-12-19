import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  Eye,
  Gift,
  MessageCircle,
  Package,
  Phone,
  Scissors,
  ShoppingCart,
} from "lucide-react";
import { eventMeta, TONE_CHIP } from "@/lib/event-labels";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Uma linha do registo de actividade, já traduzida para linguagem humana
 * pela página. O componente não sabe nada de eventos nem de Supabase: recebe
 * o que há para mostrar.
 */
export type ActivityItem = {
  id: string;
  type: string;
  /** O que aconteceu, em concreto: nome do produto, do barbeiro, da página. */
  title: string;
  /** Linha de baixo quando não há caminho: origem do clique, serviço… */
  detail: string | null;
  /** Caminho da página no site público, quando o evento o registou. */
  path: string | null;
  /** Foto do produto ou do barbeiro. */
  imageUrl: string | null;
  fallback: "page" | "product" | "barber" | "cart" | "chat" | "gift" | "booking" | "phone";
  unitName: string | null;
  /**
   * Intenção de contacto (marcar, ligar, WhatsApp). Estas linhas são as que
   * interessam ao balcão: levam cor e a unidade fica sempre à vista.
   */
  intent: boolean;
  /** "14:32", já no fuso de Lisboa. */
  time: string;
  /** "Hoje", "Ontem" ou "6 set". */
  dayLabel: string;
  /** Data e hora por extenso, para o `title` do elemento. */
  fullDate: string;
};

export type ActivityFilter = "tudo" | "marcacoes" | "visitas" | "produtos";

export const ACTIVITY_FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: "tudo", label: "Tudo" },
  { value: "marcacoes", label: "Marcações" },
  { value: "visitas", label: "Visitas" },
  { value: "produtos", label: "Produtos" },
];

const FALLBACK_ICON = {
  page: Eye,
  product: Package,
  barber: Scissors,
  cart: ShoppingCart,
  chat: MessageCircle,
  gift: Gift,
  booking: CalendarCheck,
  phone: Phone,
} as const;

/**
 * Miniatura da linha.
 *
 * Um produto sem foto e uma visita a uma página não podem ficar com um
 * buraco de 40px: cada tipo tem um ícone de recurso, sempre no mesmo sítio,
 * para o olho poder varrer a coluna e reconhecer o tipo antes de ler.
 */
function Thumb({ item }: { item: ActivityItem }) {
  if (item.imageUrl) {
    // `<img>` e não `next/image`: um endereço fora dos `remotePatterns` faz o
    // componente do Next atirar durante a renderização — uma foto antiga de
    // um produto deitaria o dashboard inteiro abaixo.
    return (
      <span className="relative shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt=""
          loading="lazy"
          className="h-10 w-10 rounded-[10px] bg-background object-cover"
        />
        {item.intent && (
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-bg-surface">
            <CalendarCheck aria-hidden className="h-3 w-3" />
          </span>
        )}
      </span>
    );
  }
  const Icon = FALLBACK_ICON[item.fallback];
  return (
    <div
      aria-hidden
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]",
        item.intent
          ? "bg-emerald-500/12 text-emerald-600"
          : "bg-background text-muted-foreground",
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
    </div>
  );
}

function TypeChip({ type }: { type: string }) {
  const meta = eventMeta(type);
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.06em]",
        TONE_CHIP[meta.tone],
      )}
    >
      {meta.label}
    </span>
  );
}

function Row({ item, index }: { item: ActivityItem; index: number }) {
  const inner = (
    <>
      <Thumb item={item} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "truncate text-[14px] leading-tight",
              item.intent ? "font-semibold" : "font-medium",
            )}
          >
            {item.title}
          </span>
          <TypeChip type={item.type} />
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-[12px] leading-tight text-muted-foreground">
          {/* A unidade vai primeiro nas marcações: "em qual das casas?" é a
           * pergunta. Antes só aparecia a partir de sm, e no telemóvel
           * ninguém sabia para onde ia a marcação. */}
          {item.unitName && (item.intent || !item.path) && (
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-px text-[11px] font-semibold",
                item.intent
                  ? "bg-emerald-500/10 text-emerald-700"
                  : "bg-background text-muted-foreground",
              )}
            >
              {item.unitName}
            </span>
          )}
          {item.path && !item.intent ? (
            <>
              <span className="truncate font-mono text-[11.5px]">{item.path}</span>
              <ArrowUpRight aria-hidden className="h-3 w-3 shrink-0 opacity-60" />
            </>
          ) : (
            item.detail && <span className="truncate">{item.detail}</span>
          )}
        </div>
      </div>

      {item.unitName && item.path && !item.intent && (
        <span className="hidden shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground sm:inline">
          {item.unitName}
        </span>
      )}

      <time
        className="shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground"
        title={item.fullDate}
      >
        {item.time}
      </time>
    </>
  );

  const shared =
    "flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 sm:px-5";

  // Com caminho, a linha abre a página que a pessoa viu — é a pergunta
  // seguinte de quem lê o registo ("que página é essa?").
  if (item.path && !item.intent) {
    return (
      <li {...staggerIndex(index)}>
        <a
          href={item.path}
          target="_blank"
          rel="noopener"
          aria-label={`${eventMeta(item.type).label}: ${item.title} — abrir ${item.path} numa nova janela`}
          className={cn(
            shared,
            "hover-fine:hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 active:bg-background",
          )}
        >
          {inner}
        </a>
      </li>
    );
  }

  return (
    <li {...staggerIndex(index)} className={shared}>
      {inner}
    </li>
  );
}

export function ActivityFeed({
  items,
  subtitle,
  filter,
  filterHref,
  className,
}: {
  items: ActivityItem[];
  /** Segue o filtro de datas — "· 7 dias", "· 9 ago – 7 set". */
  subtitle: string;
  filter: ActivityFilter;
  /** Link para cada filtro, com o período actual preservado. */
  filterHref: (f: ActivityFilter) => string;
  className?: string;
}) {
  // Agrupado por dia, como as listas do iOS: a data deixa de se repetir em
  // cada linha e passa a cabeçalho — a hora fica sozinha, mais legível.
  const groups: { day: string; rows: { item: ActivityItem; index: number }[] }[] = [];
  items.forEach((item, index) => {
    const last = groups[groups.length - 1];
    if (last && last.day === item.dayLabel) last.rows.push({ item, index });
    else groups.push({ day: item.dayLabel, rows: [{ item, index }] });
  });

  return (
    <section
      aria-labelledby="atividade-recente"
      className={cn(
        "overflow-hidden rounded-[20px] border border-border/70 bg-bg-surface",
        className,
      )}
    >
      <div className="px-5 pb-3 pt-4 sm:px-6 sm:pt-[18px]">
        <h2
          id="atividade-recente"
          className="font-heading text-base font-semibold tracking-tight"
        >
          Atividade recente
        </h2>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>

        {/* Filtro do registo. Links, não estado: a paginação e o "voltar"
         * respeitam-no, e o servidor filtra na consulta. */}
        <nav aria-label="Tipo de atividade" className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 no-scrollbar">
          {ACTIVITY_FILTERS.map((f) => {
            const active = f.value === filter;
            return (
              <Link
                key={f.value}
                href={filterHref(f.value)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[12.5px] font-medium",
                  "transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.95]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  active
                    ? "bg-foreground text-background"
                    : "bg-background text-muted-foreground ring-1 ring-border hover-fine:hover:text-foreground",
                )}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 border-t border-border/70 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground">
            {filter === "marcacoes" ? (
              <CalendarCheck aria-hidden className="h-5 w-5" />
            ) : (
              <Eye aria-hidden className="h-5 w-5" />
            )}
          </span>
          <p className="text-sm font-medium">
            {filter === "marcacoes" ? "Sem cliques em marcar" : "Sem atividade"}
          </p>
          <p className="max-w-[260px] text-[12.5px] text-muted-foreground">
            Nada registado neste período. Escolha um período mais longo no
            filtro acima.
          </p>
        </div>
      ) : (
        <div className="stagger">
          {groups.map((g) => (
            <div key={g.day} className="border-t border-border/70">
              <h3 className="bg-background/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground sm:px-5">
                {g.day}
              </h3>
              <ul className="divide-y divide-border/60">
                {g.rows.map(({ item, index }) => (
                  <Row key={item.id} item={item} index={index} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
