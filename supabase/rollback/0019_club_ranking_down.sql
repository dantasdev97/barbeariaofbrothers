-- Desfaz 0019 · Of Brothers Club: ranking do mês e coroas.
--
-- Apaga as coroas atribuídas e as exclusões feitas no painel. As visitas e
-- os pontos (loyalty_transactions) não são tocados, nem a autorização dos
-- clientes, que vive nos metadados da conta.

drop function if exists public.club_month_board(uuid, date);
drop table if exists public.club_crowns;
drop table if exists public.club_months;

alter table public.clients
  drop column if exists club_excluded_at,
  drop column if exists club_excluded_reason;
