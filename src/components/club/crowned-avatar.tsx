import { Crown } from "@/components/club/crown";
import { cn } from "@/lib/utils";

/**
 * Avatar do cliente com a coroa do mês pousada no canto, inclinada −12°.
 * Sem foto, mostra as iniciais. A coroa ocupa 40% do diâmetro — lê-se numa
 * lista a 36px e no pódio a 64px.
 */
export function CrownedAvatar({
  name,
  src,
  size = 48,
  crowned = false,
  animate = false,
  ring,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  crowned?: boolean;
  /** A coroa sobe e brilha uma vez (pódio, celebração). */
  animate?: boolean;
  /** Aro à volta da foto (o 1.º do pódio leva ouro). */
  ring?: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const crown = Math.round(size * 0.4);

  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-full object-cover"
          style={ring ? { boxShadow: `0 0 0 2.5px #fff, 0 0 0 5px ${ring}` } : undefined}
        />
      ) : (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center rounded-full bg-ink font-heading font-semibold text-white"
          style={{
            fontSize: Math.max(11, Math.round(size * 0.36)),
            boxShadow: ring ? `0 0 0 2.5px #fff, 0 0 0 5px ${ring}` : undefined,
          }}
        >
          {initials}
        </span>
      )}
      {crowned && (
        <span
          className="absolute"
          style={{ right: -crown * 0.22, top: -crown * 0.55, transform: "rotate(-12deg)" }}
        >
          <Crown size={crown} animate={animate ? "rise" : "none"} title="Coroa do mês" />
        </span>
      )}
    </span>
  );
}
