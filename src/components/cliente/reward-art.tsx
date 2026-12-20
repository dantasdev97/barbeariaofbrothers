import { normalizeName } from "@/lib/catalog/pontos";
import type { LoyaltyRewardKind } from "@/types/database.types";
import { cn } from "@/lib/utils";

/**
 * Ilustrações das recompensas e dos serviços, no estilo do guia de
 * componentes: traço escuro, laranja da marca e creme. Mais próximas do que
 * se troca de facto (um boné parece um boné) do que os ícones genéricos.
 *
 * O desenho sai do **nome**, porque é só isso que o painel guarda: "Boné Of
 * Brothers" → boné. Sem correspondência, cai no tipo da recompensa.
 */

export type Art =
  | "cap"
  | "shirt"
  | "wax"
  | "powder"
  | "bottle"
  | "gift"
  | "discount"
  | "scissors"
  | "beard"
  | "comb"
  | "plaster"
  | "lotus"
  | "drop"
  | "sparkle"
  | "instagram";

const INK = "#131210";
const BRAND = "#FF9000";
const CREAM = "#F1EBE3";

const has = (n: string, ...words: string[]) => words.some((w) => new RegExp(`(^| )${w}( |$)`).test(n));

/** O desenho de uma recompensa, pelo nome e, sem pistas, pelo tipo. */
export function rewardArt(name: string, kind: LoyaltyRewardKind): Art {
  const n = normalizeName(name);
  if (has(n, "bone", "bones", "chapeu")) return "cap";
  if (has(n, "t shirt", "tshirt", "camisola", "camiseta", "sweat", "hoodie")) return "shirt";
  // "Cera em pó" antes de "cera": os dois nomes começam igual.
  if (has(n, "po", "powder", "talco")) return "powder";
  if (has(n, "cera", "pomada", "gel", "pasta", "argila", "wax")) return "wax";
  if (has(n, "oleo", "balsamo", "shampoo", "champo", "aftershave", "perfume")) return "bottle";
  if (kind === "amount" || kind === "percent" || has(n, "desconto", "vale")) return "discount";
  if (has(n, "barba")) return "beard";
  if (has(n, "corte", "degrade", "cabelo")) return "scissors";
  if (has(n, "sobrancelha", "depilacao", "nariz", "orelhas")) return "plaster";
  if (kind === "service") return "scissors";
  return "gift";
}

/** O desenho de um serviço do programa ("Barba" → barba). */
export function serviceArt(name: string): Art {
  const n = normalizeName(name);
  if (has(n, "barba") && !has(n, "corte")) return "beard";
  if (has(n, "corte", "degrade", "cabelo", "maquina", "tesoura", "infantil", "crianca")) return "scissors";
  if (has(n, "sobrancelha", "sobrancelhas", "depilacao", "nariz", "orelhas", "cera")) return "plaster";
  if (has(n, "relaxamento", "massagem", "spa", "toalha", "ozonio")) return "lotus";
  if (has(n, "lavagem", "hidratacao", "pigmentacao", "coloracao", "madeixas", "platinado")) return "drop";
  if (has(n, "selagem", "botox", "progressiva", "alisamento", "tratamento", "limpeza", "mascara")) return "sparkle";
  if (has(n, "penteado", "styling", "finalizacao")) return "comb";
  return "comb";
}

