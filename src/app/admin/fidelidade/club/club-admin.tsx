"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Crown, Loader2, ShieldOff } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { ListGroup } from "@/components/admin/grouped-list";
import { ClientAvatar } from "@/components/admin/client-avatar";
import { LevelPill } from "@/components/club/level-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  excludeFromRanking,
  includeInRanking,
  restoreCrown,
  revokeCrown,
} from "@/lib/club/actions";
import type { LevelKey } from "@/lib/club/levels";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Row = {
  clientId: string;
  name: string;
  avatar: string | null;
  points: number;
  visits: number;
  level: LevelKey;
  optedIn: boolean;
  excluded: boolean;
  excludedReason: string | null;
};

type CrownItem = {
  id: string;
  month: string;
  monthLabel: string;
  clientId: string;
  name: string;
  avatar: string | null;
  /** `null` nas coroas ganhas por visitas (antes do ranking por pontos). */
  points: number | null;
  visits: number;
  revokedAt: string | null;
  revokedReason: string | null;
};

type Ask =
  | { kind: "exclude"; clientId: string; name: string }
  | { kind: "revoke"; crownId: string; name: string; month: string };

const MONTH_SHORT = new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC", month: "short" });

/** Só a primeira letra: `capitalize` punha "Novembro De 2026". */
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function monthChip(key: string) {
  const [y, m] = key.split("-").map(Number);
  return upperFirst(MONTH_SHORT.format(new Date(Date.UTC(y, m - 1, 1))).replace(".", ""));
}

const visitsLabel = (n: number) => `${n} ${n === 1 ? "visita" : "visitas"}`;
/** "45 pts · 3 visitas" — os pontos ordenam, as visitas ajudam a perceber. */
const scoreLabel = (points: number, visits: number) => `${points} pts · ${visitsLabel(visits)}`;

