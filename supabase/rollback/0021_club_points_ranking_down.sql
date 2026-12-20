-- Desfaz 0021. O site volta a ordenar por visitas (função da 0019).
-- A coluna `points` das coroas fica (apagá-la perdia dados); é ignorada.
drop function if exists public.club_month_points_board(uuid, date);
-- Repor `visits > 0` só se nenhuma coroa tiver 0 visitas:
-- alter table public.club_crowns drop constraint if exists club_crowns_visits_check;
-- alter table public.club_crowns add constraint club_crowns_visits_check check (visits > 0);
