"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Crown as CrownIcon, Loader2, Trophy, UsersRound } from "lucide-react";
import { CrownedAvatar } from "@/components/club/crowned-avatar";
import { LevelBadge } from "@/components/club/level-badge";
import type { RankEntry } from "@/components/club/rank";
import { LEVEL_BY_KEY } from "@/lib/club/levels";
import { monthName } from "@/lib/club/month";
import type { PublicRanking } from "@/lib/club/ranking";
import { cn } from "@/lib/utils";

/**
 * O ranking do mês dentro do cartão: pódio animado, a lista toda e quem
 * ainda está à espera da primeira visita.
 *
 * Privacidade igual à da página pública: dos outros só nome abreviado,
 * avatar e nível. As visitas só aparecem na linha do próprio.
 */

/** Ouro, prata e bronze: os gradientes do guia de componentes. */
const METAL = {
  1: { from: "#F7C948", to: "#E8A41E", ink: "#6B4A04", ring: "#F7C948", label: "Ouro" },
  2: { from: "#D0D5DD", to: "#8E9BA3", ink: "#3A4049", ring: "#C9CED6", label: "Prata" },
  3: { from: "#B87333", to: "#8C5523", ink: "#3D2209", ring: "#B87333", label: "Bronze" },
} as const;

/**
 * Cascata, de 3.º para 1.º: pedestal cresce, avatar salta, a coroa cai.
 * Em ms desde que o pódio entra no ecrã.
 */
const TIMING = {
  3: { grow: 0, pop: 360 },
  2: { grow: 110, pop: 470 },
  1: { grow: 220, pop: 600 },
} as const;
const CROWN_AT = 900;

const PEDESTAL_H = { 1: 104, 2: 78, 3: 60 } as const;
const AVATAR = { 1: 76, 2: 58, 3: 58 } as const;

/** Faíscas à volta do 1.º: posições fixas (nada aleatório → nada de hidratação). */
const TWINKLES = [
  { x: -54, y: -6, s: 8, d: 1250 },
  { x: 50, y: -18, s: 10, d: 1500 },
  { x: -40, y: 44, s: 6, d: 1800 },
  { x: 58, y: 36, s: 7, d: 1350 },
  { x: -8, y: -58, s: 6, d: 1650 },
  { x: 30, y: -50, s: 5, d: 2000 },
];

/** Linhas visíveis antes de "Ver todos" (do 4.º ao 10.º). */
const PREVIEW = 7;

