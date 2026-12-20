-- =====================================================================
-- 0020 · Of Brothers Club: todos os participantes no ranking
-- =====================================================================
--
-- Só acrescenta uma função de leitura. Nenhuma tabela nem linha muda.
--
-- `club_month_board` (0019) só devolve quem já teve visita no mês. Quem
-- autorizou aparecer mas ainda não veio este mês ficava invisível, e o
-- quadro parecia vazio no início de cada mês. Esta função devolve quem
-- participa numa unidade (cartão dessa unidade, autorização ativa e não
-- excluído), para o cartão mostrar também "à espera da primeira visita".
--
-- Sem esta migração o site mostra só quem já tem visitas, como até aqui.
-- Seguro de reaplicar (create or replace).
-- Para desfazer: supabase/rollback/0020_club_participants_down.sql.

create or replace function public.club_unit_participants(p_unit uuid)
returns table (
  client_id   uuid,
  name        text,
  avatar_url  text,
  visits_year int
)
language sql
stable
security definer
set search_path = public
as $$
  with members as (
    select c.id, c.name, c.avatar_url
    from public.clients c
    join auth.users u on u.id = c.auth_user_id
    where c.unit_id = p_unit
      and c.club_excluded_at is null
      and coalesce(u.raw_user_meta_data->>'club_ranking', '') = 'true'
    limit 500
  )
  select
    m.id,
    m.name,
    m.avatar_url,
    coalesce((
      -- O nível: as mesmas regras de `club_month_board`.
      select count(distinct (t.created_at at time zone 'Europe/Lisbon')::date)::int
      from public.loyalty_transactions t
      where t.client_id = m.id
        and t.type = 'earn'
        and t.created_at >= now() - interval '365 days'
    ), 0)
  from members m;
$$;

revoke all on function public.club_unit_participants(uuid) from public, anon, authenticated;
grant execute on function public.club_unit_participants(uuid) to service_role;
