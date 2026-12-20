"use client";

import { useRef, useState } from "react";
import {
  Award,
  Check,
  EyeOff,
  SlidersHorizontal,
  Trophy,
  UserRound,
} from "lucide-react";
import { BadgeIcon } from "@/components/club/badge-tile";
import { Crown } from "@/components/club/crown";
import { LevelBadge } from "@/components/club/level-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { LEVELS, type ClubStatus } from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * Apresentação do Of Brothers Club — uma vez por conta, a quem abre o cartão
 * pela primeira vez depois da atualização (cliente novo ou já registado).
 *
 * - Carrossel com `scroll-snap`: desliza com o dedo, com o impulso e a
 *   interrupção nativos; "Seguinte", os segmentos do topo e as setas do
 *   teclado também navegam.
 * - Cada passo tem um painel escuro (o mesmo preto do cartão) cujas peças
 *   entram em cascata quando o passo fica ativo e saem quando deixa de estar
 *   (`.wl-*` em globals.css). Transições, não keyframes: interrompíveis.
 * - O texto adapta-se: quem já tem visitas lê "Novidade no teu cartão" e vê
 *   o nível e as conquistas que já ganhou; quem chega agora lê as boas-vindas.
 * - O último passo é o pedido de autorização do ranking, com "Agora não" ao
 *   mesmo nível de "Sim".
 */

const STEPS = 4;
type Vars = React.CSSProperties & Record<`--${string}`, string | number>;
const at = (i: number, extra?: React.CSSProperties): Vars => ({
  "--i": i,
  ...extra,
});