export function RankingBoard({
  ranking,
  unitName,
  optedIn,
  excluded,
  onJoin,
  joining,
}: {
  ranking: PublicRanking;
  unitName: string;
  optedIn: boolean;
  excluded: boolean;
  /** Entrar no ranking a partir daqui (o mesmo interruptor do Club). */
  onJoin: () => void;
  joining: boolean;
}) {
  const month = monthName(ranking.month);
  const entries = ranking.entries;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const [showAll, setShowAll] = useState(false);
  const visibleRest = showAll ? rest : rest.slice(0, PREVIEW);
  const total = entries.length + ranking.waiting.length;
  const me = ranking.me;
  // A linha do próprio quando está escondida pelo "Ver todos".
  const meHidden =
    !showAll && me?.entry && me.entry.position > 3 + PREVIEW ? me.entry : null;

  return (
    <section id="ranking" aria-labelledby="ranking-title" className="scroll-mt-24">
      <div className="mb-2.5 flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand-ink">
            Ranking do mês · {unitName}
          </p>
          <h2
            id="ranking-title"
            className="mt-0.5 font-heading text-[24px] font-bold leading-tight tracking-[-0.025em] first-letter:uppercase"
          >
            {month}
          </h2>
        </div>
        {ranking.available && (
          <div className="flex shrink-0 flex-col items-end gap-1 text-[12.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full bg-bg-surface px-2.5 py-1 font-semibold text-foreground">
              <UsersRound aria-hidden className="h-3.5 w-3.5" />
              {total} {total === 1 ? "participante" : "participantes"}
            </span>
            <span className="tabular-nums">
              {ranking.daysLeft === 1 ? "Último dia" : `Faltam ${ranking.daysLeft} dias`}
            </span>
          </div>
        )}
      </div>

      {!ranking.available ? (
        <Empty icon={<Trophy />} title="O ranking abre em breve">
          Entretanto, cada visita já conta para o teu nível.
        </Empty>
      ) : entries.length === 0 ? (
        <Empty icon={<CrownIcon />} title="A coroa está livre">
          {optedIn
            ? `Os primeiros pontos de ${month} põem-te no topo.`
            : `Ninguém ganhou pontos ainda em ${month}. Entra e sê o primeiro.`}
        </Empty>
      ) : (
        <Podium top3={top3} month={month} />
      )}

      {ranking.available && !optedIn && !excluded && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand/[0.07] p-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-brand">
            <Trophy aria-hidden className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold">Ainda não estás no ranking</span>
            <span className="block text-[13px] text-muted-foreground">
              Só o nome abreviado e o nível. Sais quando quiseres.
            </span>
          </span>
          <button
            type="button"
            onClick={onJoin}
            disabled={joining}
            className="btn btn-ink h-10 shrink-0 px-4 text-[14px]"
          >
            {joining ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : "Entrar"}
          </button>
        </div>
      )}

      {excluded && (
        <p className="mt-3 rounded-2xl bg-bg-surface p-4 text-[14px] text-muted-foreground">
          De momento estás fora do ranking desta barbearia. Fala connosco na próxima visita.
        </p>
      )}

      {(visibleRest.length > 0 || meHidden) && (
        <ol
          aria-label={`Classificação de ${month}, do 4.º lugar em diante`}
          className="mt-3 overflow-hidden rounded-2xl border border-border/70 bg-card"
        >
          {visibleRest.map((e, i) => (
            <BoardRow key={`${e.position}-${e.name}`} entry={e} index={i} />
          ))}
          {meHidden && <BoardRow entry={meHidden} index={0} separated />}
        </ol>
      )}

      {rest.length > PREVIEW && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-brand-ink transition-colors active:bg-black/[0.04]"
        >
          {showAll ? "Mostrar menos" : `Ver todos (${entries.length})`}
          <ChevronDown
            aria-hidden
            className={cn("h-4 w-4 transition-transform duration-200", showAll && "rotate-180")}
          />
        </button>
      )}

      {ranking.waiting.length > 0 && (
        <Waiting people={ranking.waiting} month={month} />
      )}

      {ranking.lastCrown && (
        <p className="mt-3 flex items-center gap-2 px-1 text-[13.5px] text-muted-foreground">
          <CrownIcon aria-hidden className="h-4 w-4 shrink-0 text-brand-ink" />
          <span className="min-w-0">
            Coroa de {monthName(ranking.lastCrown.month)}:{" "}
            <span className="font-semibold text-foreground">{ranking.lastCrown.names.join(", ")}</span>
          </span>
        </p>
      )}
    </section>
  );
}

/**
 * O pódio. Fica parado no primeiro fotograma até entrar no ecrã — está abaixo
 * da dobra, e a cascata a correr sem ninguém a ver era desperdiçada.
 */
