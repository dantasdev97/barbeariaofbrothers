import { useId } from "react";

/**
 * A personagem que aparece no lugar da foto: um cliente da barbearia, de
 * capa ao pescoço. Sem foto, as iniciais diziam pouco e pareciam um erro;
 * a personagem diz "és tu" e encaixa no tema.
 *
 * O aspeto (pele, cabelo, barba) sai do nome, sempre igual para a mesma
 * pessoa: nada de aleatório, que mudaria entre o servidor e o telemóvel.
 */

const SKIN = ["#F1C9A5", "#D9A27A", "#A86F4C", "#7A4B31"] as const;
const HAIR = ["#1D1A17", "#3B2A20", "#6B4428", "#2B2B2B"] as const;
const CAPE = ["#FF9000", "#D67200", "#131210"] as const;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function CharacterAvatar({
  name,
  size = 48,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const h = hash(name.trim().toLowerCase() || "of brothers");
  const skin = SKIN[h % SKIN.length];
  const hair = HAIR[(h >>> 3) % HAIR.length];
  const cape = CAPE[(h >>> 6) % CAPE.length];
  const style = (h >>> 9) % 3; // 0 risca ao lado, 1 topete, 2 rapado
  const beard = (h >>> 12) % 3; // 0 sem, 1 barba curta, 2 barba cheia

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id={`bg${id}`} cx="50%" cy="30%" r="75%">
          <stop offset="0" stopColor="#3A342E" />
          <stop offset="1" stopColor="#131210" />
        </radialGradient>
        <clipPath id={`clip${id}`}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip${id})`}>
        <rect width="64" height="64" fill={`url(#bg${id})`} />
        {/* Halo da marca por trás da cabeça */}
        <circle cx="32" cy="26" r="20" fill="#FF9000" opacity="0.14" />
        {/* Capa de barbeiro */}
        <path d="M6 64c1.5-11 11-17.5 26-17.5S56.5 53 58 64Z" fill={cape} />
        <path
          d="M24 47.5 32 55l8-7.5"
          fill="none"
          stroke="#F8F5F3"
          strokeOpacity={cape === "#131210" ? 0.5 : 0.85}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pescoço */}
        <path d="M27 38h10v8.5c-1.6 1.3-3.3 2-5 2s-3.4-.7-5-2Z" fill={skin} />
        <path d="M27 41.5c3.2 1.8 6.8 1.8 10 0V44c-3.2 1.5-6.8 1.5-10 0Z" fill="#000" opacity="0.12" />
        {/* Orelhas */}
        <ellipse cx="19.6" cy="28.5" rx="2.6" ry="3.6" fill={skin} />
        <ellipse cx="44.4" cy="28.5" rx="2.6" ry="3.6" fill={skin} />
        {/* Cabeça */}
        <path d="M20.5 24c0-7.6 5-12.5 11.5-12.5S43.5 16.4 43.5 24v6c0 7.2-5.2 11.5-11.5 11.5S20.5 37.2 20.5 30Z" fill={skin} />
        {/* Cabelo */}
        {style === 0 && (
          <path
            d="M19.8 26.5c-.9-9.4 4.4-16.3 12.6-16.3 7.6 0 12.6 5.2 12 14.8-1.2-3.3-3-5.6-5.5-6.9-4 1.6-9.5 2-14.7 1.2-2.1 1.6-3.5 3.9-4.4 7.2Z"
            fill={hair}
          />
        )}
        {style === 1 && (
          <path
            d="M19.8 26c-1.3-8.8 2.8-15.6 10.2-17.6 3.6-1 8.2-.6 11 1.5 3 2.2 4.4 6.4 3.6 15.2-1.4-4-3.2-6.6-6-7.6-5.6.5-11.4.6-15.4.8-1.6 1.9-2.8 4.4-3.4 7.7Z"
            fill={hair}
          />
        )}
        {style === 2 && (
          <path
            d="M20.6 24.5c.4-7.8 5.3-12.4 11.4-12.4s11 4.6 11.4 12.4c-2.6-4-6.6-6-11.4-6s-8.8 2-11.4 6Z"
            fill={hair}
            opacity="0.85"
          />
        )}
        {/* Sobrancelhas */}
        <path d="M25.2 25.2c1.5-.9 3.2-1 4.6-.4M34.2 24.8c1.4-.6 3.1-.5 4.6.4" stroke={hair} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        {/* Olhos */}
        <circle cx="27.6" cy="28.6" r="1.35" fill="#1D1A17" />
        <circle cx="36.4" cy="28.6" r="1.35" fill="#1D1A17" />
        {/* Barba */}
        {beard === 1 && (
          <path
            d="M21 30.5c.6 6.6 5 11 11 11s10.4-4.4 11-11c-1 2.6-2.6 4.4-4.6 5.4-1.8-1.2-4-1.8-6.4-1.8s-4.6.6-6.4 1.8c-2-1-3.6-2.8-4.6-5.4Z"
            fill={hair}
            opacity="0.9"
          />
        )}
        {beard === 2 && (
          <path
            d="M20.6 28.5c-.2 9.6 4.6 15.5 11.4 15.5s11.6-5.9 11.4-15.5c-1.2 3-3 5.2-5.4 6.2-1.8-1.3-3.8-1.9-6-1.9s-4.2.6-6 1.9c-2.4-1-4.2-3.2-5.4-6.2Z"
            fill={hair}
          />
        )}
        {/* Boca */}
        <path
          d="M29.4 35.6c1.7 1 3.5 1 5.2 0"
          stroke={beard === 2 ? "#F1EBE3" : "#7A3E22"}
          strokeOpacity={beard === 2 ? 0.7 : 0.9}
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}
