"use client";

/* eslint-disable @next/next/no-img-element -- QR gerado no servidor como data URL SVG */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Copy, MessageCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/gestures";

export type ReviewAskData = {
  url: string;
  /** QR em SVG (data URL), gerado no servidor. */
  qr: string;
  unitName: string;
  /** `wa.me` com a mensagem pronta; `null` se o cliente não tem telefone. */
  whatsappHref: string | null;
};

/**
 * Pedido de avaliação no Google, ao balcão.
 *
 * Fechado é uma linha; abre sozinho uma vez depois do primeiro serviço lançado
 * — é o momento em que o cliente está satisfeito e ainda ali. O QR abre
 * diretamente a janela "Escrever uma avaliação"; o WhatsApp leva o mesmo link
 * para quem prefere fazê-lo depois.
 *
 * Só ajuda a pedir: o Google proíbe oferecer pontos ou descontos em troca de
 * avaliações, por isso isto nunca está ligado ao cartão fidelidade.
 */
export function ReviewAsk({
  data,
  open,
  onOpenChange,
  justEarned,
}: {
  data: ReviewAskData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Abriu por causa de um lançamento: muda o texto de contexto. */
  justEarned: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  // Ao abrir sozinho depois de um lançamento, traz o cartão à vista: no
  // telemóvel fica abaixo da lista de serviços.
  useEffect(() => {
    if (!open || !justEarned) return;
    const t = window.setTimeout(() => {
      ref.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "nearest",
      });
    }, 380);
    return () => window.clearTimeout(t);
  }, [open, justEarned]);

  function copy() {
    navigator.clipboard.writeText(data.url).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => toast.error("Não foi possível copiar."),
    );
  }

  const panelId = "pedir-avaliacao";

  return (
    <section
      ref={ref}
      className={cn(
        "mt-6 overflow-hidden rounded-2xl border bg-bg-surface transition-[border-color,box-shadow] duration-300",
        open && justEarned ? "border-amber-400/60 shadow-[0_10px_30px_-18px_rgba(217,119,6,0.6)]" : "border-border/70",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-150 active:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50"
      >
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-500"
        >
          <Star className="h-5 w-5 fill-current" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Pedir avaliação no Google</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
            {open ? "O cliente aponta a câmara ao QR" : "Mostrar o QR ao cliente"}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className={cn(
            "h-5 w-5 shrink-0 text-muted-foreground/70 transition-transform duration-300 ease-drawer",
            open && "rotate-90",
          )}
        />
      </button>

      <div
        id={panelId}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[380ms] ease-drawer",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-border/70 px-4 pb-5 pt-4">
            {justEarned && (
              <p className="mb-4 text-center text-[13px] leading-relaxed text-muted-foreground">
                Serviço lançado. É a melhor altura para pedir — o cliente ainda está aqui.
              </p>
            )}

            {/* O QR num cartão branco: lê-se melhor a partir de outro telemóvel,
             * mesmo com o ecrã em modo escuro ou com pouca luz. */}
            <div
              className={cn(
                "mx-auto w-fit rounded-2xl bg-white p-3 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.35)] ring-1 ring-black/5",
                "transition-transform duration-500 ease-drawer",
                open ? "scale-100" : "scale-95",
              )}
            >
              <img
                src={data.qr}
                alt={`QR para avaliar a ${data.unitName} no Google`}
                width={208}
                height={208}
                className="h-52 w-52"
              />
            </div>
            <p className="mx-auto mt-3 max-w-[16rem] text-center text-[13px] leading-relaxed text-muted-foreground">
              Abre logo a janela de avaliação da <span className="font-medium text-foreground">{data.unitName}</span>.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {data.whatsappHref ? (
                <a
                  href={data.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3 text-sm font-semibold text-white transition-transform duration-150 ease-out-strong active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]/50 focus-visible:ring-offset-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              ) : (
                <span className="inline-flex min-h-11 items-center justify-center rounded-lg bg-muted px-3 text-center text-xs text-muted-foreground">
                  Sem telefone
                </span>
              )}
              <button
                type="button"
                onClick={copy}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-semibold transition-transform duration-150 ease-out-strong active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span aria-live="polite">{copied ? "Copiado" : "Copiar link"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Sem link configurado: só quem o pode configurar vê o aviso, com o atalho. */
export function ReviewAskSetup() {
  return (
    <Link
      href="/admin/configuracoes"
      className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-3.5 text-left transition-colors duration-150 active:bg-muted/60 hover-fine:hover:bg-muted/40"
    >
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Star className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Pedir avaliações no Google</span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">
          Cole o link de avaliação desta unidade em Configurações para ter aqui o QR.
        </span>
      </span>
      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground/70" />
    </Link>
  );
}
