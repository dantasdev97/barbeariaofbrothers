import { cache, Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Award,
  ChevronRight,
  Coins,
  Crown,
  Gift,
  ScrollText,
  Sparkles,
  Users,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/admin-auth";
import { PageHeader } from "@/components/admin/page-header";
import { UnitProgramSwitches } from "./unit-switches";
import { MetricCard } from "@/components/admin/metric-card";
import { SectionBoundary } from "@/components/admin/section-boundary";
import {
  MetricCardsSkeleton,
  PanelSkeleton,
} from "@/components/admin/section-skeletons";
import { ClientAvatar } from "@/components/admin/client-avatar";
import { Pagination } from "@/components/admin/pagination";
import { shortUnitName } from "@/lib/event-labels";
import { shiftDayKey } from "@/lib/date-range";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** A barbearia é em Portugal; o servidor corre em UTC. Ver `admin/page.tsx`. */
const TZ = "Europe/Lisbon";
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const timeFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
});
const monthFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  month: "long",
  year: "numeric",
});

/** Dias de história nos sparklines dos cartões. */
const TREND_DAYS = 30;

function startOfMonthISO() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function daysAgoISO(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

type ClientLite = { id: string; name: string; avatar_url?: string | null };

type TxLite = {
  id: string;
  type: string;
  points: number;
  created_at: string;
  reward_id: string | null;
  service_id: string | null;
  client_id: string;
  unit_id: string;
  note: string | null;
};

/** Movimentos por página no histórico. */
const HISTORY_PAGE_SIZE = 15;

const TX_FILTERS = [
  { value: "", label: "Todos" },
  { value: "earn", label: "Ganhos" },
  { value: "redeem", label: "Resgates" },
  { value: "bonus", label: "Bónus" },
  { value: "adjust", label: "Ajustes" },
] as const;

type TxFilter = (typeof TX_FILTERS)[number]["value"];

export default async function FidelidadePage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; unidade?: string; page?: string }>;
}) {
  await requireRole(["super_admin", "manager"]);
  const sp = await searchParams;
  const txFilter: TxFilter =
    TX_FILTERS.find((f) => f.value === sp.tipo)?.value ?? "";
  const unitFilter = sp.unidade && /^[0-9a-f-]{36}$/i.test(sp.unidade) ? sp.unidade : "";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const monthStart = startOfMonthISO();
  // As séries precisam de 30 dias; o mês pode começar depois disso. Puxa-se
  // o intervalo mais largo dos dois e agrega-se as duas leituras da mesma
  // lista, em vez de fazer duas viagens à base.
  const windowStart =
    monthStart < daysAgoISO(TREND_DAYS) ? monthStart : daysAgoISO(TREND_DAYS);
  const monthLabel = monthFmt.format(new Date());

  // Cabeçalho logo a seguir à sessão; cada bloco abaixo carrega por si e
  // mostra o seu próprio erro, sem levar os outros consigo.
  return (
    <div>
      <PageHeader
        title="Fidelidade"
        description={`Programa de pontos · ${monthLabel}`}
      />

      <div className="mb-5">
        <SectionBoundary label="o programa por unidade">
          <Suspense fallback={null}>
            <ProgramUnits />
          </Suspense>
        </SectionBoundary>
      </div>

      <div className="mb-5">
        <SectionBoundary label="a configuração do programa">
          <Suspense fallback={<TilesSkeleton />}>
            <ProgramTiles />
          </Suspense>
        </SectionBoundary>
      </div>

      <div className="mb-5">
        <SectionBoundary label="os indicadores">
          <Suspense fallback={<MetricCardsSkeleton count={4} />}>
            <ProgramMetrics monthStart={monthStart} windowStart={windowStart} />
          </Suspense>
        </SectionBoundary>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.6fr] xl:items-start">
        <SectionBoundary label="as recompensas mais resgatadas">
          <Suspense
            fallback={
              <PanelSkeleton
                title="Recompensas mais resgatadas"
                subtitle={`Em ${monthLabel}`}
                rows={5}
                variant="bars"
              />
            }
          >
            <TopRewards
              monthStart={monthStart}
              windowStart={windowStart}
              monthLabel={monthLabel}
            />
          </Suspense>
        </SectionBoundary>

        <SectionBoundary label="o histórico de movimentos">
          <Suspense
            key={`${txFilter}|${unitFilter}|${page}`}
            fallback={
              <PanelSkeleton
                title="Histórico de movimentos"
                subtitle="Ganhos, bónus e resgates"
                rows={10}
              />
            }
          >
            <MovementsHistory filter={txFilter} unitId={unitFilter} page={page} />
          </Suspense>
        </SectionBoundary>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Leituras partilhadas (uma por pedido, seja qual for a secção que as pede)
// ─────────────────────────────────────────────────────────────────────────

const db = cache(() => createAdminClient());

/**
 * Uma leitura só, agregada de várias maneiras pelas secções: assim os números
 * dos cartões, o ranking e o extracto nunca se contradizem entre si. O tecto
 * de 5000 chega para 30 dias de duas barbearias com folga.
 */
const loadTxs = cache(async (windowStart: string) => {
  const { data, error } = await db()
    .from("loyalty_transactions")
    .select("id, type, points, created_at, reward_id, service_id, client_id, unit_id, note")
    .gte("created_at", windowStart)
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`transacções: ${error.message}`);
  return (data ?? []) as unknown as TxLite[];
});

