-- ---------------------------------------------------------------------
-- 0016 — Escolha foto/vídeo no topo da unidade e galeria "Trabalhos"
-- ---------------------------------------------------------------------
-- hero_media: o que abre a página da unidade. 'video' ou 'image'; NULL
--             mantém o comportamento anterior (vídeo se houver, senão a
--             foto do banner).
-- gallery:    URLs das fotos da secção "Trabalhos" da página da unidade.
--             Vazio = a secção não aparece.
--
-- Seguro de reaplicar: só acrescenta o que ainda não existe. O site
-- funciona sem esta migração (usa o comportamento anterior e esconde a
-- galeria); o painel só consegue guardar as duas opções depois dela.

alter table public.units
  add column if not exists hero_media text,
  add column if not exists gallery text[] not null default '{}';

alter table public.units
  drop constraint if exists units_hero_media_check;
alter table public.units
  add constraint units_hero_media_check
  check (hero_media is null or hero_media in ('video', 'image'));
