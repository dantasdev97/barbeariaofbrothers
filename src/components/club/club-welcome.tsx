"use client";

import { useRef, useState } from "react";
import { Check, EyeOff, SlidersHorizontal } from "lucide-react";
import { BadgeIcon } from "@/components/club/badge-tile";
import { Crown } from "@/components/club/crown";
import { LevelBadge } from "@/components/club/level-badge";
import { RankRow } from "@/components/club/rank";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LEVELS, type ClubStatus } from "@/lib/club/levels";
import { rankName } from "@/lib/club/preferences";
import { cn } from "@/lib/utils";

/**
 * Apresentação do Of Brothers Club — aparece uma vez, a quem abre o cartão
 * pela primeira vez depois da atualização.
 *
 * Quatro passos num carrossel com `scroll-snap`: desliza-se com o dedo (com
 * o impulso e a interrupção nativos do telemóvel) ou com "Seguinte". O último
 * passo é o pedido de autorização para o ranking — explícito, com o que se
 * mostra e o que nunca se mostra, e com "Agora não" ao mesmo nível.
 */

const STEPS = 4;

export function ClubWelcome({
  open,
  name,
  status,
  onFinish,
}: {
  open: boolean;
  /** Nome completo; no exemplo do ranking aparece abreviado. */
  name: string;
  status: ClubStatus;
  /** `ranking` fica `undefined` se saltou sem responder. */
  onFinish: (ranking?: boolean) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  function go(i: number) {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  function onScroll() {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== step) setStep(i);
  }

  const earnedFirst = [...status.badges].sort((a, b) => Number(b.earned) - Number(a.earned)).slice(0, 4);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onFinish()}>
      <DialogContent sheet className="gap-0 overflow-hidden px-0 pb-5">
        <DialogTitle className="sr-only">Bem-vindo ao Of Brothers Club</DialogTitle>
        <DialogDescription className="sr-only">
          Apresentação em quatro passos: o Club, os níveis, as conquistas e o ranking do mês.
        </DialogDescription>

        <div className="flex items-center justify-between px-5">
          <Dots step={step} onPick={go} />
          {step < STEPS - 1 && (
            <button
              type="button"
              onClick={() => go(STEPS - 1)}
              className="mr-8 rounded-md px-2 py-1 text-[13.5px] font-medium text-muted-foreground transition-opacity active:opacity-60"
            >
              Saltar
            </button>
          )}
        </div>

        <div
          ref={track}
          onScroll={onScroll}
          className="no-scrollbar mt-3 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {/* 1 — O Club */}
          <Step>
            <div className="grid h-[112px] place-items-center">
              {step === 0 && <Crown size={92} animate="rise" />}
            </div>
            <StepText
              title="Bem-vindo ao Of Brothers Club"
              text="O teu cartão ficou melhor. Além dos pontos para trocar, agora tens nível e conquistas — tudo pelas visitas que já fazes."
            />
          </Step>

          {/* 2 — Níveis */}
          <Step>
            <ul className="flex h-[112px] items-end justify-center gap-5">
              {LEVELS.map((l) => (
                <li key={l.key} className="flex flex-col items-center gap-1.5">
                  <LevelBadge level={l.key} size={l.key === status.level.key ? 56 : 44} />
                  <span
                    className={cn(
                      "text-[12.5px] font-semibold",
                      l.key === status.level.key ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {l.label}
                  </span>
                  <span className="text-[11.5px] tabular-nums text-muted-foreground">
                    {l.minVisits === 0 ? "início" : `${l.minVisits} visitas`}
                  </span>
                </li>
              ))}
            </ul>
            <StepText
              title={`Estás no nível ${status.level.label}`}
              text="Cada dia com um serviço conta como uma visita, nos últimos 12 meses e em qualquer barbearia. Trocar pontos nunca te faz descer."
            />
          </Step>

          {/* 3 — Conquistas */}
          <Step>
            <div className="grid h-[112px] grid-cols-4 content-center gap-2 px-1">
              {earnedFirst.map((b) => (
                <span
                  key={b.id}
                  className={cn(
                    "grid aspect-square place-items-center rounded-2xl border",
                    b.earned ? "border-border/70 bg-white text-ink" : "border-dashed border-border text-muted-foreground/45",
                  )}
                >
                  <BadgeIcon id={b.id} className="h-7 w-7" />
                </span>
              ))}
            </div>
            <StepText
              title="Conquistas pelo caminho"
              text="Primeira visita, 10 visitas, um ano connosco, conhecer outra barbearia… As regras estão sempre à vista no teu cartão."
            />
          </Step>

          {/* 4 — Ranking: pedido de autorização */}
          <Step>
            <div className="flex h-[112px] flex-col justify-center">
              <ul className="overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
                <RankRow entry={{ position: 1, name: rankName(name), level: status.level.key, crowned: true, isMe: true }} />
              </ul>
            </div>
            <StepText
              title="Queres entrar no ranking do mês?"
              text="Abre em breve: quem mais visitar a barbearia no mês fica com a coroa 👑. Participar é opcional."
            />
            <ul className="mx-auto mt-4 max-w-[34ch] space-y-2 text-[13.5px] leading-snug">
              <Fact icon={<Check />}>Aparece só o teu nome abreviado e o nível</Fact>
              <Fact icon={<EyeOff />}>Nunca mostramos visitas, datas ou serviços</Fact>
              <Fact icon={<SlidersHorizontal />}>Podes mudar quando quiseres, no cartão</Fact>
            </ul>
          </Step>
        </div>

        {/* Altura fixa: a folha não salta quando aparecem os dois botões. */}
        <div className="mt-6 flex min-h-[104px] flex-col justify-end px-5">
          {step < STEPS - 1 ? (
            <button type="button" className="btn btn-ink w-full" onClick={() => go(step + 1)}>
              Seguinte
            </button>
          ) : (
            <div className="grid gap-2">
              <button type="button" className="btn btn-brand w-full" onClick={() => onFinish(true)}>
                Sim, quero participar
              </button>
              <button type="button" className="btn btn-ghost w-full" onClick={() => onFinish(false)}>
                Agora não
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Step({ children }: { children: React.ReactNode }) {
  return <section className="w-full shrink-0 snap-center snap-always px-5">{children}</section>;
}

function StepText({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-5 text-center">
      <h3 className="font-heading text-[22px] font-bold leading-tight tracking-[-0.02em] [text-wrap:balance]">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-[34ch] text-[14.5px] leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/12 text-brand-ink [&_svg]:h-3.5 [&_svg]:w-3.5">
        {icon}
      </span>
      {children}
    </li>
  );
}

function Dots({ step, onPick }: { step: number; onPick: (i: number) => void }) {
  return (
    <div className="flex items-center gap-1.5" role="tablist" aria-label="Passos">
      {Array.from({ length: STEPS }, (_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === step}
          aria-label={`Passo ${i + 1} de ${STEPS}`}
          onClick={() => onPick(i)}
          className="grid h-6 place-items-center"
        >
          <span
            className={cn(
              "block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out-strong",
              i === step ? "w-5 bg-ink" : "w-1.5 bg-black/15",
            )}
          />
        </button>
      ))}
    </div>
  );
}