export function Podium({
  top3,
  month,
  anonymous = false,
}: {
  top3: RankEntry[];
  month: string;
  /**
   * Sem nomes nem fotos: só a personagem e o nível. Para páginas abertas a
   * motores de busca (`/programa`), onde os nomes de clientes não devem ir.
   */
  anonymous?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Mexe no atributo diretamente: é o CSS que solta as animações, e um
  // re-render do pódio inteiro só para isso não traz nada.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const play = () => {
      el.dataset.play = "true";
    };
    if (typeof IntersectionObserver === "undefined") {
      play();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const by = (p: 1 | 2 | 3) => top3.find((e) => e.position === p);

  return (
    <div
      ref={ref}
      data-play="false"
      className="podium-stage relative isolate overflow-hidden rounded-[28px] bg-ink px-3 pt-14 text-white shadow-[0_30px_60px_-34px_rgba(19,18,16,0.6)]"
    >
      {/* Luz por trás do 1.º: um halo quente e raios lentos. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex justify-center">
        <div
          className="podium-glow mt-2 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(255,144,0,0.42)_0%,rgba(255,144,0,0.12)_45%,transparent_70%)]"
          style={{ animationDelay: "650ms" }}
        />
      </div>
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[86px] -z-10 -translate-x-1/2 -translate-y-1/2">
        <div
          className="podium-rays h-[300px] w-[300px] rounded-full opacity-70 [mask-image:radial-gradient(circle,#000_18%,transparent_68%)]"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(247,201,72,0.22) 0deg 7deg, transparent 7deg 22.5deg)",
            animationDelay: "700ms, 700ms",
          }}
        />
      </div>
      {/* Pontos de luz no fundo, parados: dão textura sem distrair. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.35)_1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,#000,transparent_65%)]"
      />

      <ol className="grid grid-cols-3 items-end gap-2" aria-label={`Pódio de ${month}`}>
        {([2, 1, 3] as const).map((p) => {
          const e = by(p);
          const m = METAL[p];
          const t = TIMING[p];
          return (
            <li key={p} className="flex min-w-0 flex-col items-center" aria-label={e ? `${p}.º lugar: ${e.name}` : `${p}.º lugar livre`}>
              <div
                className="podium-pop relative flex flex-col items-center"
                style={{ animationDelay: `${t.pop}ms` }}
              >
                {p === 1 &&
                  TWINKLES.map((s, i) => (
                    <span
                      key={i}
                      aria-hidden
                      className="podium-twinkle absolute left-1/2 top-1/2 rounded-[2px] bg-[#FFD86B] shadow-[0_0_8px_rgba(255,216,107,0.9)]"
                      style={{
                        width: s.s,
                        height: s.s,
                        marginLeft: s.x - s.s / 2,
                        marginTop: s.y - s.s / 2 - 22,
                        animationDelay: `${s.d}ms`,
                      }}
                    />
                  ))}
                {e ? (
                  <>
                    <CrownedAvatar
                      name={e.name}
                      src={anonymous ? null : e.avatar}
                      size={AVATAR[p]}
                      crowned={p === 1}
                      animate={p === 1 ? "drop" : false}
                      crownDelay={CROWN_AT}
                      ring={m.ring}
                      ringGap="#131210"
                    />
                    <span
                      aria-hidden
                      className="relative z-10 -mt-3 grid h-6 w-6 place-items-center rounded-full font-heading text-[12px] font-bold shadow-[0_2px_6px_rgba(0,0,0,0.35)] ring-2 ring-ink"
                      style={{
                        background: `linear-gradient(135deg, ${m.from}, ${m.to})`,
                        color: m.ink,
                      }}
                    >
                      {p}
                    </span>
                  </>
                ) : (
                  <span
                    aria-hidden
                    className="grid place-items-center rounded-full border-2 border-dashed border-white/20 text-white/30"
                    style={{ width: AVATAR[p] - 8, height: AVATAR[p] - 8 }}
                  >
                    ?
                  </span>
                )}
              </div>

              <div className="mt-2 flex w-full min-w-0 flex-col items-center px-0.5 text-center">
                <span className="w-full truncate text-[13.5px] font-semibold leading-tight">
                  {e ? (anonymous ? `${p}.º lugar` : e.name) : "Livre"}
                </span>
                {e && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-white/60">
                    <LevelBadge level={e.level} size={13} />
                    {e.isMe ? (
                      <span className="rounded-full bg-brand px-1.5 py-px text-[10.5px] font-bold text-ink">Tu</span>
                    ) : (
                      LEVEL_BY_KEY[e.level].label
                    )}
                  </span>
                )}
              </div>

              {/* Pedestal: metal com luz no topo e o lugar gravado. */}
              <div
                className="podium-grow relative mt-2.5 w-full overflow-hidden rounded-t-[14px]"
                style={{
                  height: PEDESTAL_H[p],
                  background: `linear-gradient(180deg, ${m.from} 0%, ${m.to} 100%)`,
                  animationDelay: `${t.grow}ms`,
                  boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.55), inset 0 -12px 18px rgba(0,0,0,0.18)",
                }}
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent"
                />
                <span
                  aria-hidden
                  className="relative block pt-2.5 text-center font-heading font-bold leading-none tracking-[-0.03em]"
                  style={{
                    color: m.ink,
                    fontSize: p === 1 ? 40 : 30,
                    textShadow: "0 1px 0 rgba(255,255,255,0.45)",
                  }}
                >
                  {p}
                </span>
                {p === 1 && (
                  <span
                    aria-hidden
                    className="club-shine animate-shine-once absolute inset-y-0 -left-1/2 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                    style={{ animationDelay: `${CROWN_AT + 300}ms` }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function BoardRow({
  entry,
  index,
  separated,
}: {
  entry: RankEntry;
  index: number;
  separated?: boolean;
}) {
  const { position, name, avatar, level, crowned, isMe, detail } = entry;
  return (
    <li
      className={cn(
        "relative flex min-h-[64px] animate-[enter-up_320ms_var(--ease-out-strong)_both] items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0",
        isMe && "bg-brand/[0.08]",
        separated && "border-t-2 border-dashed border-t-border",
      )}
      style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
    >
      {isMe && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand" />}
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-bg-surface font-heading text-[14px] font-bold tabular-nums">
        {position}
      </span>
      <span className={cn(crowned && "pt-2.5")}>
        <CrownedAvatar name={name} src={avatar} size={40} crowned={crowned} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold">{name}</span>
          {isMe && (
            <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-ink">Tu</span>
          )}
        </span>
        <span className="mt-0.5 flex items-center gap-1 text-[12.5px] text-muted-foreground">
          <LevelBadge level={level} size={13} />
          {LEVEL_BY_KEY[level].label}
          {isMe && detail && <span className="tabular-nums"> · {detail}</span>}
          {crowned && <span> · coroa do mês passado</span>}
        </span>
      </span>
      <span className="sr-only">{position}.º lugar</span>
    </li>
  );
}

/** Quem participa mas ainda não veio este mês: rostos em fila e a lista ao abrir. */
export function Waiting({ people, month }: { people: RankEntry[]; month: string }) {
  const [open, setOpen] = useState(false);
  const onToggle = () => setOpen((v) => !v);
  const faces = people.slice(0, 5);
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-border/70 bg-card">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-black/[0.03]"
      >
        <span className="flex shrink-0 -space-x-2.5">
          {faces.map((p, i) => (
            <span key={`${p.name}-${i}`} className="rounded-full ring-2 ring-card">
              <CrownedAvatar name={p.name} src={p.avatar} size={30} />
            </span>
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-semibold">
            {people.length} à espera dos primeiros pontos
          </span>
          <span className="block text-[12.5px] text-muted-foreground">
            Ainda sem pontos em {month}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn("h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      {open && (
        <ul className="border-t border-border/70">
          {people.map((p, i) => (
            <li
              key={`${p.name}-${i}`}
              className={cn(
                "flex animate-[enter-up_260ms_var(--ease-out-strong)_both] items-center gap-3 px-4 py-2.5",
                p.isMe && "bg-brand/[0.08]",
              )}
              style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}
            >
              <CrownedAvatar name={p.name} src={p.avatar} size={34} />
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">{p.name}</span>
              {p.isMe && (
                <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-ink">Tu</span>
              )}
              <LevelBadge level={p.level} size={18} title={`Nível ${LEVEL_BY_KEY[p.level].label}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Empty({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-9 text-center text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 -translate-y-1/3 rounded-full bg-brand/25 blur-3xl"
      />
      <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-brand [&_svg]:h-7 [&_svg]:w-7">
        {icon}
      </span>
      <p className="relative mt-4 text-[18px] font-bold tracking-[-0.02em]">{title}</p>
      <p className="relative mx-auto mt-1.5 max-w-[30ch] text-[14px] text-white/70">{children}</p>
    </div>
  );
}
