-- =====================================================================
-- 0021 · Of Brothers Club: ranking do mês por pontos
-- =====================================================================
--
-- Só acrescenta. Nenhuma linha existente é alterada ou apagada.
--
-- O ranking passa a ordenar por **pontos ganhos no mês** em vez de
-- visitas. Contam serviços (`earn`), bónus (`bonus`: Instagram, registo…)
-- e acertos do admin (`adjust`, que podem ser negativos). Trocar pontos
-- (`redeem`) **não** faz descer. Recomeça sozinho no dia 1.
--
-- A função antiga `club_month_board` (0019) fica como está: o site usa-a
-- enquanto esta migração não correr, e o rollback é só apagar o que aqui
-- se cria.
--
-- Os níveis continuam a contar visitas (12 meses), como no cartão.
--
-- Seguro de reaplicar. Para desfazer:
-- supabase/rollback/0021_club_points_ranking_down.sql.

-- 1. Coroas: guardam também os pontos com que se ganhou. As antigas ficam
--    com `points` a null (foram ganhas por visitas).
alter table public.club_crowns
  add column if not exists points int;

-- Quem ganha só com pontos de bónus pode ter 0 visitas no mês: a regra
-- `visits > 0` passa a `visits >= 0`. Nenhuma linha existente deixa de a
-- cumprir.
alter table public.club_crowns
  drop constraint if exists club_crowns_visits_check;
alter table public.club_crowns
  add constraint club_crowns_visits_check check (visits >= 0);

-- 2. O quadro de um mês numa unidade, por pontos.
--
-- Uma linha por cliente com pontos (> 0) no mês. Ordem: mais pontos
-- primeiro; empate → quem lá chegou primeiro (o último movimento que
-- contou). `visits` (dias com serviço no mês) fica para o painel.
--
-- Como a 0019: devolve nomes completos e contagens, por isso só o
-- service_role a pode chamar. O servidor decide o que cada um vê.
create or replace function public.club_month_points_board(p_unit uuid, p_month date)
returns table (
  client_id   uuid,
  name        text,
  avatar_url  text,
  points      int,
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
  month_tx as (
    -- Usa o índice loyalty_tx_unit_created (unit_id, created_at).
    select t.client_id, t.type, t.points, t.created_at
    from public.loyalty_transactions t, bounds b
    where t.unit_id = p_unit
      and t.type in ('earn', 'bonus', 'adjust')
      and t.created_at >= b.t0
      and t.created_at <  b.t1
  ),
  month_scores as (
    select
      m.client_id,
      sum(m.points)::int as points,
      count(distinct (m.created_at at time zone 'Europe/Lisbon')::date)
        filter (where m.type = 'earn')::int as visits,
      max(m.created_at) as reached_at
    from month_tx m
    group by m.client_id
    having sum(m.points) > 0
  ),
  year_counts as (
    -- O nível: visitas nos últimos 365 dias, em qualquer unidade — a mesma
    -- regra do cartão (src/lib/club/levels.ts). Índice por cliente.
    select
      t.client_id,
      count(distinct (t.created_at at time zone 'Europe/Lisbon')::date)::int as visits_year
    from public.loyalty_transactions t
    where t.type = 'earn'
      and t.client_id in (select month_scores.client_id from month_scores)
      and t.created_at >= now() - interval '365 days'
    group by t.client_id
  )
  select
    c.id,
    c.name,
    c.avatar_url,
    s.points,
    s.visits,
    s.reached_at,
    coalesce(y.visits_year, 0),
    coalesce(u.raw_user_meta_data->>'club_ranking', '') = 'true',
    c.club_excluded_at is not null
  from month_scores s
  join public.clients c on c.id = s.client_id
  left join year_counts y on y.client_id = s.client_id
  left join auth.users u on u.id = c.auth_user_id
  order by s.points desc, s.reached_at asc;
$$;

revoke all on function public.club_month_points_board(uuid, date) from public, anon, authenticated;
grant execute on function public.club_month_points_board(uuid, date) to service_role;