export function ClubAdmin({
  unavailable,
  byVisits = false,
  units,
  unitId,
  month,
  months,
  monthLabel,
  rows,
  crowns,
}: {
  unavailable: boolean;
  /** A 0021 ainda não correu: o quadro ainda ordena por visitas. */
  byVisits?: boolean;
  units: { id: string; name: string }[];
  unitId: string;
  month: string;
  months: string[];
  monthLabel: string;
  rows: Row[];
  crowns: CrownItem[];
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const ranked = rows.filter((r) => r.optedIn && !r.excluded);
  const outside = rows.filter((r) => !r.optedIn || r.excluded);
  const isCurrent = month === months[0];
  const href = (u: string, m: string) => `/admin/fidelidade/club?unidade=${u}&mes=${m}`;

  function run(id: string, fn: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) {
    setBusy(id);
    startTransition(async () => {
      const res = await fn();
      setBusy(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(done);
      setAsk(null);
      setReason("");
      router.refresh();
    });
  }

  function confirmAsk() {
    if (!ask) return;
    if (ask.kind === "exclude") {
      run(ask.clientId, () => excludeFromRanking(ask.clientId, reason), `${ask.name} saiu do ranking.`);
    } else {
      run(ask.crownId, () => revokeCrown(ask.crownId, reason), "Coroa revogada.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <Link href="/admin/fidelidade" className="hover-fine:hover:text-foreground">
            Fidelidade
          </Link>
        }
        title="Of Brothers Club"
        description={`Ranking de ${monthLabel}`}
      />

      {/* Unidade e mês: ligações, para o URL guardar a vista. */}
      <div className="mb-5 space-y-2.5">
        {units.length > 1 && (
          <Chips>
            {units.map((u) => (
              <Chip key={u.id} href={href(u.id, month)} active={u.id === unitId}>
                {u.name}
              </Chip>
            ))}
          </Chips>
        )}
        <Chips>
          {months.map((m, i) => (
            <Chip key={m} href={href(unitId, m)} active={m === month}>
              {i === 0 ? "Este mês" : monthChip(m)}
            </Chip>
          ))}
        </Chips>
      </div>

      {byVisits && (
        <div className="rounded-2xl border border-dashed border-border bg-bg-surface p-4 text-[13.5px] text-muted-foreground">
          O quadro ainda ordena por visitas. Aplica a migração{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">0021_club_points_ranking.sql</code>{" "}
          no Supabase para ordenar pelos pontos ganhos no mês.
        </div>
      )}

      {unavailable ? (
        <div className="rounded-2xl border border-dashed border-border bg-bg-surface p-6 text-[14px] text-muted-foreground">
          O ranking ainda não está ativo na base de dados. Aplica a migração{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">0019_club_ranking.sql</code>{" "}
          no Supabase e esta página passa a mostrar o quadro do mês.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr] xl:items-start">
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <Stat label="No ranking" value={ranked.length} />
              <Stat label="Com pontos" value={rows.length} />
              <Stat label="Excluídos" value={rows.filter((r) => r.excluded).length} />
            </div>

            <ListGroup label={isCurrent ? "Ranking público · ao vivo" : "Ranking público · final"}>
              {ranked.length === 0 ? (
                <li className="px-4 py-6 text-center text-[14px] text-muted-foreground">
                  Ninguém a participar com pontos neste mês.
                </li>
              ) : (
                ranked.map((r, i) => (
                  <li
                    key={r.clientId}
                    {...staggerIndex(i)}
                    className="flex min-h-[60px] items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0"
                  >
                    <span
                      className={cn(
                        "w-7 shrink-0 font-mono text-[15px] font-bold tabular-nums",
                        i === 0 && "text-brand",
                      )}
                    >
                      {i + 1}º
                    </span>
                    <ClientAvatar name={r.name} url={r.avatar} />
                    <Link
                      href={`/admin/clientes/${r.clientId}`}
                      className="min-w-0 flex-1 hover-fine:hover:underline"
                    >
                      <span className="block truncate text-[14.5px] font-medium">{r.name}</span>
                      <span className="block text-[12.5px] text-muted-foreground">{scoreLabel(r.points, r.visits)}</span>
                    </Link>
                    <LevelPill level={r.level} className="hidden sm:inline-flex" />
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy === r.clientId}
                      onClick={() => setAsk({ kind: "exclude", clientId: r.clientId, name: r.name })}
                      className="shrink-0 text-muted-foreground"
                    >
                      <ShieldOff className="h-4 w-4" />
                      <span className="sr-only sm:not-sr-only">Excluir</span>
                    </Button>
                  </li>
                ))
              )}
            </ListGroup>

            {outside.length > 0 && (
              <ListGroup label="Com pontos, fora do ranking">
                {outside.map((r, i) => (
                  <li
                    key={r.clientId}
                    {...staggerIndex(i)}
                    className="flex min-h-[56px] items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0"
                  >
                    <ClientAvatar name={r.name} url={r.avatar} />
                    <Link
                      href={`/admin/clientes/${r.clientId}`}
                      className="min-w-0 flex-1 hover-fine:hover:underline"
                    >
                      <span className="block truncate text-[14.5px] font-medium">{r.name}</span>
                      <span className="block truncate text-[12.5px] text-muted-foreground">
                        {scoreLabel(r.points, r.visits)} ·{" "}
                        {r.excluded
                          ? `Excluído${r.excludedReason ? `: ${r.excludedReason}` : ""}`
                          : "Não autorizou aparecer"}
                      </span>
                    </Link>
                    {r.excluded && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === r.clientId}
                        onClick={() =>
                          run(r.clientId, () => includeInRanking(r.clientId), `${r.name} pode voltar ao ranking.`)
                        }
                        className="shrink-0"
                      >
                        {busy === r.clientId ? <Loader2 className="h-4 w-4 animate-spin" /> : "Repor"}
                      </Button>
                    )}
                  </li>
                ))}
              </ListGroup>
            )}
            <p className="px-1 text-[12.5px] text-muted-foreground">
              Só o cliente pode autorizar aparecer no ranking, no próprio cartão. Excluir tira-o do
              quadro e da coroa; as visitas e os pontos ficam como estão.
            </p>
          </div>

          <ListGroup label={`Coroas · ${units.find((u) => u.id === unitId)?.name ?? ""}`}>
            {crowns.length === 0 ? (
              <li className="px-4 py-6 text-center text-[14px] text-muted-foreground">
                A primeira coroa é atribuída no fecho deste mês.
              </li>
            ) : (
              crowns.map((c, i) => {
                const revoked = !!c.revokedAt;
                return (
                  <li
                    key={c.id}
                    {...staggerIndex(i)}
                    className="flex min-h-[60px] items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0"
                  >
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-[10px]",
                        revoked ? "bg-muted text-muted-foreground" : "bg-brand/12 text-brand",
                      )}
                    >
                      <Crown className="h-[18px] w-[18px]" />
                    </span>
                    <span className={cn("min-w-0 flex-1", revoked && "opacity-60")}>
                      <span className="block truncate text-[14.5px] font-medium">{upperFirst(c.monthLabel)}</span>
                      <span className="block truncate text-[12.5px] text-muted-foreground">
                        {c.name} · {c.points != null ? `${c.points} pts` : visitsLabel(c.visits)}
                        {revoked && ` · Revogada${c.revokedReason ? `: ${c.revokedReason}` : ""}`}
                      </span>
                    </span>
                    <Button
                      variant={revoked ? "outline" : "ghost"}
                      size="sm"
                      disabled={busy === c.id}
                      onClick={() =>
                        revoked
                          ? run(c.id, () => restoreCrown(c.id), "Coroa reposta.")
                          : setAsk({ kind: "revoke", crownId: c.id, name: c.name, month: c.monthLabel })
                      }
                      className={cn("shrink-0", !revoked && "text-muted-foreground")}
                    >
                      {busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : revoked ? "Repor" : "Revogar"}
                    </Button>
                  </li>
                );
              })
            )}
          </ListGroup>
        </div>
      )}

      <Dialog
        open={!!ask}
        onOpenChange={(o) => {
          if (!o) {
            setAsk(null);
            setReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {ask?.kind === "exclude" ? `Excluir ${ask.name} do ranking?` : "Revogar esta coroa?"}
            </DialogTitle>
            <DialogDescription>
              {ask?.kind === "exclude"
                ? "Sai do quadro e não pode ganhar a coroa. As visitas e os pontos não mudam, e podes repor quando quiseres."
                : ask
                  ? `A coroa de ${ask.month} deixa de aparecer no cartão de ${ask.name}. Podes repor depois.`
                  : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmAsk();
            }}
          >
            <label htmlFor="club-reason" className="mb-1.5 block text-[13px] font-medium">
              Motivo
            </label>
            <Input
              id="club-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: visitas registadas por engano"
              maxLength={200}
              autoComplete="off"
              className="h-11"
            />
            <p className="mt-1.5 text-[12px] text-muted-foreground">Fica registado; o cliente não o vê.</p>
            <DialogFooter className="mt-4">
              <Button type="button" variant="ghost" onClick={() => setAsk(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={!!busy || reason.trim().length < 3}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {ask?.kind === "exclude" ? "Excluir" : "Revogar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Chips({ children }: { children: React.ReactNode }) {
  return <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">{children}</div>;
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium transition-[background-color,border-color,transform] duration-150 ease-out-strong active:scale-[0.97]",
        active
          ? "border-ink bg-ink text-white"
          : "border-border bg-bg-surface text-muted-foreground hover-fine:hover:border-foreground/30",
      )}
    >
      {children}
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-bg-surface p-3">
      <p className="text-[11.5px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono text-[22px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}
