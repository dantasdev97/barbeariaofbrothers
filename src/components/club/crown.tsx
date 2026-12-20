import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * A coroa do mês. Três pontas, pedra laranja ao centro.
 *
 * `animate="rise"`: sobe 8px e assenta (420ms) e um brilho atravessa-a uma
 * vez. Nada em loop — em repouso está parada. Com movimento reduzido o CSS
 * global corta a subida e esconde o brilho (`.club-shine`).
 */
export function Crown({
  size = 40,
  animate = "none",
  shineDelay,
  className,
  title,
}: {
  size?: number;
  /** `"shine"`: só o brilho, sem subir (quem a move é o pai). */
  animate?: "rise" | "shine" | "none";
  /** Atraso do brilho, em ms (por omissão o do `animate-shine-once`). */
  shineDelay?: number;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const shape = "M5 27 3.5 10.5l9.5 7.5L20 5l7 13 9.5-7.5L35 27Z";

  return (
    <svg
      viewBox="0 0 40 36"
      width={size}
      height={(size * 36) / 40}
      className={cn("shrink-0 overflow-visible", animate === "rise" && "animate-crown-rise", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD86B" />
          <stop offset="1" stopColor="#F29A12" />
        </linearGradient>
        <clipPath id={`k${id}`}>
          <path d={shape} />
          <rect x="5" y="28.5" width="30" height="5" rx="1.6" />
        </clipPath>
      </defs>
      <path d={shape} fill={`url(#c${id})`} stroke="#D67200" strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="5" y="28.5" width="30" height="5" rx="1.6" fill="#F29A12" stroke="#D67200" strokeWidth="1.4" />
      <circle cx="3.5" cy="9.5" r="2" fill="#FFD86B" stroke="#D67200" strokeWidth="1.2" />
      <circle cx="20" cy="4" r="2" fill="#FFD86B" stroke="#D67200" strokeWidth="1.2" />
      <circle cx="36.5" cy="9.5" r="2" fill="#FFD86B" stroke="#D67200" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="3.2" fill="#FF9000" stroke="#9A5003" strokeWidth="1.2" />
      {animate !== "none" && (
        <g clipPath={`url(#k${id})`}>
          <rect
            x="4"
            y="-4"
            width="10"
            height="44"
            fill="#fff"
            opacity="0.6"
            className="club-shine animate-shine-once"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              animationDelay: shineDelay != null ? `${shineDelay}ms` : undefined,
            }}
          />
        </g>
      )}
    </svg>
  );
}
