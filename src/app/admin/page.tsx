import { cache, Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck, Eye, Package, Plus, ShoppingCart } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/admin-auth";
import { PageHeader } from "@/components/admin/page-header";
import { MetricCard } from "@/components/admin/metric-card";
import { DateFilter } from "@/components/admin/date-filter";
import { Pagination } from "@/components/admin/pagination";
import { SectionBoundary } from "@/components/admin/section-boundary";
import {
  MetricCardsSkeleton,
  PanelSkeleton,
} from "@/components/admin/section-skeletons";
import {
  bookingService,
  bookingSource,
  pageLabelFromPath,
  shortUnitName,
} from "@/lib/event-labels";
import {
  dailySeries,
  dayKey,
  dayStartISO,
  resolveRange,
  shiftDayKey,
  TZ,
  type DateRange,
} from "@/lib/date-range";
import { percentDelta } from "@/components/admin/metric-card";
import { staggerIndex } from "@/lib/motion";
import type { EventType } from "@/types/database.types";
import {
  ACTIVITY_FILTERS,
  ActivityFeed,
  type ActivityFilter,
  type ActivityItem,
} from "./activity-feed";
import { BookingsPanel, type BookingSplit } from "./bookings-panel";
import { TopPages, type TopPage } from "./top-pages";

type SearchParams = {
  dias?: string;
  de?: string;
  ate?: string;
  page?: string;
  tipo?: string;
};

/** Tipos de evento de cada filtro do registo. `null` = todos. */
const FILTER_TYPES: Record<ActivityFilter, EventType[] | null> = {
  tudo: null,
  marcacoes: ["booking_click", "phone_click", "whatsapp_click", "whatsapp_checkout"],
  visitas: ["page_view", "barber_view", "loyalty_click"],
  produtos: ["product_view", "add_to_cart", "whatsapp_checkout"],
};

/** Intenção de contacto: o que leva cor e unidade sempre à vista. */
const INTENT_TYPES = new Set(["booking_click", "phone_click", "whatsapp_click"]);

export const dynamic = "force-dynamic";

const timeFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
});
const shortDayFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  day: "2-digit",
  month: "short",
});
const fullFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: TZ,
  dateStyle: "long",
  timeStyle: "short",
});

/** Eventos por página no registo de actividade. */
const ACTIVITY_PAGE_SIZE = 10;
/**
 * Tecto da leitura que alimenta os gráficos e o ranking de páginas. Acima
 * disto a série fica truncada — é o compromisso de agregar na aplicação em
 * vez de na base (a API REST do Supabase não faz group by), e o painel
 * di-lo em voz alta em vez de mostrar números a menos sem avisar.
 */