/** Serviços, recompensas e bónus: atalhos, ranking e extracto usam-nos. */
const loadCatalog = cache(async () => {
  const sb = db();
  const [services, rewards, bonuses] = await Promise.all([
    sb.from("loyalty_services").select("id, name, active"),
    sb.from("loyalty_rewards").select("id, name, active"),
    sb.from("loyalty_bonuses").select("id, active"),
  ]);
  const error = services.error ?? rewards.error ?? bonuses.error;
  if (error) throw new Error(`programa: ${error.message}`);
  return {
    services: services.data ?? [],
    rewards: rewards.data ?? [],
    bonuses: bonuses.data ?? [],
  };
});

// ─────────────────────────────────────────────────────────────────────────
// Secções
// ─────────────────────────────────────────────────────────────────────────

/**
 * Configuração do programa.
 *
 * Eram três botões no cabeçalho: no telemóvel partiam em duas linhas, com o
 * terceiro sozinho e pintado de laranja como se fosse a acção principal — mas
 * nenhum deles é uma acção, são destinos. Como tiles cabem os três numa
 * linha, mostram quantos itens há em cada um e deixam de disputar a atenção
 * com o título.
 */
/** O interruptor do programa em cada unidade: liga/desliga o cartão no site. */
async function ProgramUnits() {
  const { data, error } = await db()
    .from("units")
    .select("id, name, loyalty_active")
    .eq("active", true)
    .order("name");
  if (error) throw new Error(`unidades: ${error.message}`);
  return <UnitProgramSwitches units={(data ?? []).map((u) => ({ ...u, loyalty_active: !!u.loyalty_active }))} />;
}

async function ProgramTiles() {
  const { services, rewards, bonuses } = await loadCatalog();

  // Os atalhos contam só o que está ligado: um serviço desactivado não dá
  // pontos, e anunciá-lo no contador prometia mais programa do que existe.
  const activeServices = services.filter((s) => s.active).length;
  const activeRewards = rewards.filter((r) => r.active).length;
  const activeBonuses = bonuses.filter((b) => b.active).length;

  return (
    <nav aria-label="Configuração do programa" className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
      <SectionTile
        index={0}
        href="/admin/fidelidade/servicos"
        icon={<ScrollText className="h-4 w-4" />}
        label="Serviços"
        count={activeServices}
        hint="activos"
      />
      <SectionTile
        index={1}
        href="/admin/fidelidade/bonus"
        icon={<Award className="h-4 w-4" />}
        label="Bónus"
        count={activeBonuses}
        hint="activos"
      />
      <SectionTile
        index={2}
        href="/admin/fidelidade/recompensas"
        icon={<Gift className="h-4 w-4" />}
        label="Recompensas"
        count={activeRewards}
        hint="activas"
      />
      <SectionTile
        index={3}
        href="/admin/fidelidade/club"
        icon={<Crown className="h-4 w-4" />}
        label="Club"
        hint="Ranking e coroas"
      />
    </nav>
  );
}

