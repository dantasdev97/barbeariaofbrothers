"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Crown, Eye, Trophy } from "lucide-react";
import { RankingBoard } from "@/components/club/ranking-board";
import type { PublicRanking } from "@/lib/club/ranking";
import { toast } from "sonner";
import { AppGroup, AppIcon, AppRow } from "@/components/cliente/app-ui";
import { ClubWelcome } from "@/components/club/club-welcome";
import { saveClubPrefs } from "@/components/club/save-club-prefs";
import { CLUB_TOUR, type ClubPrefs } from "@/lib/club/preferences";
import type { ClubRankingSummary } from "@/lib/club/summary";
import { BadgeIcon, BadgeTile } from "@/components/club/badge-tile";
import { LevelBadge } from "@/components/club/level-badge";
import { LevelProgress } from "@/components/club/level-progress";
import { LevelRing } from "@/components/club/level-ring";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LEVELS,
  LEVEL_BY_KEY,
  type BadgeId,
  type ClubBadge,
  type ClubStatus,
  type LevelKey,
} from "@/lib/club/levels";
import { cn } from "@/lib/utils";

/**
 * O Of Brothers Club dentro do cartão (`/minha-conta`): o nível com o
 * progresso, as conquistas e — uma vez por conquista — a celebração.
 *
 * O que já foi celebrado fica no `localStorage` deste aparelho. Na primeira
 * vez que alguém abre o cartão com o Club, tudo o que já tinha é marcado
 * como visto em silêncio: ninguém quer cinco celebrações seguidas por coisas
 * antigas.
 */

type Seen = { level: LevelKey; badges: BadgeId[] };
const KEY = "bof.club.seen.v1";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
const readRaw = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
function writeSeen(value: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* modo privado: sem memória, sem celebração repetida nesta sessão */
  }
  listeners.forEach((l) => l());
}
function parseSeen(raw: string): Seen | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Seen;
    return v && LEVEL_BY_KEY[v.level] && Array.isArray(v.badges) ? v : null;
  } catch {
    return null;
  }
}

type Moment =
  | { kind: "level"; level: LevelKey }
  | { kind: "badge"; badge: ClubBadge };

function pendingMoment(status: ClubStatus, seen: Seen | null): Moment | null {
  if (!seen) return null;
  const rank = (k: LevelKey) => LEVELS.findIndex((l) => l.key === k);
  if (rank(status.level.key) > rank(seen.level)) return { kind: "level", level: status.level.key };
  const fresh = status.badges.find((b) => b.earned && !seen.badges.includes(b.id));
  return fresh ? { kind: "badge", badge: fresh } : null;
}

const snapshotOf = (status: ClubStatus): Seen => ({
  level: status.level.key,
  badges: status.badges.filter((b) => b.earned).map((b) => b.id),
});

