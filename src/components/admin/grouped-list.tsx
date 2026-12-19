"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { DeleteAction } from "@/components/admin/row-actions";
import { SwipeRow } from "@/components/admin/swipe-row";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Lista agrupada à iOS, a mesma linguagem da lista de Clientes.
 *
 * Uma superfície por grupo, com separadores finos, em vez de um cartão por
 * item: as páginas de catálogo (unidades, produtos, serviços, recompensas)
 * mostravam três itens por ecrã, cada um com um botão "Eliminar" vermelho
 * do tamanho de "Editar". Agora:
 *
 * - tocar na linha abre a edição (o alvo é a linha toda);
 * - eliminar é o gesto de deslizar, e para teclado e leitor de ecrã um
 *   botão escondido visualmente — continua a pedir confirmação;
 * - o cabeçalho do grupo diz a unidade uma vez, em vez de a repetir em cada
 *   linha.
 */
export function ListGroup({
  label,
  children,
  className,
}: {
  label?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      {label && (
        <h2 className="mb-1.5 truncate px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </h2>
      )}
      <ul className="stagger overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
        {children}
      </ul>
    </section>
  );
}

export function ListRow({
  index,
  onOpen,
  openLabel,
  onDelete,
  deleteLabel,
  peek,
  leading,
  title,
  subtitle,
  trailing,
  action,
  deleteOnDesktop,
  muted,
}: {
  /** Posição na lista: separador e atraso da entrada. */
  index: number;
  onOpen: () => void;
  /** Nome acessível do toque na linha ("Editar Corte"). */
  openLabel: string;
  /** Sem `onDelete`, a linha não desliza. */
  onDelete?: () => void;
  /** Nome do item para o botão de eliminar dos leitores de ecrã. */
  deleteLabel: string;
  /** Espreita o gesto (primeira linha, enquanto a dica está visível). */
  peek?: boolean;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  /**
   * Um botão próprio à direita (ex.: "Criar acesso"), por cima do toque da
   * linha — o resto da linha continua a abrir a edição.
   */
  action?: ReactNode;
  /**
   * Para listas que também se usam no computador: o rato não desliza, por
   * isso a partir de `md` o botão de eliminar fica visível na linha.
   */
  deleteOnDesktop?: boolean;
  /** Item inactivo: fica esbatido, mas continua tocável. */
  muted?: boolean;
}) {
  return (
    <li {...staggerIndex(index)} className={cn(index > 0 && "border-t border-border/60")}>
      <SwipeRow enabled={!!onDelete} peek={peek} onAction={() => onDelete?.()}>
        <div className="relative flex min-h-[60px] items-center gap-3 px-4 py-2.5 transition-colors duration-150 has-[[data-row-open]:active]:bg-background">
          <button
            type="button"
            data-row-open
            onClick={onOpen}
            aria-label={openLabel}
            className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
          />
          {leading && (
            <div className={cn("pointer-events-none shrink-0", muted && "opacity-50")}>
              {leading}
            </div>
          )}
          <div className={cn("pointer-events-none min-w-0 flex-1", muted && "opacity-60")}>
            <div className="text-[15px] font-semibold leading-snug">{title}</div>
            {subtitle && (
              <div className="mt-0.5 truncate text-[12.5px] leading-tight text-muted-foreground">
                {subtitle}
              </div>
            )}
          </div>
          {trailing && <div className="pointer-events-none shrink-0">{trailing}</div>}
          {action && <div className="relative z-10 shrink-0">{action}</div>}
          {onDelete && deleteOnDesktop && (
            <span className="relative z-10 hidden md:inline-flex">
              <DeleteAction onClick={onDelete} label={deleteLabel} />
            </span>
          )}
          <ChevronRight aria-hidden className="pointer-events-none h-4 w-4 shrink-0 text-muted-foreground/60" />
          {onDelete && (
            <span className={cn("sr-only", deleteOnDesktop && "md:hidden")}>
              <DeleteAction onClick={onDelete} label={deleteLabel} />
            </span>
          )}
        </div>
      </SwipeRow>
    </li>
  );
}

/** Ícone quadrado à esquerda da linha, como nos Ajustes do iPhone. */
export function RowIcon({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand/12 text-brand [&_svg]:h-[18px] [&_svg]:w-[18px]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Pontos em pílula, à direita da linha (serviços e recompensas). */
export function PointsTag({ value, sign }: { value: number; sign?: boolean }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 rounded-full bg-brand/12 px-2.5 py-1 font-mono text-[13px] font-semibold tabular-nums text-brand">
      {sign && value > 0 ? "+" : ""}
      {value}
      <span className="text-[10.5px] font-medium opacity-80">pts</span>
    </span>
  );
}

/** Estado curto (ponto colorido + palavra), para não gritar com crachás. */
export function StatusDot({
  tone,
  children,
}: {
  tone: "ok" | "off" | "warn";
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          tone === "ok" && "bg-emerald-500",
          tone === "off" && "bg-muted-foreground/50",
          tone === "warn" && "bg-destructive",
        )}
      />
      {children}
    </span>
  );
}
