"use client";

import { useEffect, useRef } from "react";

/**
 * Vídeo de fundo do hero.
 *
 * Sem `autoPlay` no HTML: arranca no cliente só se o visitante não pediu menos
 * movimento. Com `prefers-reduced-motion: reduce` fica parado no poster (o
 * banner da unidade), que também é o que aparece enquanto o vídeo carrega.
 */
export function HeroVideo({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (mq.matches) video.pause();
      // Autoplay mudo pode ainda assim ser recusado (modo de poupança de
      // energia, por exemplo): fica o poster, sem erro na consola.
      else video.play().catch(() => {});
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      src={src}
      className="absolute inset-0 h-full w-full object-cover"
      aria-hidden="true"
    />
  );
}