const SERIES_LIMIT = 5000;

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { profile } = await requireRole(["super_admin", "manager"]);
  if (profile.role === "barbeiro") redirect("/admin/operacao");

  const sp = await searchParams;
  const range = resolveRange(sp);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const filter: ActivityFilter =
    ACTIVITY_FILTERS.find((f) => f.value === sp.tipo)?.value ?? "tudo";
  const tipo = filter === "tudo" ? undefined : filter;

  const todayStr = new Date().toLocaleDateString("pt-PT", {
    timeZone: TZ,
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const periodLabel = range.label;
  // Muda com o filtro: ao escolher outro período as secções voltam ao
  // esqueleto em vez de ficarem com os números do período anterior à vista.
  const rangeKey = `${range.fromISO}|${range.toISO}`;

  // O cabeçalho e o filtro aparecem logo a seguir à sessão. Cada secção abaixo
  // carrega por si: a actividade (que espera pelos nomes dos produtos) não
  // atrasa os indicadores, e um erro numa não apaga as outras.
  return (
    <div>
      <PageHeader
        eyebrow={todayStr}
        title="Dashboard"
        description="Visão geral das duas unidades"
        actions={
          // Secundário de propósito: era o maior botão laranja do ecrã, e
          // criar um barbeiro não é o que se vem fazer à dashboard.
          <Link
            href="/admin/barbeiros"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[13px] font-medium text-foreground transition-[background-color,transform] duration-150 ease-out-strong hover-fine:hover:bg-border active:scale-[0.96]"
          >
            <Plus aria-hidden className="h-3.5 w-3.5" /> Barbeiro
          </Link>
        }
      />

      {/* `key`: ao chegar um período novo, o filtro recomeça com as datas
       * dele em vez de guardar as que estavam escritas. */}
      <DateFilter
        key={rangeKey}
        range={range}
        basePath="/admin"
        keep={{ tipo }}
      />

      <div className="mb-4">
        <SectionBoundary label="os indicadores">
          <Suspense key={rangeKey} fallback={<MetricCardsSkeleton count={4} />}>
            <DashboardMetrics range={range} />
          </Suspense>
        </SectionBoundary>
      </div>

      {/* Ordem no telemóvel: marcações (o que interessa ao negócio) →
       * actividade → páginas. No desktop a actividade ocupa a coluna larga e
       * as outras duas empilham à direita. */}
      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr] xl:items-start">
        <div className="min-w-0 xl:col-start-2 xl:row-start-1">
          <SectionBoundary label="as marcações">
            <Suspense
              key={rangeKey}
              fallback={
                <PanelSkeleton
                  title="Cliques em Marcar"
                  subtitle={periodLabel}
                  rows={2}
                  variant="bars"
                />
              }
            >
              <DashboardBookings range={range} />
            </Suspense>
          </SectionBoundary>
        </div>

        {/* `min-w-0`: sem isto o item da grelha assume como largura mínima a
         * do conteúdo, e o caminho da página (que não quebra) empurrava a
         * hora para fora do cartão no telemóvel. */}
        <div className="min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <SectionBoundary label="a atividade recente">
            <Suspense
              key={`${rangeKey}|${page}|${filter}`}
              fallback={
                <PanelSkeleton
                  title="Atividade recente"
                  subtitle={periodLabel}
                  rows={ACTIVITY_PAGE_SIZE}
                />
              }
            >
              <DashboardActivity range={range} page={page} filter={filter} />
            </Suspense>
          </SectionBoundary>
        </div>

        <div className="min-w-0 xl:col-start-2 xl:row-start-2">
        <SectionBoundary label="as páginas mais vistas">
          <Suspense
            key={rangeKey}
            fallback={
              <PanelSkeleton
                title="Páginas mais vistas"
                subtitle={periodLabel}
                rows={6}
                variant="bars"
              />
            }
          >
            <DashboardTopPages range={range} />
          </Suspense>
        </SectionBoundary>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Leituras partilhadas entre secções
//
// `cache()` dura um pedido: os indicadores e o ranking de páginas usam a
// mesma leitura de eventos, e as duas secções que precisam das unidades
// partilham uma só ida à base.
// ─────────────────────────────────────────────────────────────────────────

const db = cache(() => createClient());

const loadUnits = cache(async () => {
  const sb = await db();
  const { data, error } = await sb.from("units").select("id, name, slug");
  if (error) throw new Error(`unidades: ${error.message}`);
  return data ?? [];
});

type TrendRow = {
  type: string;
  meta: unknown;
  created_at: string;
  unit_id: string | null;
  ref_id: string | null;
};

/** Uma leitura para os quatro gráficos e para o ranking de páginas. */
const loadTrend = cache(async (fromISO: string, toISO: string) => {
  const sb = await db();
  const { data, error } = await sb
    .from("events")
    .select("type, meta, created_at, unit_id, ref_id")
    .in("type", [
      "booking_click",
      "page_view",
      "product_view",
      "add_to_cart",
      "phone_click",
      "whatsapp_click",
    ])
    .gte("created_at", fromISO)
    .lt("created_at", toISO)
    .limit(SERIES_LIMIT);
  if (error) throw new Error(`eventos: ${error.message}`);
  return (data ?? []) as TrendRow[];
});

// ─────────────────────────────────────────────────────────────────────────
// Secções
// ─────────────────────────────────────────────────────────────────────────

async function DashboardMetrics({ range }: { range: DateRange }) {
  const sb = await db();

  // Período anterior com a mesma duração, imediatamente antes: "30 dias"
  // compara com os 30 dias anteriores a esses.
  const prevFromISO = dayStartISO(shiftDayKey(range.fromKey, -range.days));

  /** Contagem exacta de um tipo de evento dentro de um intervalo. */
  const countOf = async (type: EventType, from: string, to: string) => {
    const { count, error } = await sb
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("type", type)
      .gte("created_at", from)
      .lt("created_at", to);
    if (error) throw new Error(`contagem ${type}: ${error.message}`);
    return count ?? 0;
  };
  const now = (type: EventType) => countOf(type, range.fromISO, range.toISO);
  const before = (type: EventType) => countOf(type, prevFromISO, range.fromISO);

  // Contagens com `head: true` não trazem linhas, só o número: as oito
  // correm em paralelo e custam o mesmo que uma.
  const [
    bookings,
    pageViews,
    productViews,
    addToCart,
    prevBookings,
    prevPageViews,
    prevProductViews,
    prevAddToCart,
    trend,
  ] = await Promise.all([
    now("booking_click"),
    now("page_view"),
    now("product_view"),
    now("add_to_cart"),
    before("booking_click"),
    before("page_view"),
    before("product_view"),
    before("add_to_cart"),
    loadTrend(range.fromISO, range.toISO),
  ]);

  const seriesOf = (type: string) =>
    dailySeries(
      trend.filter((e) => e.type === type),
      range,
      (e) => e.created_at,
    );
  // ── Stat cards ──
  // Os quatro seguem o filtro e contam o mesmo percurso, por ordem: quem
  // chegou ao site, quem abriu a ficha de um produto, quem o pôs no
  // carrinho e quem foi marcar.
  return (
    // Duas colunas já no telemóvel: os quatro números cabem num ecrã. O
    // período deixou de se repetir em cada rótulo — está no filtro, por cima.
    <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <div {...staggerIndex(0)}>
        <MetricCard
          label="Marcações"
          value={bookings}
          hint="cliques em marcar"
          tone="green"
          icon={<CalendarCheck className="h-4 w-4" />}
          series={seriesOf("booking_click")}
          delta={percentDelta(bookings, prevBookings)}
        />
      </div>
      <div {...staggerIndex(1)}>
        <MetricCard
          label="Visitas"
          value={pageViews}
          hint="páginas vistas"
          tone="brand"
          icon={<Eye className="h-4 w-4" />}
          series={seriesOf("page_view")}
          delta={percentDelta(pageViews, prevPageViews)}
        />
      </div>
      <div {...staggerIndex(2)}>
        <MetricCard
          label="Produtos"
          value={productViews}
          hint="fichas abertas"
          tone="blue"
          icon={<Package className="h-4 w-4" />}
          series={seriesOf("product_view")}
          delta={percentDelta(productViews, prevProductViews)}
        />
      </div>
      <div {...staggerIndex(3)}>
        <MetricCard
          label="Carrinho"
          value={addToCart}
          hint="adicionados"
          tone="mute"
          icon={<ShoppingCart className="h-4 w-4" />}
          series={seriesOf("add_to_cart")}
          delta={percentDelta(addToCart, prevAddToCart)}
        />
      </div>
    </div>
  );
}

async function DashboardTopPages({ range }: { range: DateRange }) {
  const [trend, units] = await Promise.all([
    loadTrend(range.fromISO, range.toISO),
    loadUnits(),
  ]);
  const unitSlugs = new Set(units.map((u) => u.slug as string));

  // ── Páginas mais vistas ──
  const pathCount = new Map<string, number>();
  for (const ev of trend) {
    if (ev.type !== "page_view") continue;
    const path = safePath(ev.meta);
    if (!path) continue;
    pathCount.set(path, (pathCount.get(path) ?? 0) + 1);
  }
  const topPages: TopPage[] = Array.from(pathCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([path, views]) => ({
      path,
      label: pageLabelFromPath(path, unitSlugs),
      views,
    }));

  return (
    <TopPages
      rows={topPages}
      subtitle={range.label}
      truncated={trend.length >= SERIES_LIMIT}
    />
  );
}

async function DashboardBookings({ range }: { range: DateRange }) {
  const sb = await db();
  // Leitura própria, só de intenções de contacto: são poucas linhas, e não
  // ficam sujeitas ao tecto da leitura das séries (que as page views enchem).
  const [res, units] = await Promise.all([
    sb
      .from("events")
      .select("type, unit_id, ref_id, meta")
      .in("type", ["booking_click", "phone_click", "whatsapp_click"])
      .gte("created_at", range.fromISO)
      .lt("created_at", range.toISO)
      .limit(SERIES_LIMIT),
    loadUnits(),
  ]);
  if (res.error) throw new Error(`marcações: ${res.error.message}`);
  const rows = res.data ?? [];
  const bookings = rows.filter((r) => r.type === "booking_click");

  const tally = (keyOf: (r: (typeof rows)[number]) => string | null) => {
    const m = new Map<string, number>();
    for (const r of bookings) {
      const k = keyOf(r);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  const unitName = new Map(units.map((u) => [u.id, shortUnitName(u.name as string)]));
  // Todas as unidades aparecem, mesmo a zero: "0" numa casa é informação.
  const byUnit = tally((r) => r.unit_id ?? "none");
  const unitRows: BookingSplit[] = [
    ...units.map((u) => ({
      id: u.id as string,
      name: unitName.get(u.id) ?? "Unidade",
      count: byUnit.find(([id]) => id === u.id)?.[1] ?? 0,
    })),
    ...byUnit
      .filter(([id]) => !unitName.has(id))
      .map(([id, count]) => ({ id, name: "Sem unidade", count })),
  ].sort((a, b) => b.count - a.count);

  const sources: BookingSplit[] = tally((r) => bookingSource(r.meta))
    .slice(0, 5)
    .map(([name, count]) => ({ id: name, name, count }));

  // O `ref_id` de uma marcação é o barbeiro escolhido (ou o produto, no
  // "comprar"): só os barbeiros contam aqui.
  const refIds = [...new Set(bookings.map((b) => b.ref_id).filter((id): id is string => !!id))];
  const { data: barbers } = refIds.length
    ? await sb.from("barbers").select("id, name").in("id", refIds)
    : { data: [] as { id: string; name: string }[] };
  const barberName = new Map((barbers ?? []).map((b) => [b.id, b.name as string]));
  const barberRows: BookingSplit[] = tally((r) => (r.ref_id && barberName.has(r.ref_id) ? r.ref_id : null))
    .slice(0, 4)
    .map(([id, count]) => ({ id, name: barberName.get(id) ?? "Barbeiro", count }));

  return (
    <BookingsPanel
      total={bookings.length}
      units={unitRows}
      sources={sources}
      barbers={barberRows}
      phone={rows.filter((r) => r.type === "phone_click").length}
      whatsapp={rows.filter((r) => r.type === "whatsapp_click").length}
      subtitle={`Por unidade, botão e barbeiro · ${range.label}`}
    />
  );
}

async function DashboardActivity({
  range,
  page,
  filter,
}: {
  range: DateRange;
  page: number;
  filter: ActivityFilter;
}) {
  const sb = await db();
  const types = FILTER_TYPES[filter];

  const [recentRes, units] = await Promise.all([
    // Os cliques em marcar entram no registo: era a pergunta de quem lê —
    // "quem quis marcar, e em que casa?" — e estavam escondidos.
    (types
      ? sb
          .from("events")
          .select("id, type, ref_id, meta, unit_id, created_at", { count: "exact" })
          .in("type", types)
      : sb
          .from("events")
          .select("id, type, ref_id, meta, unit_id, created_at", { count: "exact" })
    )
      .gte("created_at", range.fromISO)
      .lt("created_at", range.toISO)
      .order("created_at", { ascending: false })
      .range((page - 1) * ACTIVITY_PAGE_SIZE, page * ACTIVITY_PAGE_SIZE - 1),
    loadUnits(),
  ]);
  if (recentRes.error) throw new Error(`actividade: ${recentRes.error.message}`);

  const total = recentRes.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
  // Página pedida à mão além do fim: em vez de um registo vazio com 300
  // eventos no intervalo, volta-se à última página real.
  if (page > pageCount && total > 0) {
    const qs = new URLSearchParams(range.params as Record<string, string>);
    if (filter !== "tudo") qs.set("tipo", filter);
    if (pageCount > 1) qs.set("page", String(pageCount));
    redirect(`/admin${qs.toString() ? `?${qs}` : ""}`);
  }

  const unitById = new Map(
    units.map((u) => [u.id, shortUnitName(u.name as string)]),
  );
  const unitSlugs = new Set(units.map((u) => u.slug as string));

  // ── Actividade recente ──
  // Os eventos guardam só um `ref_id`. Sem esta segunda ida à base, a tabela
  // mostrava oito caracteres de um UUID onde devia estar o nome do produto.
  const events = recentRes.data ?? [];
  const productIds = [
    ...new Set(
      events
        .filter(
          (e) =>
            e.type === "product_view" ||
            e.type === "add_to_cart" ||
            e.type === "booking_click",
        )
        .map((e) => e.ref_id)
        .filter((id): id is string => !!id),
    ),
  ];
  // O `ref_id` de uma marcação tanto pode ser barbeiro como produto: pede-se
  // a ambas as tabelas e fica o que existir.
  const barberIds = [
    ...new Set(
      events
        .filter((e) => e.type === "barber_view" || e.type === "booking_click")
        .map((e) => e.ref_id)
        .filter((id): id is string => !!id),
    ),
  ];

  // Os nomes são um extra: se esta leitura falhar, a linha diz "Produto" em
  // vez de partir a secção inteira.
  const [{ data: products }, { data: barbers }] = await Promise.all([
    productIds.length
      ? sb.from("products").select("id, name, image_url").in("id", productIds)
      : Promise.resolve({ data: [] as ProductLite[] }),
    barberIds.length
      ? sb.from("barbers").select("id, name, photo_url").in("id", barberIds)
      : Promise.resolve({ data: [] as BarberLite[] }),
  ]);

  const productById = new Map(
    (products ?? []).map((p) => [p.id, p as ProductLite]),
  );
  const barberById = new Map(
    (barbers ?? []).map((b) => [b.id, b as BarberLite]),
  );

  const todayKey = dayKey();
  const yesterdayKey = shiftDayKey(todayKey, -1);

  const activity: ActivityItem[] = events.map((ev) => {
    const created = new Date(ev.created_at as string);
    const key = dayKey(created);
    const path = safePath(ev.meta);
    const type = ev.type as string;

    let title = path ? pageLabelFromPath(path, unitSlugs) : "Visita";
    let detail: string | null = null;
    let imageUrl: string | null = null;
    let fallback: ActivityItem["fallback"] = "page";

    if (type === "booking_click") {
      const b = ev.ref_id ? barberById.get(ev.ref_id) : undefined;
      const p = ev.ref_id ? productById.get(ev.ref_id) : undefined;
      fallback = "booking";
      if (b) {
        title = `Marcar com ${b.name.split(" ")[0]}`;
        imageUrl = b.photo_url ?? null;
      } else if (p) {
        title = `Comprar ${p.name}`;
        imageUrl = p.image_url ?? null;
      } else {
        title = "Clicou em Marcar";
      }
      const service = bookingService(ev.meta);
      detail = service
        ? `${service} · ${bookingSource(ev.meta)}`
        : bookingSource(ev.meta);
    } else if (type === "phone_click") {
      title = "Ligou para a barbearia";
      fallback = "phone";
    } else if (type === "whatsapp_click") {
      title = "Abriu o WhatsApp";
      fallback = "chat";
    } else if (type === "product_view" || type === "add_to_cart") {
      const p = ev.ref_id ? productById.get(ev.ref_id) : undefined;
      title = p?.name ?? "Produto";
      imageUrl = p?.image_url ?? null;
      fallback = type === "add_to_cart" ? "cart" : "product";
    } else if (type === "barber_view") {
      const b = ev.ref_id ? barberById.get(ev.ref_id) : undefined;
      title = b?.name ?? "Barbeiro";
      imageUrl = b?.photo_url ?? null;
      fallback = "barber";
    } else if (type === "whatsapp_checkout") {
      title = "Pedido enviado por WhatsApp";
      fallback = "chat";
    } else if (type === "loyalty_click") {
      title = "Programa de pontos";
      fallback = "gift";
    }

    return {
      id: String(ev.id),
      type,
      title,
      detail,
      path,
      imageUrl,
      fallback,
      intent: INTENT_TYPES.has(type),
      unitName: ev.unit_id ? (unitById.get(ev.unit_id) ?? null) : null,
      time: timeFmt.format(created),
      dayLabel:
        key === todayKey
          ? "Hoje"
          : key === yesterdayKey
            ? "Ontem"
            : shortDayFmt.format(created).replace(".", ""),
      fullDate: fullFmt.format(created),
    };
  });

  return (
    <>
      <ActivityFeed
        items={activity}
        subtitle={`Marcações, visitas e produtos · ${range.label}`}
        filter={filter}
        filterHref={(f) => {
          const qs = new URLSearchParams(range.params as Record<string, string>);
          if (f !== "tudo") qs.set("tipo", f);
          const str = qs.toString();
          return str ? `/admin?${str}` : "/admin";
        }}
      />
      <Pagination
        page={page}
        pageCount={pageCount}
        total={total}
        pageSize={ACTIVITY_PAGE_SIZE}
        basePath="/admin"
        params={{ ...range.params, tipo: filter === "tudo" ? undefined : filter }}
        noun={["evento", "eventos"]}
        scroll={false}
      />
    </>
  );
}

type ProductLite = { id: string; name: string; image_url: string | null };
type BarberLite = { id: string; name: string; photo_url: string | null };

/** Caracteres de controlo, que não existem num caminho verdadeiro. */
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

/**
 * Caminho de página guardado no evento, se for utilizável como link.
 *
 * `meta` vem de `POST /api/analytics`, que é público e não autenticado:
 * qualquer pessoa pode escrever lá o que quiser. Como o painel transforma
 * este valor num `href`, só passam caminhos internos — "/algo". Um
 * `javascript:` ou um `//exemplo.com` (que o browser lê como outro domínio)
 * ficam de fora.
 */
function safePath(meta: unknown): string | null {
  if (!meta || typeof meta !== "object") return null;
  const value = (meta as { path?: unknown }).path;
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (CONTROL_CHARS.test(value)) return null;
  return value.slice(0, 180);
}
