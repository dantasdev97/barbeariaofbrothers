import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Peças das páginas do cliente, na mesma linguagem do painel: listas
 * agrupadas à iOS (uma superfície por grupo, separadores finos, rótulo do
 * grupo em maiúsculas pequenas) em vez de um cartão grande por cada coisa.
 *
 * Num telemóvel isto põe três ou quatro linhas onde antes cabia um cartão.
 */

export function AppGroup({
  label,
  action,
  footer,
  children,
  className,
}: {
  label?: ReactNode;
  /** Ligação pequena à direita do rótulo ("Ver tudo"). */
  action?: ReactNode;
  /** Nota curta por baixo do grupo. */
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      {(label || action) && (
        <div className="mb-1.5 flex items-end justify-between gap-3 px-4">
          {label && (
            <h2 className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {label}
            </h2>
          )}
          {action}
        </div>
      )}
      <ul className="stagger overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
        {children}
      </ul>
      {footer && (
        <p className="mt-1.5 px-4 text-[12.5px] leading-relaxed text-muted-foreground">
          {footer}
        </p>
      )}
    </section>
  );
}

const rowBase =
  "flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-[background-color,transform] duration-150 ease-out-strong";
const rowInteractive =
  "hover-fine:hover:bg-black/[0.025] active:bg-black/[0.04] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60";

/**
 * Uma linha de lista. Com `href` é ligação, com `onClick` é botão, sem
 * nenhum é só informação. O alvo de toque é a linha inteira.
 */
export function AppRow({
  index = 0,
  icon,
  title,
  subtitle,
  trailing,
  href,
  external,
  onClick,
  disabled,
  chevron,
  muted,
  tone = "default",
  children,
}: {
  index?: number;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  /** Abre noutro separador (marcação no Buk). */
  external?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  /** Seta à direita. Por omissão aparece em linhas que navegam ou abrem algo. */
  chevron?: boolean;
  muted?: boolean;
  tone?: "default" | "danger";
  /** Conteúdo extra por baixo do título (barra de progresso, por exemplo). */
  children?: ReactNode;
}) {
  const interactive = Boolean(href || onClick);
  const showChevron = chevron ?? interactive;
  const body = (
    <>
      {icon}
      <span className={cn("min-w-0 flex-1", muted && "opacity-60")}>
        <span
          className={cn(
            "block text-[15px] font-medium leading-snug tracking-[-0.01em]",
            tone === "danger" && "text-destructive",
          )}
        >
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
            {subtitle}
          </span>
        )}
        {children}
      </span>
      {trailing}
      {showChevron && (
        <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/70" />
      )}
    </>
  );

  return (
    <li {...staggerIndex(index)} className="border-b border-border/70 last:border-b-0">
      {href ? (
        external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(rowBase, rowInteractive)}
          >
            {body}
          </a>
        ) : (
          <Link href={href} className={cn(rowBase, rowInteractive)}>
            {body}
          </Link>
        )
      ) : onClick ? (
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          className={cn(rowBase, rowInteractive)}
        >
          {body}
        </button>
      ) : (
        <div className={rowBase}>{body}</div>
      )}
    </li>
  );
}

/** Quadrado do ícone à esquerda da linha. */
export function AppIcon({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "good" | "solid";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] [&_svg]:h-[18px] [&_svg]:w-[18px]",
        tone === "neutral" && "bg-white text-foreground ring-1 ring-border/70",
        tone === "brand" && "bg-brand/12 text-brand-ink",
        tone === "good" && "bg-good/12 text-good-ink",
        tone === "solid" && "bg-brand text-white",
      )}
    >
      {children}
    </span>
  );
}

/** Etiqueta pequena à direita ("120 pts", "Por usar"). */
export function AppPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "good" | "ink";
}) {
  return (
    <span
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12.5px] font-semibold tabular-nums",
        tone === "neutral" && "bg-white text-foreground ring-1 ring-border/70",
        tone === "brand" && "bg-brand/12 text-brand-ink",
        tone === "good" && "bg-good/12 text-good-ink",
        tone === "ink" && "bg-ink text-white",
      )}
    >
      {children}
    </span>
  );
}
