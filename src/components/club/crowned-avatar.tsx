import { CharacterAvatar } from "@/components/club/character-avatar";
import { Crown } from "@/components/club/crown";
import { cn } from "@/lib/utils";

/**
 * Avatar do cliente: a foto, ou — sem foto — a personagem da casa. Com a
 * coroa do mês, ela pousa **centrada** no topo da cabeça (antes ia de lado,
 * inclinada, e numa lista a 36px parecia um autocolante solto).
 *
 * `animate`:
 * - `"rise"`: a coroa sobe e brilha uma vez (celebração, cartão);
 * - `"drop"`: a coroa cai do alto e assenta com um ressalto (pódio).
 *   `crownDelay` atrasa a queda para depois do avatar entrar.
 */
export function CrownedAvatar({
  name,
  src,
  size = 48,
  crowned = false,
  animate = false,
  crownDelay = 0,
  ring,
  ringGap = "#fff",
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  crowned?: boolean;
  animate?: boolean | "rise" | "drop";
  crownDelay?: number;
  /** Aro à volta da foto (o pódio usa ouro, prata e bronze). */
  ring?: string;
  /** Cor do espaço entre a foto e o aro: a do fundo onde o avatar está. */
  ringGap?: string;
  className?: string;
}) {
  const crown = Math.round(size * 0.5);
  const mode = animate === true ? "rise" : animate || "none";
  const ringStyle = ring ? { boxShadow: `0 0 0 2px ${ringGap}, 0 0 0 ${size >= 56 ? 5 : 4}px ${ring}` } : undefined;

  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-full bg-ink object-cover"
          style={ringStyle}
        />
      ) : (
        <span className="block h-full w-full overflow-hidden rounded-full" style={ringStyle}>
          <CharacterAvatar name={name} size={size} className="block h-full w-full" />
        </span>
      )}
      {crowned && (
        <span
          className={cn(
            "pointer-events-none absolute left-1/2 drop-shadow-[0_2px_3px_rgba(154,80,3,0.45)]",
            mode === "drop" && "crown-drop",
          )}
          style={{
            top: -Math.round(crown * 0.68),
            transform: mode === "drop" ? undefined : "translateX(-50%)",
            animationDelay: mode === "drop" ? `${crownDelay}ms` : undefined,
          }}
        >
          <Crown
            size={crown}
            animate={mode === "rise" ? "rise" : mode === "drop" ? "shine" : "none"}
            shineDelay={crownDelay + 500}
            title="Coroa do mês"
          />
        </span>
      )}
    </span>
  );
}
