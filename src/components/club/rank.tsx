import { CrownedAvatar } from "@/components/club/crowned-avatar";
import { LevelBadge } from "@/components/club/level-badge";
import { LEVEL_BY_KEY, type LevelKey } from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * Ranking mensal do Club (fase 3).
 *
 * Privacidade por desenho: uma linha leva posição, nome abreviado ("Rui M."),
 * avatar e nível — **nunca** visitas, datas ou serviços de outra pessoa. Só a
 * linha do próprio (`isMe`) pode mostrar a contagem, e só a ele.
 */

export type RankEntry = {
  position: number;
  /** Já abreviado por quem chama: "Rui M." */
  name: string;
  avatar?: string | null;
  level: LevelKey;
  crowned?: boolean;
  isMe?: boolean;
  /** Só na linha do próprio: "8 visitas". */
  detail?: string;
};

export function RankRow({ entry }: { entry: RankEntry }) {
  const { position, name, avatar, level, crowned, isMe, detail } = entry;
  return (
    <li
      className={cn(
        "flex min-h-[60px] items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0",
        isMe && "bg-brand/[0.07]",
      )}
    >
      <span
        className={cn(
          "w-7 shrink-0 font-heading text-[17px] font-bold tabular-nums",
          position === 1 ? "text-brand-ink" : "text-foreground",
        )}
      >
        {position}º
      </span>
      <CrownedAvatar name={name} src={avatar} size={36} crowned={crowned} />
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-[15px] font-medium">{name}</span>
        {isMe && (
          <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-ink">Tu</span>
        )}
      </span>
      {isMe && detail && (
        <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{detail}</span>
      )}
      <LevelBadge level={level} size={22} title={`Nível ${LEVEL_BY_KEY[level].label}`} />
    </li>
  );
}

const PODIUM = {
  1: { h: "h-24", tone: "bg-[#FBEFC4] text-[#7A5A08]", ring: "#F7C948", avatar: 60, delay: 120 },
  2: { h: "h-16", tone: "bg-[#E9ECF0] text-[#4B525C]", ring: "#C9CED6", avatar: 48, delay: 60 },
  3: { h: "h-12", tone: "bg-[#F3E2D2] text-[#6E4019]", ring: "#B87333", avatar: 48, delay: 0 },
} as const;

/**
 * Pódio do top 3: o 1.º ao centro e mais alto, com a coroa a pousar.
 * Entram em cascata de 3.º para 1.º (60ms entre cada). Cabe em 360px.
 */
export function Podium({ top3 }: { top3: RankEntry[] }) {
  const by = (p: 1 | 2 | 3) => top3.find((e) => e.position === p);
  return (
    <ol className="grid grid-cols-3 items-end gap-2" aria-label="Pódio do mês">
      {([2, 1, 3] as const).map((p) => {
        const e = by(p);
        const s = PODIUM[p];
        return (
          <li
            key={p}
            className="flex min-w-0 animate-[enter-up_420ms_var(--ease-out-strong)_both] flex-col items-center"
            style={{ animationDelay: `${s.delay}ms` }}
          >
            {e ? (
              <>
                <CrownedAvatar
                  name={e.name}
                  src={e.avatar}
                  size={s.avatar}
                  crowned={p === 1}
                  animate={p === 1}
                  ring={s.ring}
                />
                <span className="mt-2 w-full truncate text-center text-[13px] font-semibold">
                  {e.name}
                  {e.isMe && <span className="text-brand-ink"> · Tu</span>}
                </span>
              </>
            ) : (
              <span className="h-12 w-12 rounded-full border-2 border-dashed border-border" aria-hidden />
            )}
            <span
              className={cn(
                "mt-2 flex w-full items-start justify-center rounded-t-xl pt-2 font-heading text-[20px] font-bold",
                s.h,
                s.tone,
              )}
            >
              {p}º
            </span>
          </li>
        );
      })}
    </ol>
  );
}
