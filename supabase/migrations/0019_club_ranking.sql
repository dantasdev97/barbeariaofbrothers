-- =====================================================================
-- 0019 · Of Brothers Club: ranking do mês e coroas
-- =====================================================================
--
-- Só acrescenta. Nenhuma linha existente é alterada ou apagada.
--
-- O ranking não guarda contagens: é calculado das visitas (`earn`) do mês,
-- por isso "reinicia" sozinho no dia 1 e não há nada para limpar.
--
-- A autorização do cliente continua onde já está desde a fase 2, nos
-- metadados da conta (`auth.users.raw_user_meta_data->>'club_ranking'`).
-- A função abaixo lê-a diretamente: não há cópia para manter em sincronia,
-- e as escolhas que os clientes já fizeram contam desde o primeiro dia.
--
-- Ordem de aplicação: indiferente. Sem esta migração o site mostra
-- "O ranking abre em breve" em vez de dar erro.
-- Seguro de reaplicar (if not exists / create or replace).
-- Para desfazer: supabase/rollback/0019_club_ranking_down.sql.

-- 1. Exclusão pelo admin (ex.: suspeita de visitas falsas). Reversível:
--    repor = voltar a pôr as duas colunas a null.
alter table public.clients
  add column if not exists club_excluded_at timestamptz,
  add column if not exists club_excluded_reason text;

-- 2. Coroas: o 1.º lugar de cada unidade em cada mês fechado. Empate =
--    coroa partilhada (uma linha por cliente). O admin pode revogar.
create table if not exists public.club_crowns (
  id             uuid primary key default gen_random_uuid(),
  unit_id        uuid not null references public.units(id) on delete cascade,
  month          date not null check (extract(day from month) = 1),
  client_id      uuid not null references public.clients(id) on delete cascade,
  visits         int  not null check (visits > 0),
  awarded_at     timestamptz not null default now(),
  revoked_at     timestamptz,
  revoked_reason text,
  unique (unit_id, month, client_id)
);

create index if not exists club_crowns_client
  on public.club_crowns (client_id);

-- 3. Meses já fechados por unidade, com ou sem vencedor. Sem isto, um mês
--    sem participantes voltava a ser avaliado a cada visita à página — e um
--    cliente que autorizasse mais tarde podia ganhar um mês já passado.
create table if not exists public.club_months (
  unit_id    uuid not null references public.units(id) on delete cascade,
  month      date not null check (extract(day from month) = 1),
  settled_at timestamptz not null default now(),
  primary key (unit_id, month)
);

-- Só o servidor (service_role) lê e escreve. RLS ligada e sem políticas:
-- nenhum pedido do browser, anónimo ou com sessão, chega a estas tabelas.
alter table public.club_crowns enable row level security;
alter table public.club_months enable row level security;

-- 4. O quadro de um mês numa unidade: uma linha por cliente com visitas.
--
-- Uma visita = um dia (hora de Lisboa) com pelo menos um serviço. Ordem:
-- mais visitas primeiro; empate → quem lá chegou primeiro (a hora do
-- primeiro serviço do último dia que contou).
--
-- Devolve nomes completos e contagens, por isso **não** é executável pelo
-- browser: só pelo service_role. O servidor decide o que cada um vê — o
-- público só nome abreviado, avatar e nível; o próprio, a sua contagem;
-- o admin, tudo.
create or replace function public.club_month_board(p_unit uuid, p_month date)
returns table (
  client_id   uuid,
  name        text,
  avatar_url  text,
  visits      int,
  reached_at  timestamptz,
  visits_year int,
  opted_in    boolean,
  excluded    boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select
      (date_trunc('month', p_month)::timestamp at time zone 'Europe/Lisbon') as t0,
      ((date_trunc('month', p_month) + interval '1 month')::timestamp at time zone 'Europe/Lisbon') as t1
  ),
  days as (
    -- Usa o índice loyalty_tx_unit_created (unit_id, created_at).
    select
      t.client_id,
      (t.created_at at time zone 'Europe/Lisbon')::date as d,
      min(t.created_at) as first_at
    from public.loyalty_transactions t, bounds b
    where t.unit_id = p_unit
      and t.type = 'earn'
      and t.created_at >= b.t0
      and t.created_at <  b.t1
    group by 1, 2
  ),
  month_counts as (
    select days.client_id, count(*)::int as visits, max(days.first_at) as reached_at
    from days
    group by days.client_id
  ),
  year_counts as (
    -- O nível: visitas nos últimos 365 dias, em qualquer unidade — a mesma
    -- regra do cartão (src/lib/club/levels.ts). Índice por cliente.
    select
      t.client_id,
      count(distinct (t.created_at at time zone 'Europe/Lisbon')::date)::int as visits_year
    from public.loyalty_transactions t
    where t.type = 'earn'
      and t.client_id in (select month_counts.client_id from month_counts)
      and t.created_at >= now() - interval '365 days'
    group by t.client_id
  )
  select
    c.id,
    c.name,
    c.avatar_url,
    m.visits,
    m.reached_at,
    coalesce(y.visits_year, 0),
    coalesce(u.raw_user_meta_data->>'club_ranking', '') = 'true',
    c.club_excluded_at is not null
  from month_counts m
  join public.clients c on c.id = m.client_id
  left join year_counts y on y.client_id = m.client_id
  left join auth.users u on u.id = c.auth_user_id
  order by m.visits desc, m.reached_at asc;
$$;

revoke all on function public.club_month_board(uuid, date) from public, anon, authenticated;
grant execute on function public.club_month_board(uuid, date) to service_role;