async function ProgramMetrics({
  monthStart,
  windowStart,
}: {
  monthStart: string;
  windowStart: string;
}) {
  const sb = db();
  const [clientsRes, newClientsRes, list, balancesRes] = await Promise.all([
    sb.from("clients").select("id", { count: "exact", head: true }),
    sb
      .from("clients")
      .select("id", { count: "exact", head: true })
      .gte("created_at", monthStart),
    loadTxs(windowStart),
    // Saldo por cliente e unidade. É a responsabilidade acumulada do
    // programa: pontos que os clientes ainda podem trocar por serviços.
    sb.from("client_unit_balances").select("balance").limit(5000),
  ]);
  const error = clientsRes.error ?? newClientsRes.error ?? balancesRes.error;
  if (error) throw new Error(`indicadores: ${error.message}`);

  const clientsCount = clientsRes.count ?? 0;
  const newClientsMonth = newClientsRes.count ?? 0;

  const monthTxs = list.filter((t) => t.created_at >= monthStart);
  const issuedTxs = monthTxs.filter(
    (t) => t.type === "earn" || t.type === "bonus",
  );
  const redeemTxs = monthTxs.filter((t) => t.type === "redeem");
  const pointsIssuedMonth = issuedTxs.reduce(
    (acc, t) => acc + (t.points ?? 0),
    0,
  );
  const pointsSpentMonth = redeemTxs.reduce(
    (acc, t) => acc + Math.abs(t.points ?? 0),
    0,
  );
  const outstanding = (balancesRes.data ?? []).reduce(
    (acc, b) => acc + (b.balance ?? 0),
    0,
  );

  const issuedSeries = dailySeries(list, TREND_DAYS, (t) =>
    t.type === "earn" || t.type === "bonus" ? t.points : 0,
  );
  const redeemSeries = dailySeries(list, TREND_DAYS, (t) =>
    t.type === "redeem" ? 1 : 0,
  );

  return (
    <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div {...staggerIndex(0)}>
        <MetricCard
          label="Clientes com cartão"
          value={clientsCount}
          hint={
            newClientsMonth ? `+${newClientsMonth} este mês` : "sem novos este mês"
          }
          tone="blue"
          icon={<Users className="h-4 w-4" />}
        />
      </div>
      <div {...staggerIndex(1)}>
        <MetricCard
          label="Pontos emitidos · mês"
          value={pointsIssuedMonth}
          hint={`${issuedTxs.length} lançamentos`}
          tone="brand"
          icon={<Sparkles className="h-4 w-4" />}
          series={issuedSeries}
        />
      </div>
      <div {...staggerIndex(2)}>
        <MetricCard
          label="Resgates · mês"
          value={redeemTxs.length}
          hint={`${pointsSpentMonth} pts usados`}
          tone="green"
          icon={<Gift className="h-4 w-4" />}
          series={redeemSeries}
        />
      </div>
      <div {...staggerIndex(3)}>
        <MetricCard
          label="Pontos em circulação"
          value={outstanding}
          hint="por resgatar"
          tone="mute"
          icon={<Coins className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}

async function TopRewards({
  monthStart,
  windowStart,
  monthLabel,
}: {
  monthStart: string;
  windowStart: string;
  monthLabel: string;
}) {
  const [list, { rewards }] = await Promise.all([
    loadTxs(windowStart),
    loadCatalog(),
  ]);

  // ── Top recompensas resgatadas no mês ──
  const rewardNameMap = new Map(
    rewards.map((r) => [r.id as string, r.name as string]),
  );
  const rewardCount = new Map<string, number>();
  for (const t of list) {
    if (t.created_at >= monthStart && t.type === "redeem" && t.reward_id) {
      rewardCount.set(t.reward_id, (rewardCount.get(t.reward_id) ?? 0) + 1);
    }
  }
  const topRewards = Array.from(rewardCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({
      id,
      name: rewardNameMap.get(id) ?? "Recompensa removida",
      count,
    }));

  return (
    <section
      aria-labelledby="top-recompensas"
      className="overflow-hidden rounded-2xl border border-border bg-bg-surface"
    >
      <div className="px-5 py-4 sm:px-6">
        <h2
          id="top-recompensas"
          className="font-heading text-base font-semibold tracking-tight"
        >
          Recompensas mais resgatadas
        </h2>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          Em {monthLabel}
        </p>
      </div>

      {topRewards.length === 0 ? (
        <EmptyPanel
          icon={<Gift className="h-5 w-5" />}
          text="Sem resgates este mês."
        />
      ) : (
        <ol className="stagger border-t border-border px-5 py-2 sm:px-6">
          {topRewards.map((r, i) => (
            <li key={r.id} {...staggerIndex(i)} className="py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[13px] font-medium">
                  {r.name}
                </span>
                <span className="shrink-0 font-mono text-[12.5px] font-semibold tabular-nums text-brand">
                  {r.count}
                  <span aria-hidden>×</span>
                  <span className="sr-only"> resgates</span>
                </span>
              </div>
              <div
                aria-hidden
                className="mt-1.5 h-1 overflow-hidden rounded-full bg-background"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{
                    width: `${Math.max(
                      4,
                      Math.round((r.count / topRewards[0].count) * 100),
                    )}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/**
 * Histórico de movimentos.
 *
 * Eram só os últimos 8 dos últimos 30 dias: para confirmar um lançamento da
 * semana passada não havia por onde. Agora é o extracto inteiro, paginado no
 * servidor (`range` + `count: exact`), filtrável por tipo e por unidade e
 * agrupado por dia, como o extracto de um banco no telemóvel.
 */
async function MovementsHistory({
  filter,
  unitId,
  page,
}: {
  filter: TxFilter;
  unitId: string;
  page: number;
}) {
  const sb = db();

  let query = sb
    .from("loyalty_transactions")
    .select(
      "id, type, points, created_at, reward_id, service_id, client_id, unit_id, note",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * HISTORY_PAGE_SIZE, page * HISTORY_PAGE_SIZE - 1);
  if (filter) query = query.eq("type", filter);
  if (unitId) query = query.eq("unit_id", unitId);

  const [txRes, { services, rewards }, unitsRes] = await Promise.all([
    query,
    loadCatalog(),
    sb.from("units").select("id, name").eq("loyalty_active", true).order("name"),
  ]);
  // Página pedida além do fim (URL antigo, filtro mudado): o PostgREST
  // recusa o intervalo. Volta-se à primeira em vez de mostrar um erro.
  if (txRes.error?.code === "PGRST103" && page > 1) {
    const qs = new URLSearchParams();
    if (filter) qs.set("tipo", filter);
    if (unitId) qs.set("unidade", unitId);
    redirect(`/admin/fidelidade${qs.size ? `?${qs}` : ""}`);
  }
  if (txRes.error) throw new Error(`histórico: ${txRes.error.message}`);

  const list = (txRes.data ?? []) as unknown as TxLite[];
  const total = txRes.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));

  // Um extracto de pontos sem o nome de quem os ganhou não serve para nada.
  const clientIds = [...new Set(list.map((t) => t.client_id))];
  const { data: clients, error: clientsError } = clientIds.length
    ? await sb.from("clients").select("id, name, avatar_url").in("id", clientIds)
    : { data: [] as ClientLite[], error: null };
  // Sem esta verificação, uma leitura falhada punha "Cliente removido" em
  // todas as linhas — uma afirmação falsa sobre os dados, não um erro.
  if (clientsError) throw new Error(`clientes: ${clientsError.message}`);

  const clientById = new Map(
    (clients ?? []).map((c) => [c.id as string, c as ClientLite]),
  );
  const units = unitsRes.data ?? [];
  const unitNameById = new Map(
    units.map((u) => [u.id as string, shortUnitName(u.name as string)]),
  );
  const serviceNameById = new Map(
    services.map((s) => [s.id as string, s.name as string]),
  );
  const rewardNameMap = new Map(
    rewards.map((r) => [r.id as string, r.name as string]),
  );

  const todayKey = dayKeyFmt.format(new Date());
  const yesterdayKey = shiftDayKey(todayKey, -1);

  type Movement = {
    id: string;
    clientId: string;
    clientName: string;
    avatarUrl: string | null;
    type: string;
    points: number;
    unitName: string;
    detail: string;
    time: string;
    day: string;
  };
  const groups: { day: string; rows: Movement[] }[] = [];
  for (const t of list) {
    const created = new Date(t.created_at);
    const key = dayKeyFmt.format(created);
    const day =
      key === todayKey
        ? "Hoje"
        : key === yesterdayKey
          ? "Ontem"
          : dayFmt.format(created);
    const m: Movement = {
      id: t.id,
      clientId: t.client_id,
      clientName: clientById.get(t.client_id)?.name ?? "Cliente removido",
      avatarUrl: clientById.get(t.client_id)?.avatar_url ?? null,
      type: t.type,
      points: t.points,
      unitName: unitNameById.get(t.unit_id) ?? "—",
      detail:
        t.type === "earn"
          ? (t.service_id ? serviceNameById.get(t.service_id) : null) ?? "Serviço"
          : t.type === "redeem"
            ? (t.reward_id ? rewardNameMap.get(t.reward_id) : null) ?? "Recompensa"
            : t.note ?? (t.type === "bonus" ? "Bónus" : "Ajuste"),
      time: timeFmt.format(created),
      day,
    };
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.rows.push(m);
    else groups.push({ day, rows: [m] });
  }

  const qsFor = (next: { tipo?: string; unidade?: string }) => {
    const qs = new URLSearchParams();
    const tipo = next.tipo ?? filter;
    const unidade = next.unidade ?? unitId;
    if (tipo) qs.set("tipo", tipo);
    if (unidade) qs.set("unidade", unidade);
    const str = qs.toString();
    return str ? `/admin/fidelidade?${str}` : "/admin/fidelidade";
  };

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-[12.5px] font-medium",
      "transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.95]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
      active
        ? "bg-foreground text-background"
        : "bg-background text-muted-foreground ring-1 ring-border hover-fine:hover:text-foreground",
    );

  return (
    <div>
      <section
        aria-labelledby="historico-movimentos"
        className="overflow-hidden rounded-2xl border border-border/70 bg-bg-surface"
      >
        <div className="px-5 pb-3 pt-4 sm:px-6">
          <h2
            id="historico-movimentos"
            className="font-heading text-base font-semibold tracking-tight"
          >
            Histórico de movimentos
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {total} movimento{total === 1 ? "" : "s"}
            {unitId && unitNameById.get(unitId) ? ` em ${unitNameById.get(unitId)}` : ""} · todo o histórico
          </p>

          <nav aria-label="Tipo de movimento" className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 no-scrollbar">
            {TX_FILTERS.map((f) => (
              <Link
                key={f.value || "todos"}
                href={qsFor({ tipo: f.value })}
                scroll={false}
                aria-current={f.value === filter ? "true" : undefined}
                className={chip(f.value === filter)}
              >
                {f.label}
              </Link>
            ))}
          </nav>
          {units.length > 1 && (
            <nav aria-label="Unidade" className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 no-scrollbar">
              <Link href={qsFor({ unidade: "" })} scroll={false} className={chip(!unitId)}>
                Todas as unidades
              </Link>
              {units.map((u) => (
                <Link
                  key={u.id}
                  href={qsFor({ unidade: u.id as string })}
                  scroll={false}
                  aria-current={u.id === unitId ? "true" : undefined}
                  className={chip(u.id === unitId)}
                >
                  {shortUnitName(u.name as string)}
                </Link>
              ))}
            </nav>
          )}
        </div>

        {groups.length === 0 ? (
          <EmptyPanel
            icon={<Sparkles className="h-5 w-5" />}
            text={
              filter || unitId
                ? "Sem movimentos com este filtro."
                : "Ainda não há movimentos. O primeiro aparece quando um barbeiro lançar um serviço."
            }
          />
        ) : (
          <div className="stagger">
            {groups.map((g) => (
              <div key={g.day} className="border-t border-border/70">
                <h3 className="bg-background/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground sm:px-6">
                  {g.day}
                </h3>
                <ul className="divide-y divide-border/60">
                  {g.rows.map((m) => (
                    <li key={m.id}>
                      <Link
                        href={`/admin/clientes/${m.clientId}`}
                        className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover-fine:hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 active:bg-background sm:px-6"
                      >
                        <ClientAvatar name={m.clientName} url={m.avatarUrl} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[14px] font-medium leading-tight">
                              {m.clientName}
                            </span>
                            <TxChip type={m.type} />
                          </div>
                          <p className="mt-0.5 truncate text-[12px] leading-tight text-muted-foreground">
                            {m.detail} · {m.unitName}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <div
                            className={cn(
                              "font-mono text-[13.5px] font-semibold tabular-nums leading-tight",
                              m.points >= 0 ? "text-emerald-600" : "text-destructive",
                            )}
                          >
                            {m.points > 0 ? "+" : ""}
                            {m.points}
                            <span aria-hidden> pts</span>
                            <span className="sr-only"> pontos</span>
                          </div>
                          <div className="font-mono text-[11px] leading-tight text-muted-foreground">
                            {m.time}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <Pagination
        page={Math.min(page, pageCount)}
        pageCount={pageCount}
        total={total}
        pageSize={HISTORY_PAGE_SIZE}
        basePath="/admin/fidelidade"
        params={{ tipo: filter || undefined, unidade: unitId || undefined }}
        noun={["movimento", "movimentos"]}
        scroll={false}
      />
    </div>
  );
}

/** Forma dos três atalhos enquanto o programa carrega. */
function TilesSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-3 gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex flex-col gap-1 rounded-xl border border-border bg-bg-surface p-3"
        >
          <div className="h-4 w-4 rounded-md bg-muted motion-safe:animate-pulse" />
          <div className="mt-1 h-3.5 w-3/4 rounded-md bg-muted motion-safe:animate-pulse" />
          <div className="h-3 w-1/2 rounded-md bg-muted motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

/** Atalho para uma secção de configuração do programa. */
function SectionTile({
  href,
  icon,
  label,
  count,
  hint,
  index,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  /** Sem contador, a dica ocupa a linha toda (o Club não tem itens a contar). */
  count?: number;
  hint: string;
  index: number;
}) {
  return (
    <Link
      href={href}
      {...staggerIndex(index)}
      className="group flex flex-col gap-1 rounded-xl border border-border bg-bg-surface p-3 transition-[border-color,transform,background-color] duration-150 ease-out-strong hover-fine:hover:border-brand/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <span className="flex items-center justify-between text-brand">
        {icon}
        {/* O chevron é decoração: no telemóvel roubava os pixels que faltavam
         * a "Recompensas", que ficava "Recompen…". */}
        <ChevronRight
          aria-hidden
          className="hidden h-3.5 w-3.5 text-muted-foreground sm:block"
        />
      </span>
      <span className="mt-1 text-[13px] font-semibold leading-tight">
        {label}
      </span>
      <span className="text-[11.5px] text-muted-foreground">
        {count !== undefined && <span className="font-mono tabular-nums">{count} </span>}
        {hint}
      </span>
    </Link>
  );
}

const TX_CHIP: Record<string, { label: string; className: string }> = {
  earn: { label: "Ganho", className: "bg-emerald-500/12 text-emerald-600" },
  redeem: { label: "Resgate", className: "bg-brand/12 text-brand" },
  bonus: { label: "Bónus", className: "bg-blue-500/12 text-blue-600" },
  adjust: { label: "Ajuste", className: "bg-muted text-muted-foreground" },
};

function TxChip({ type }: { type: string }) {
  const chip = TX_CHIP[type] ?? {
    label: type,
    className: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em]",
        chip.className,
      )}
    >
      {chip.label}
    </span>
  );
}

function EmptyPanel({
  icon,
  text,
}: {
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 border-t border-border px-6 py-12 text-center text-muted-foreground">
      <span aria-hidden>{icon}</span>
      <p className="text-sm">{text}</p>
    </div>
  );
}

/**
 * Um valor por dia, do mais antigo ao mais recente. `valueOf` decide o que
 * cada transacção contribui — pontos, no caso dos ganhos; uma unidade, no
 * caso dos resgates.
 */
function dailySeries(
  txs: TxLite[],
  days: number,
  valueOf: (tx: TxLite) => number,
): number[] {
  const buckets = new Array<number>(days).fill(0);
  const [y, m, d] = dayKeyFmt.format(new Date()).split("-").map(Number);
  const base = Date.UTC(y, m - 1, d);
  const index = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const key = new Date(base - (days - 1 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    index.set(key, i);
  }
  for (const t of txs) {
    const i = index.get(dayKeyFmt.format(new Date(t.created_at)));
    if (i !== undefined) buckets[i] += valueOf(t);
  }
  return buckets;
}
