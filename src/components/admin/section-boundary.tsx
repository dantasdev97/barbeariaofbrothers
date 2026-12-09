"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { unstable_catchError, type ErrorInfo } from "next/error";
import { cn } from "@/lib/utils";

/**
 * Estado de erro de uma secção do painel.
 *
 * Cada secção carrega por si (ver `Suspense` nas páginas). Se uma consulta
 * falhar, só essa secção mostra o erro — as outras continuam à vista e a
 * funcionar. Antes, uma falha deitava abaixo a página inteira ou, pior,
 * passava em silêncio e mostrava zeros.
 *
 * `unstable_retry()` volta a pedir só esta secção ao servidor.
 */
function SectionError(
  { label, className }: { label: string; className?: string },
  { error, unstable_retry }: ErrorInfo,
) {
  // O detalhe vai para a consola de quem está a diagnosticar; no ecrã fica a
  // frase que serve a quem está ao balcão.
  console.error(`[admin] secção "${label}"`, error);

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-border bg-bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      <AlertTriangle aria-hidden className="h-5 w-5 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar {label}.
      </p>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-background px-3.5 text-[13px] font-medium transition-[background-color,transform] duration-150 ease-out-strong hover-fine:hover:bg-bg-surface active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <RotateCw aria-hidden className="h-3.5 w-3.5" />
        Tentar de novo
      </button>
    </div>
  );
}

export const SectionBoundary = unstable_catchError(SectionError);