export function ClubWelcome({
  open,
  status,
  onFinish,
}: {
  open: boolean;
  status: ClubStatus;
  /** `ranking` fica `undefined` se fechou sem responder. */
  onFinish: (ranking?: boolean) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const returning = status.visitsTotal > 0;
  const earned = status.badges.filter((b) => b.earned);
  const last = step === STEPS - 1;

  function go(i: number) {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(STEPS - 1, i));
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollTo({
      left: target * el.clientWidth,
      behavior: reduce ? "auto" : "smooth",
    });
  }

  function onScroll() {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== step) setStep(i);
  }

  const tiles = [...status.badges]
    .sort((a, b) => Number(b.earned) - Number(a.earned))
    .slice(0, 4);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onFinish()}>
      <DialogContent
        sheet
        // O foco entra no carrossel (sem anel visível): as setas do teclado
        // funcionam logo e nenhum botão aparece "selecionado" ao abrir.
        initialFocus={track}
        className="gap-0 overflow-x-hidden px-0 pb-5 pt-5 [@media(max-height:620px)]:pb-3.5 [@media(max-height:620px)]:pt-4"
      >
        <DialogTitle className="sr-only">Of Brothers Club</DialogTitle>
        <DialogDescription className="sr-only">
          Apresentação em quatro passos: o Club, os níveis, as conquistas e o
          ranking do mês.
        </DialogDescription>

        {/* Topo: segmentos (tocáveis) + Saltar. Folga à direita para o X. */}
        <div className="flex items-center gap-3 pl-5 pr-14">
          <div
            className="flex flex-1 gap-1.5"
            role="tablist"
            aria-label="Passos"
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === step}
                aria-label={`Passo ${i + 1} de ${STEPS}`}
                onClick={() => go(i)}
                className="grid h-6 flex-1 place-items-center"
              >
                <span
                  data-done={i <= step}
                  className="wl-seg block h-1 w-full overflow-hidden rounded-full bg-black/10"
                >
                  <span className="block h-full w-full rounded-full bg-ink" />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(STEPS - 1)}
            tabIndex={last ? -1 : 0}
            className={cn(
              "shrink-0 rounded-md px-1 py-1 text-[13.5px] font-medium text-muted-foreground transition-opacity duration-200 active:opacity-60",
              last && "pointer-events-none opacity-0"
            )}
          >
            Saltar
          </button>
        </div>

        <div
          ref={track}
          onScroll={onScroll}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(step + 1);
            if (e.key === "ArrowLeft") go(step - 1);
          }}
          tabIndex={-1}
          className="no-scrollbar mt-4 flex snap-x [@media(max-height:620px)]:mt-3 snap-mandatory overflow-x-auto overscroll-x-contain outline-none"
        >
          {/* 1 — O Club */}
          <Step active={step === 0}>
            <Panel>
              {SPARKS.map((s, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="wl-pop absolute h-2 w-2 rotate-45 rounded-[2px]"
                  style={at(i + 1, {
                    left: `calc(50% + ${s.x})`,
                    top: `calc(50% + ${s.y})`,
                    background: s.c,
                  })}
                />
              ))}
              <span className="wl-pop -mt-6 block" style={at(0)}>
                <Crown size={84} />
              </span>
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
                {[
                  { icon: <Award />, label: "Níveis" },
                  { icon: <Check />, label: "Conquistas" },
                  { icon: <Trophy />, label: "Ranking" },
                ].map((c, i) => (
                  <span
                    key={c.label}
                    className="wl-in inline-flex h-7 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-[12px] font-semibold text-white ring-1 ring-inset ring-white/10 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:text-brand"
                    style={at(i + 3)}
                  >
                    {c.icon}
                    {c.label}
                  </span>
                ))}
              </div>
            </Panel>
            <StepText
              i={2}
              title={
                returning
                  ? "Novidade no teu cartão"
                  : "Bem-vindo ao Of Brothers Club"
              }
              text={
                returning
                  ? "As tuas visitas passam a contar para níveis e conquistas — e o que já fizeste conta desde já."
                  : "Além dos pontos para trocar, cada visita faz-te subir de nível e ganhar conquistas."
              }
            />
          </Step>

          {/* 2 — Níveis */}
          <Step active={step === 1}>
            <Panel>
              <div className="flex w-full flex-col items-center gap-3 px-8 pt-4">
                <div className="flex items-end gap-6">
                  {LEVELS.map((l, i) => {
                    const me = l.key === status.level.key;
                    return (
                      <span
                        key={l.key}
                        className="relative flex flex-col items-center gap-2"
                      >
                        {me && (
                          <span
                            className="wl-pop absolute -top-[22px] rounded-md bg-brand px-1.5 py-0.5 text-[10.5px] font-bold text-ink"
                            style={at(4)}
                          >
                            Tu
                          </span>
                        )}
                        <span className="wl-in" style={at(i)}>
                          <LevelBadge level={l.key} size={me ? 60 : 42} />
                        </span>
                        <span
                          className={cn(
                            "wl-in text-[11.5px] font-semibold tabular-nums",
                            me ? "text-white" : "text-white/55"
                          )}
                          style={at(i)}
                        >
                          {l.minVisits === 0
                            ? "Início"
                            : `${l.minVisits} visitas`}
                        </span>
                      </span>
                    );
                  })}
                </div>
                <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <span
                    className="wl-fill block h-full rounded-full bg-brand"
                    style={at(5, {
                      width: `${status.next ? status.next.pct : 100}%`,
                    })}
                  />
                </span>
              </div>
            </Panel>
            <StepText
              i={3}
              title={
                returning
                  ? `Já estás no nível ${status.level.label}`
                  : "Sobe de nível a cada visita"
              }
              text="Cada dia com um serviço conta como uma visita, nos últimos 12 meses e em qualquer barbearia. Trocar pontos nunca te faz descer."
            />
          </Step>

          {/* 3 — Conquistas */}
          <Step active={step === 2}>
            <Panel>
              <div className="grid grid-cols-4 gap-2.5">
                {tiles.map((b, i) => (
                  <span
                    key={b.id}
                    className={cn(
                      "wl-pop relative grid h-[58px] w-[58px] place-items-center rounded-2xl ring-1 ring-inset",
                      b.earned
                        ? "bg-white/10 text-white ring-white/15"
                        : "text-white/30 ring-white/10"
                    )}
                    style={at(i)}
                  >
                    <BadgeIcon id={b.id} className="h-6 w-6" />
                    {b.earned && (
                      <span
                        className="wl-pop absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-ink ring-2 ring-ink"
                        style={at(i + 4)}
                      >
                        <Check className="h-3 w-3" strokeWidth={3.5} />
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </Panel>
            <StepText
              i={3}
              title={
                earned.length > 0
                  ? `Já tens ${earned.length} ${
                      earned.length === 1 ? "conquista" : "conquistas"
                    }`
                  : "Conquistas pelo caminho"
              }
              text="Primeira visita, 10 visitas, um ano connosco, conhecer outra barbearia… As regras estão sempre à vista no teu cartão."
            />
          </Step>

          {/* 4 — Ranking: pedido de autorização */}
          <Step active={step === 3}>
            <Panel>
              <div className="flex items-end gap-2 pt-6">
                {PODIUM.map((p, i) => (
                  <span
                    key={p.pos}
                    className="flex w-[66px] flex-col items-center"
                  >
                    <span className="relative">
                      {p.pos === 1 && (
                        <span
                          className="wl-pop absolute -top-[22px] left-1/2 -ml-[13px] block"
                          style={at(5)}
                        >
                          <Crown size={26} />
                        </span>
                      )}
                      <span
                        className="wl-in grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white/70"
                        style={at(i + 2, { boxShadow: `0 0 0 2px ${p.ring}` })}
                      >
                        <UserRound className="h-5 w-5" />
                      </span>
                    </span>
                    <span
                      className="wl-grow mt-2 flex w-full justify-center rounded-t-lg pt-1.5 font-heading text-[15px] font-bold"
                      style={at(i, {
                        height: p.h,
                        background: p.bg,
                        color: p.ink,
                      })}
                    >
                      {p.pos}º
                    </span>
                  </span>
                ))}
              </div>
            </Panel>
            <StepText
              i={3}
              title="Queres entrar no ranking do mês?"
              text="Abre em breve. Quem mais visitar a barbearia no mês leva a coroa 👑"
            />
            <ul className="mx-auto mt-3 w-fit space-y-1.5 text-[13px] leading-snug [@media(max-height:620px)]:mt-2 [@media(max-height:620px)]:space-y-1">
              <Fact i={4} icon={<Check />}>
                Só o teu nome abreviado e o nível
              </Fact>
              <Fact i={5} icon={<EyeOff />}>
                Nunca as tuas visitas, datas ou serviços
              </Fact>
              <Fact i={6} icon={<SlidersHorizontal />}>
                Podes mudar quando quiseres
              </Fact>
            </ul>
          </Step>
        </div>

        {/* Altura fixa: a folha não salta quando aparecem os dois botões. */}
        <div className="mt-5 flex min-h-[112px] flex-col justify-end px-5 [@media(max-height:620px)]:mt-4 [@media(max-height:620px)]:min-h-[104px] [&_.btn]:[@media(max-height:620px)]:min-h-12">
          {last ? (
            <div key="choice" className="grid animate-enter-up gap-2">
              <button
                type="button"
                className="btn btn-brand w-full"
                onClick={() => onFinish(true)}
              >
                Sim, quero participar
              </button>
              <button
                type="button"
                className="btn btn-ghost w-full"
                onClick={() => onFinish(false)}
              >
                Agora não
              </button>
            </div>
          ) : (
            <button
              key="next"
              type="button"
              className="btn btn-ink w-full animate-enter-fade"
              onClick={() => go(step + 1)}
            >
              Seguinte
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Posições fixas (nada aleatório → nada de avisos de hidratação).
const SPARKS = [
  { x: "-52px", y: "-30px", c: "#F7C948" },
  { x: "58px", y: "-36px", c: "#FF9000" },
  { x: "-64px", y: "14px", c: "#FF9000" },
  { x: "66px", y: "8px", c: "#F7C948" },
  { x: "-20px", y: "-58px", c: "#FF9000" },
  { x: "30px", y: "-62px", c: "#F7C948" },
];

const PODIUM = [
  { pos: 2, h: 44, bg: "#E9ECF0", ink: "#4B525C", ring: "#C9CED6" },
  { pos: 1, h: 64, bg: "#FBEFC4", ink: "#7A5A08", ring: "#F7C948" },
  { pos: 3, h: 32, bg: "#F3E2D2", ink: "#6E4019", ring: "#B87333" },
];

function Step({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      data-active={active}
      aria-hidden={!active}
      className="flex w-full shrink-0 snap-center snap-always flex-col px-5"
    >
      {children}
    </section>
  );
}

/** O "palco" de cada passo: o preto do cartão com o brilho laranja. */
function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid h-[clamp(132px,24vh,190px)] place-items-center overflow-hidden rounded-[22px] bg-ink [@media(max-height:620px)]:[zoom:0.8]">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/25 blur-3xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-brand/10 blur-3xl"
      />
      {children}
    </div>
  );
}

function StepText({
  title,
  text,
  i,
}: {
  title: string;
  text: string;
  i: number;
}) {
  return (
    <div className="mt-5 flex flex-1 flex-col justify-center text-center [@media(max-height:620px)]:mt-4">
      <h3
        className="wl-in font-heading text-[22px] [@media(max-height:620px)]:text-[20px] font-bold leading-tight tracking-[-0.02em] [text-wrap:balance]"
        style={at(i)}
      >
        {title}
      </h3>
      <p
        className="wl-in mx-auto mt-2 max-w-[34ch] text-[14.5px] leading-relaxed text-muted-foreground [@media(max-height:620px)]:mt-1.5 [@media(max-height:620px)]:text-[13.5px] [@media(max-height:620px)]:leading-snug"
        style={at(i + 1)}
      >
        {text}
      </p>
    </div>
  );
}

function Fact({
  icon,
  i,
  children,
}: {
  icon: React.ReactNode;
  i: number;
  children: React.ReactNode;
}) {
  return (
    <li className="wl-in flex items-center gap-2.5" style={at(i)}>
      <span
        aria-hidden
        className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand/12 text-brand-ink [&_svg]:h-3.5 [&_svg]:w-3.5"
      >
        {icon}
      </span>
      {children}
    </li>
  );
}
