"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Printer } from "lucide-react";
import { toast } from "sonner";

const btn =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-bg-surface px-3 text-sm font-semibold transition-transform duration-150 ease-out-strong active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50";

/** Imprimir, copiar e testar o link. Não aparecem na impressão. */
export function PosterActions({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mx-auto mt-4 flex max-w-sm gap-2 print:hidden">
      <button type="button" onClick={() => window.print()} className={btn}>
        <Printer className="h-4 w-4" /> Imprimir
      </button>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard.writeText(url).then(
            () => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            },
            () => toast.error("Não foi possível copiar."),
          )
        }
        className={btn}
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
      </button>
      <a href={url} target="_blank" rel="noopener noreferrer" className={btn} aria-label="Abrir o link de avaliação para testar">
        <ExternalLink className="h-4 w-4" /> Testar
      </a>
    </div>
  );
}
