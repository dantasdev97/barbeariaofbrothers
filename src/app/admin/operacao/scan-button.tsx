"use client";

import { ChevronRight, Loader2 } from "lucide-react";

/**
 * O botão mais premido do painel: ligar a câmara do scanner, no próprio ecrã
 * de Operação (já não abre outra página).
 *
 * Animado com intenção, não por enfeite:
 * - o glifo é uma mira com um feixe a varrer — diz "câmara/scanner" antes
 *   de se ler o texto;
 * - ao premir, o cartão afunda (scale) e a mira aperta, como quem trava no
 *   alvo — resposta no toque, não ao largar;
 * - um brilho atravessa-o uma vez ao entrar no ecrã, e mais nada.
 *
 * Tudo em CSS (`globals.css`, secção "Operação"): a animação corre no
 * compositor, mesmo com a página a carregar.
 */
export function ScanButton({
  onClick,
  busy = false,
}: {
  onClick: () => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="scan-cta w-full text-left disabled:opacity-80 group relative mb-4 flex items-center gap-4 overflow-hidden rounded-2xl p-4 pr-5 text-[#0e0a07] transition-transform duration-200 ease-out-strong active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <span
        aria-hidden
        className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0e0a07] text-brand shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
      >
        <svg
          viewBox="0 0 40 40"
          className="scan-glyph h-10 w-10 transition-transform duration-200 ease-out-strong"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
        >
          {/* Cantos da mira */}
          <path d="M4 12V7a3 3 0 0 1 3-3h5M28 4h5a3 3 0 0 1 3 3v5M36 28v5a3 3 0 0 1-3 3h-5M12 36H7a3 3 0 0 1-3-3v-5" />
          {/* Um QR mínimo, só para se ler como QR */}
          <g fill="currentColor" stroke="none" opacity={0.9}>
            <rect x="11" y="11" width="7" height="7" rx="1.5" />
            <rect x="22" y="11" width="7" height="7" rx="1.5" />
            <rect x="11" y="22" width="7" height="7" rx="1.5" />
            <rect x="23" y="23" width="2.6" height="2.6" rx="0.6" />
            <rect x="26.4" y="26.4" width="2.6" height="2.6" rx="0.6" />
            <rect x="23" y="26.4" width="2.6" height="2.6" rx="0.6" opacity={0.5} />
          </g>
        </svg>
        <span className="scan-glyph-beam absolute inset-x-3 top-1/2 h-px bg-brand shadow-[0_0_10px_2px_rgba(243,146,0,0.7)]" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-heading text-[19px] font-semibold leading-tight tracking-[-0.01em]">
          Escanear cartão
        </span>
        <span className="mt-0.5 block text-[13px] font-medium leading-snug text-[#0e0a07]/70">
          {busy ? "A abrir o leitor…" : "Aponte a câmara ao QR do cliente"}
        </span>
      </span>

      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0e0a07]/10 transition-transform duration-200 ease-out-strong group-active:translate-x-0.5"
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ChevronRight className="h-5 w-5" />
        )}
      </span>
    </button>
  );
}
