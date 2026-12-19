"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  video?: string | null;
  image?: string | null;
  alt: string;
  /** Só a media do hero: carrega já, sem lazy. */
  priority?: boolean;
  sizes: string;
  className?: string;
  /**
   * Quanto do vídeo carregar antes de tocar. Por omissão nada (ou só os
   * metadados, com `priority`); a galeria pede os metadados para não ficar
   * um quadrado vazio quando não há foto de poster.
   */
  preload?: "none" | "metadata";
};

/**
 * Foto ou vídeo de uma unidade, a preencher o contentor.
 *
 * O vídeo corre mudo e em loop **só enquanto está no ecrã** — na home há dois
 * e nenhum motivo para descodificar o que ninguém está a ver. A foto serve de
 * poster: é o que aparece enquanto o vídeo carrega, com dados poupados, ou
 * quando o visitante pediu menos movimento.
 *
 * Sem foto nem vídeo fica o fundo escuro da marca com o logótipo — nunca um
 * texto de "foto aqui".
 */
export function UnitMedia({ video, image, alt, priority, sizes, className, preload }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      // Autoplay mudo ainda pode ser recusado (poupança de energia): fica o
      // poster, sem erro na consola.
      if (visible && !mq.matches) el.play().catch(() => {});
      else el.pause();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    mq.addEventListener("change", sync);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", sync);
    };
  }, [video]);

  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-ink-soft", className)}>
      {!image && !video && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
          style={{
            background:
              "radial-gradient(120% 90% at 20% 0%, #3a2a17 0%, #201C19 45%, #131210 100%)",
          }}
        >
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={120}
            height={120}
            className="h-24 w-auto opacity-25 brightness-0 invert"
          />
        </div>
      )}
      {image && (
        <Image
          src={image}
          // Com vídeo, a foto é só a capa por baixo dele: o leitor de ecrã lê
          // o vídeo (aria-label) e salta a foto. O alt fica na mesma, para o
          // Google/Bing perceberem o que mostra — é a miniatura da página.
          alt={alt}
          aria-hidden={video ? true : undefined}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover"
        />
      )}
      {video && (
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload={preload ?? (priority ? "metadata" : "none")}
          poster={image ?? undefined}
          src={video}
          aria-label={alt}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