export function ClubSection({
  status,
  prefs,
  ranking: board,
  fullRanking,
  me,
}: {
  status: ClubStatus;
  prefs: ClubPrefs;
  /** Ranking do mês na unidade do cartão; `null` sem unidade. */
  ranking?: ClubRankingSummary | null;
  /** O quadro todo (pódio, lista, à espera), mostrado logo no cartão. */
  fullRanking?: PublicRanking | null;
  /** Nome, foto e coroa do cliente (o passo do cartão nas novidades). */
  me?: { name: string; src: string | null; crowned: boolean };
}) {
  const router = useRouter();
  // "__server" no servidor e na hidratação: nada de celebração até o
  // browser dizer o que já viu.
  const raw = useSyncExternalStore(subscribe, readRaw, () => "__server");
  const hydrated = raw !== "__server";
  const seen = hydrated ? parseSeen(raw) : null;

  const [levelsOpen, setLevelsOpen] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);

  // Apresentação: uma vez por versão e por conta (guardado na conta, vale em
  // todos os aparelhos). Quem nunca viu o Club recebe a apresentação toda;
  // quem já viu uma versão anterior recebe só as novidades. Fecha logo; o
  // pedido ao servidor vai em segundo plano.
  const tourMode = prefs.onboarded ? "update" : "welcome";
  const [welcomeDone, setWelcomeDone] = useState(prefs.tour >= CLUB_TOUR);
  const [ranking, setRanking] = useState<boolean | null>(prefs.ranking);
  const [savingRanking, setSavingRanking] = useState(false);

  function finishWelcome(choice?: boolean) {
    setWelcomeDone(true);
    if (typeof choice === "boolean") setRanking(choice);
    markSeen();
    saveClubPrefs({
      onboarded: tourMode === "welcome" ? true : undefined,
      tour: CLUB_TOUR,
      ranking: choice,
    })
      // A posição no ranking é calculada no servidor com a escolha atual.
      .then(() => choice === true && router.refresh())
      .catch(() => {
        /* sem rede: volta a aparecer na próxima visita, nada se perde */
      });
    if (choice === true) toast.success("Estás no ranking do mês", { description: "Podes sair quando quiseres, aqui no cartão." });
  }

  async function toggleRanking(): Promise<boolean> {
    const next = !ranking;
    setRanking(next);
    setSavingRanking(true);
    try {
      await saveClubPrefs({ ranking: next });
      router.refresh();
      return true;
    } catch {
      setRanking(!next);
      toast.error("Não foi possível guardar. Tenta outra vez.");
      return false;
    } finally {
      setSavingRanking(false);
    }
  }

  // Primeira visita ao Club neste aparelho: regista o que já existe.
  useEffect(() => {
    if (hydrated && !seen) writeSeen(snapshotOf(status));
  }, [hydrated, seen, status]);

  // Nada de celebração por cima da apresentação.
  const moment = hydrated && welcomeDone ? pendingMoment(status, seen) : null;
  // Os distintivos que ainda não foram abertos levam o selo "Novo".
  const newIds = new Set(
    seen ? status.badges.filter((b) => b.earned && !seen.badges.includes(b.id)).map((b) => b.id) : [],
  );

  const ordered = [...status.badges].sort((a, b) => Number(b.earned) - Number(a.earned));
  const earnedCount = status.badges.filter((b) => b.earned).length;

  function markSeen() {
    writeSeen(snapshotOf(status));
  }

  return (
    <>
      <AppGroup label="Of Brothers Club">
        {status.next ? (
          <AppRow
            icon={<LevelBadge level={status.level.key} size={36} />}
            title={`Nível ${status.level.label}`}
            onClick={() => setLevelsOpen(true)}
          >
            <LevelProgress status={status} className="mt-2" />
          </AppRow>
        ) : (
          <AppRow
            icon={<LevelRing level={status.level.key} pct={100} size={48} />}
            title={`Nível máximo · ${status.level.label}`}
            subtitle="Parabéns! Chegaste ao nível mais alto."
            onClick={() => setLevelsOpen(true)}
          />
        )}
        <AppRow
          icon={
            <AppIcon>
              {board?.available ? <Eye /> : <Trophy />}
            </AppIcon>
          }
          title="Aparecer no ranking do mês"
          subtitle={
            board?.available
              ? ranking === true
                ? rankingLine(board, true)
                : "Só o nome abreviado e o nível."
              : "Só o nome abreviado e o nível. Abre em breve."
          }
          chevron={false}
          trailing={
            <Switch
              checked={ranking === true}
              disabled={savingRanking}
              onChange={() => void toggleRanking()}
              label="Aparecer no ranking do mês"
            />
          }
        />
        {board && board.crowns.length > 0 && (
          <AppRow
            icon={
              <AppIcon>
                <Crown />
              </AppIcon>
            }
            title={board.crowns.length === 1 ? "A tua coroa" : `As tuas coroas · ${board.crowns.length}`}
            subtitle={upperFirst(board.crowns.slice(0, 2).join(", "))}
            chevron={false}
          />
        )}
      </AppGroup>

      {fullRanking && board && (
        <RankingBoard
          ranking={fullRanking}
          unitName={board.unitName}
          optedIn={ranking === true}
          excluded={board.excluded}
          onJoin={() => {
            if (ranking !== true) {
              void toggleRanking().then((ok) =>
                ok && toast.success("Estás no ranking do mês", {
                  description: "Podes sair quando quiseres, no Of Brothers Club.",
                }),
              );
            }
          }}
          joining={savingRanking}
        />
      )}

      <AppGroup
        label={`As tuas conquistas · ${earnedCount} de ${status.badges.length}`}
        action={
          <button
            type="button"
            onClick={() => {
              setBadgesOpen(true);
              markSeen();
            }}
            className="-my-1 shrink-0 rounded-md px-1 py-1 text-[13px] font-semibold text-brand-ink transition-opacity active:opacity-60"
          >
            Ver todas
          </button>
        }
      >
        <li className="grid grid-cols-4 gap-2 p-3">
          {ordered.slice(0, 4).map((b) => (
            <BadgeTile key={b.id} badge={b} isNew={newIds.has(b.id)} />
          ))}
        </li>
      </AppGroup>

      {/* Níveis */}
      <Dialog open={levelsOpen} onOpenChange={setLevelsOpen}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>Níveis do Club</DialogTitle>
            <DialogDescription>
              Conta uma visita por dia com serviço registado, nos últimos 12 meses, em qualquer
              barbearia. Trocar pontos nunca faz descer de nível.
            </DialogDescription>
          </DialogHeader>
          <ul className="mt-1 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
            {LEVELS.map((l) => {
              const current = l.key === status.level.key;
              return (
                <li
                  key={l.key}
                  className={cn(
                    "flex items-center gap-3 border-b border-border/70 px-4 py-3.5 last:border-b-0",
                    current && "bg-brand/5",
                  )}
                >
                  <LevelBadge level={l.key} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{l.label}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      {l.minVisits === 0 ? "Ao criar o cartão" : `${l.minVisits} visitas num ano`}
                    </span>
                  </span>
                  {current && (
                    <span className="rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-semibold text-white">
                      O teu nível
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <LevelProgress status={status} className="mt-4 px-1" />
          <p className="mt-3 px-1 text-[13px] text-muted-foreground">
            {status.visitsYear === 1 ? "1 visita" : `${status.visitsYear} visitas`} nos últimos 12
            meses · {status.visitsTotal} desde sempre.
          </p>
        </DialogContent>
      </Dialog>

      {/* Todas as conquistas */}
      <Dialog open={badgesOpen} onOpenChange={setBadgesOpen}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>As tuas conquistas</DialogTitle>
            <DialogDescription>
              {earnedCount} de {status.badges.length}. As que faltam mostram como se ganham.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-1 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {ordered.map((b) => (
              <BadgeTile key={b.id} badge={b} isNew={newIds.has(b.id)} />
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Celebration moment={moment} onDone={markSeen} />

      <ClubWelcome
        open={hydrated && !welcomeDone}
        status={status}
        onFinish={finishWelcome}
        mode={tourMode}
        me={me}
        hasRanking={!!fullRanking && !!board && !board.excluded}
        askRanking={ranking === null}
        rankingOff={ranking === false}
      />
    </>
  );
}

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A linha por baixo de "Ranking de dezembro". Só a contagem do próprio —
 * dos outros, apenas quantos participam.
 */
function rankingLine(b: ClubRankingSummary, optedIn: boolean): string {
  const visits = `${b.visits} ${b.visits === 1 ? "visita" : "visitas"}`;
  if (b.excluded) return `Estás fora do ranking de ${b.unitName} este mês.`;
  if (!optedIn) {
    return b.participants > 0
      ? `${b.participants} ${b.participants === 1 ? "pessoa participa" : "pessoas participam"} em ${b.unitName}.`
      : `Ainda ninguém em ${b.unitName}. Podes ser o primeiro.`;
  }
  if (b.position) return `${visits} em ${b.monthName} · ${b.unitName}`;
  if (b.visits > 0) return "A atualizar a tua posição…";
  return `A tua primeira visita de ${b.monthName} põe-te no quadro.`;
}

// Faíscas em raio: ângulos fixos (nada aleatório → nada de hidratação).
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 ? 74 : 92;
  return {
    dx: `${Math.round(Math.cos(a) * r)}px`,
    dy: `${Math.round(Math.sin(a) * r)}px`,
    size: i % 3 === 0 ? 7 : 5,
    color: i % 2 ? "#FF9000" : "#F7C948",
    delay: 180 + (i % 3) * 40,
  };
});

/**
 * O momento de conquista. Sem vibração: abre sozinho ao carregar o cartão, e
 * o browser bloqueia `vibrate` sem um toque prévio (e acusa erro na consola).
 */
function Celebration({ moment, onDone }: { moment: Moment | null; onDone: () => void }) {
  const open = !!moment;

  let title = "";
  let text = "";
  let symbol: React.ReactNode = null;
  if (moment?.kind === "level") {
    const l = LEVEL_BY_KEY[moment.level];
    title = `Chegaste a ${l.label}`;
    text = "Mais uma etapa. Obrigado por fazeres parte da casa.";
    symbol = <LevelBadge level={l.key} size={88} title={`Nível ${l.label}`} />;
  } else if (moment?.kind === "badge") {
    title = moment.badge.label;
    text = "Nova conquista no teu cartão.";
    symbol = (
      <span className="grid h-[88px] w-[88px] place-items-center rounded-[26px] bg-ink text-brand">
        <BadgeIcon id={moment.badge.id} className="h-11 w-11" />
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onDone()}>
      <DialogContent sheet>
        <div className="flex flex-col items-center pb-1 pt-4 text-center">
          <div className="relative grid h-28 w-28 place-items-center">
            {SPARKS.map((s, i) => (
              <span
                key={i}
                aria-hidden
                className="club-spark absolute left-1/2 top-1/2 animate-spark"
                style={
                  {
                    width: s.size,
                    height: s.size,
                    marginLeft: -s.size / 2,
                    marginTop: -s.size / 2,
                    background: s.color,
                    borderRadius: 1.5,
                    animationDelay: `${s.delay}ms`,
                    "--dx": s.dx,
                    "--dy": s.dy,
                  } as React.CSSProperties
                }
              />
            ))}
            <span className="animate-crown-rise">{symbol}</span>
          </div>
          <DialogTitle className="mt-4 text-[24px] font-bold tracking-[-0.02em]">{title}</DialogTitle>
          <DialogDescription className="mt-1.5 text-[15px]">{text}</DialogDescription>
          <button type="button" onClick={onDone} className="btn btn-brand mt-6 w-full">
            Continuar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Interruptor acessível (`role="switch"`), no tamanho de toque de 44px. */
function Switch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="-mr-1 grid h-11 w-14 shrink-0 place-items-center disabled:opacity-60"
    >
      <span
        className={cn(
          "relative block h-[30px] w-[50px] rounded-full transition-colors duration-200",
          checked ? "bg-good" : "bg-black/15",
        )}
      >
        <span
          className={cn(
            "absolute left-[2px] top-[2px] h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-out-strong",
            checked && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}
