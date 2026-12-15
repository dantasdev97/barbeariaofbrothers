"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

type Props = {
  /** Nome e morada da unidade, como o Google Maps a encontra. */
  query: string;
  /** Título acessível do mapa (lido pelos leitores de ecrã). */
  title: string;
  showLabel: string;
  note: string;
};

/**
 * Mapa do Google da unidade, carregado só quando o visitante pede.
 *
 * O `iframe` do Google pesa ~1 MB de JavaScript e envia o IP do visitante ao
 * Google. Em vez de o carregar com a página, fica um cartão com o botão
 * «Mostrar mapa»: quem só quer a morada não paga nada por isso, e quem quer o
 * mapa escolheu vê-lo.
 *
 * Sem chave de API: o endereço `maps?q=…&output=embed` é o mesmo que o Google
 * usa nos mapas incorporados sem conta.
 */
export function UnitMap({ query, title, showLabel, note }: Props) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

  return (
    <div className="relative aspect-[4/3] w-full bg-bg-surface sm:aspect-[16/7]">
      {open && (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => setReady(true)}
          className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-200 ease-out ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      {!ready && (
        <div className="bg-grid absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-ink shadow-sm"
          >
            <MapPin className="h-5 w-5" />
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            disabled={open}
            aria-busy={open}
            className="btn btn-sm btn-ghost disabled:opacity-70"
          >
            {showLabel}
          </button>
          <p className="max-w-xs text-[13.5px] text-muted-foreground">{note}</p>
        </div>
      )}
    </div>
  );
}
