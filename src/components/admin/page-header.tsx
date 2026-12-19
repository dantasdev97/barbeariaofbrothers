import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Cabeçalho padrão das páginas do admin: título, subtítulo e acções.
 *
 * Existia copiado em cada página com pequenas divergências de espaçamento e
 * tamanho de tipo. Centralizar aqui mantém o painel coerente e dá um único
 * sítio para mexer no ritmo vertical.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  /** Sobretítulo curto acima do h1 (ex. "Referência interna"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Botões à direita (desktop) / por baixo (mobile). */
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        // Título grande à iOS: o título é a âncora do ecrã, sem a linha de
        // separação por baixo — no telemóvel era mais uma régua entre o
        // título e o conteúdo, a gastar altura.
        "mb-5 flex flex-row flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:mb-7",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {eyebrow}
          </p>
        )}
        <h1 className="font-heading text-[32px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[34px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-[14px] text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
