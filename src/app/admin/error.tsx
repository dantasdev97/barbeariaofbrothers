"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

/**
 * Erro numa página do painel.
 *
 * Fica dentro do layout do admin: a barra lateral e a tab bar continuam à
 * vista, por isso dá para ir a outra secção em vez de ficar preso num ecrã
 * de erro genérico. As páginas divididas em secções (dashboard, fidelidade)
 * tratam os seus erros secção a secção e raramente chegam aqui.
 */
export default function AdminError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-bg-surface px-6 py-12 text-center"
    >
      <AlertTriangle aria-hidden className="h-6 w-6 text-muted-foreground" />
      <h1 className="font-heading text-lg font-semibold tracking-tight">
        Não foi possível abrir esta página
      </h1>
      <p className="text-sm text-muted-foreground">
        Pode ser uma falha momentânea de ligação. O resto do painel continua
        disponível.
      </p>
      {error.digest && (
        <p className="font-mono text-[11.5px] text-muted-foreground">
          Referência: {error.digest}
        </p>
      )}
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-brand px-4 text-[13px] font-medium text-[#0e0a07] transition-[opacity,transform] duration-150 ease-out-strong hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <RotateCw aria-hidden className="h-3.5 w-3.5" />
        Tentar de novo
      </button>
    </div>
  );
}