export function ArtIcon({ art, className }: { art: Art; className?: string }) {
  const stroke = { stroke: INK, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      {art === "cap" && (
        <>
          <path d="M10 30c0-9.5 6.3-16.5 14-16.5S38 20.5 38 30Z" fill={BRAND} {...stroke} />
          <path d="M24 13.5V30" {...stroke} strokeWidth={1.6} opacity={0.45} />
          <path d="M17 16.5c-1.6 3.4-2.4 8-2.4 13.5M31 16.5c1.6 3.4 2.4 8 2.4 13.5" {...stroke} strokeWidth={1.4} opacity={0.35} fill="none" />
          <path d="M7 30h24c6.4 0 10.4 1.7 12 4.4H11.4C8.9 34.4 7 32.6 7 30Z" fill={INK} {...stroke} />
          <circle cx="24" cy="13.2" r="2" fill={INK} />
          <rect x="20.5" y="21" width="7" height="4.5" rx="1.4" fill={CREAM} />
        </>
      )}
      {art === "shirt" && (
        <>
          <path
            d="M17.5 8.5 8 13.6l3.8 8.4 4.2-1.9V40h16V20.1l4.2 1.9 3.8-8.4-9.5-5.1c-1.1 3-3.6 4.9-6.5 4.9s-5.4-1.9-6.5-4.9Z"
            fill={CREAM}
            {...stroke}
          />
          <path d="M17.5 8.5c1.1 3 3.6 4.9 6.5 4.9s5.4-1.9 6.5-4.9" {...stroke} fill="none" />
          <rect x="19.5" y="22" width="9" height="6" rx="1.6" fill={BRAND} stroke={INK} strokeWidth={1.6} />
          <path d="M11.8 22 16 20.1M36.2 22 32 20.1" {...stroke} strokeWidth={1.6} />
        </>
      )}
      {art === "wax" && (
        <>
          <path d="M11 21h26v14.5a5.5 5.5 0 0 1-5.5 5.5h-15a5.5 5.5 0 0 1-5.5-5.5Z" fill={BRAND} {...stroke} />
          <rect x="15" y="26" width="18" height="9" rx="2" fill={CREAM} stroke={INK} strokeWidth={1.4} />
          <path d="M18.5 30.5h11" {...stroke} strokeWidth={1.6} opacity={0.6} />
          <rect x="9.5" y="11" width="29" height="10" rx="3.5" fill={INK} {...stroke} />
          <path d="M14 15.5h20" stroke="#fff" strokeOpacity={0.28} strokeWidth={1.6} strokeLinecap="round" />
        </>
      )}
      {art === "powder" && (
        <>
          <path d="M14 23.5c0-3.3 2.6-6 6-6h8c3.4 0 6 2.7 6 6V38a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4Z" fill={CREAM} />
          <rect x="14" y="26" width="20" height="10" fill={BRAND} />
          <path d="M14 23.5c0-3.3 2.6-6 6-6h8c3.4 0 6 2.7 6 6V38a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4Z" fill="none" {...stroke} />
          <path d="M14 26h20M14 36h20" {...stroke} strokeWidth={1.4} />
          <rect x="18" y="7" width="12" height="8" rx="2.4" fill={INK} {...stroke} />
          <path d="M20 15v2.5h8V15" {...stroke} fill={INK} />
          <circle cx="21.5" cy="10.8" r="0.9" fill="#fff" opacity="0.6" />
          <circle cx="24" cy="10.8" r="0.9" fill="#fff" opacity="0.6" />
          <circle cx="26.5" cy="10.8" r="0.9" fill="#fff" opacity="0.6" />
        </>
      )}
      {art === "bottle" && (
        <>
          <path d="M17 19.5c0-2.5 2-4.5 4.5-4.5h5c2.5 0 4.5 2 4.5 4.5V39a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3Z" fill={BRAND} {...stroke} />
          <rect x="20" y="7" width="8" height="8" rx="1.8" fill={INK} {...stroke} />
          <rect x="17" y="25" width="14" height="10" fill={CREAM} stroke={INK} strokeWidth={1.4} />
        </>
      )}
      {art === "gift" && (
        <>
          <rect x="9.5" y="21" width="29" height="19" rx="2.5" fill={BRAND} {...stroke} />
          <rect x="7.5" y="14.5" width="33" height="7.5" rx="2" fill={BRAND} {...stroke} />
          <path d="M21 14.5h6V40h-6Z" fill={CREAM} {...stroke} />
          <path d="M24 14.5c-2.4-5.6-8.4-7-9.6-3.7-1 2.8 3.6 3.7 9.6 3.7ZM24 14.5c2.4-5.6 8.4-7 9.6-3.7 1 2.8-3.6 3.7-9.6 3.7Z" fill={CREAM} {...stroke} />
        </>
      )}
      {art === "discount" && (
        <>
          <path
            d="M6 15a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v5a4 4 0 0 0 0 8v5a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-5a4 4 0 0 0 0-8Z"
            fill={BRAND}
            {...stroke}
          />
          <path d="M32 13.5v21" stroke={INK} strokeWidth={1.6} strokeDasharray="2.5 3" strokeLinecap="round" />
          <circle cx="15" cy="19.5" r="2.6" fill={CREAM} {...stroke} strokeWidth={1.8} />
          <circle cx="23" cy="28.5" r="2.6" fill={CREAM} {...stroke} strokeWidth={1.8} />
          <path d="M24.5 17.5 13.5 30.5" {...stroke} />
        </>
      )}
      {art === "scissors" && (
        <>
          <path d="M19 29.5 33.5 7.5M29 29.5 14.5 7.5" {...stroke} strokeWidth={2.8} />
          <circle cx="15" cy="35" r="5.5" fill={CREAM} {...stroke} />
          <circle cx="33" cy="35" r="5.5" fill={CREAM} {...stroke} />
          <circle cx="15" cy="35" r="2" fill={BRAND} />
          <circle cx="33" cy="35" r="2" fill={BRAND} />
          <circle cx="24" cy="21.5" r="2.2" fill={BRAND} stroke={INK} strokeWidth={1.6} />
        </>
      )}
      {art === "beard" && (
        <>
          <path
            d="M9 13c0 15.5 6.6 26 15 26s15-10.5 15-26c-3.3 4.6-6.4 6.9-9.6 7.4-1.7-2-3.5-2.9-5.4-2.9s-3.7.9-5.4 2.9C15.4 19.9 12.3 17.6 9 13Z"
            fill={BRAND}
            {...stroke}
          />
          <path d="M16.5 23.5c2.4-2 5-2.6 7.5-1 2.5-1.6 5.1-1 7.5 1-2.6 1.6-5.2 1.6-7.5.2-2.3 1.4-4.9 1.4-7.5-.2Z" fill={INK} {...stroke} strokeWidth={1.4} />
          <path d="M20.5 29.5c2.3 1.3 4.7 1.3 7 0" stroke={CREAM} strokeWidth={2} strokeLinecap="round" fill="none" />
          <path d="M14 27c1 4 3 7.5 5.5 9.5M34 27c-1 4-3 7.5-5.5 9.5" stroke={INK} strokeWidth={1.3} opacity={0.35} strokeLinecap="round" fill="none" />
        </>
      )}
      {art === "comb" && (
        <>
          <rect x="7" y="13" width="34" height="9" rx="3.2" fill={BRAND} {...stroke} />
          {[11, 14.5, 18, 21.5, 25, 28.5, 32, 35.5].map((x, i) => (
            <path key={x} d={`M${x + 0.5} 22v${i % 2 ? 11 : 14}`} {...stroke} strokeWidth={2} />
          ))}
          <path d="M11 17.5h26" stroke={CREAM} strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
        </>
      )}
      {art === "plaster" && (
        <g transform="rotate(-38 24 24)">
          <rect x="5" y="16.5" width="38" height="15" rx="7.5" fill={BRAND} {...stroke} />
          <rect x="17.5" y="16.5" width="13" height="15" fill={CREAM} {...stroke} />
          <circle cx="21.5" cy="21.5" r="1" fill={INK} />
          <circle cx="26.5" cy="21.5" r="1" fill={INK} />
          <circle cx="21.5" cy="26.5" r="1" fill={INK} />
          <circle cx="26.5" cy="26.5" r="1" fill={INK} />
        </g>
      )}
      {art === "lotus" && (
        <>
          <path d="M24 33c-9.6 0-15-5.4-16-13 6.6 0 12.8 3.6 16 13Z" fill={CREAM} {...stroke} />
          <path d="M24 33c9.6 0 15-5.4 16-13-6.6 0-12.8 3.6-16 13Z" fill={CREAM} {...stroke} />
          <path d="M24 9c4.6 5.6 5.8 12.6 0 24-5.8-11.4-4.6-18.4 0-24Z" fill={BRAND} {...stroke} />
          <path d="M11 38.5h26" {...stroke} />
        </>
      )}
      {art === "drop" && (
        <>
          <path d="M24 7c7.6 9.2 12 15.6 12 22a12 12 0 0 1-24 0c0-6.4 4.4-12.8 12-22Z" fill={BRAND} {...stroke} />
          <path d="M18 29.5a6 6 0 0 0 4.5 5.8" stroke={CREAM} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        </>
      )}
      {art === "sparkle" && (
        <>
          <path d="M22 7c1.7 8.6 4.4 11.3 13 13-8.6 1.7-11.3 4.4-13 13-1.7-8.6-4.4-11.3-13-13 8.6-1.7 11.3-4.4 13-13Z" fill={BRAND} {...stroke} />
          <path d="M36 29c.8 3.6 1.9 4.7 5.5 5.5-3.6.8-4.7 1.9-5.5 5.5-.8-3.6-1.9-4.7-5.5-5.5 3.6-.8 4.7-1.9 5.5-5.5Z" fill={CREAM} {...stroke} strokeWidth={1.8} />
        </>
      )}
      {art === "instagram" && (
        <>
          <rect x="8.5" y="8.5" width="31" height="31" rx="9.5" fill={BRAND} {...stroke} />
          <circle cx="24" cy="24" r="7.2" fill={CREAM} {...stroke} />
          <circle cx="32.6" cy="15.4" r="2" fill={INK} />
        </>
      )}
    </svg>
  );
}

/** A ilustração num azulejo de fundo creme. `size` em píxeis. */
export function ArtTile({
  art,
  size = 52,
  className,
  muted,
}: {
  art: Art;
  size?: number;
  className?: string;
  /** Recompensa ainda longe: o azulejo esbate-se, mas continua a ler-se. */
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-[16px] bg-[#F1EBE3] transition-[filter,opacity] duration-300",
        muted && "opacity-60 grayscale-[0.7]",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <ArtIcon art={art} className="h-[72%] w-[72%]" />
    </span>
  );
}
