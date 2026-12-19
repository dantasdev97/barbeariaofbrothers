-- =====================================================================
-- 0018 · Endereços das unidades com o nome da zona
-- =====================================================================
--
-- /barbearia-of-brothers    →  /leiria-centro
-- /barbearia-of-brothers-2  →  /vale-de-lobos
--
-- Os endereços antigos não diziam onde ficava cada casa e as duas páginas
-- competiam com a homepage por "barbearia leiria" (Semrush, base pt,
-- dezembro de 2026: a Unidade 2 aparecia em 40.º/41.º para a mesma pesquisa
-- em que a homepage está em 8.º).
--
-- Ordem de aplicação: indiferente. O código aceita os dois nomes
-- (`src/lib/unit-slugs.ts`) e o next.config.ts redireciona os antigos (308).
-- Aplicar logo a seguir ao deploy, para o canonical, o sitemap e os links
-- internos passarem a usar os endereços novos.
--
-- Seguro de reaplicar: só muda linhas que ainda têm o nome antigo.
-- Para desfazer: supabase/rollback/0018_unit_slugs_by_zone_down.sql.

update public.units set slug = 'leiria-centro'
 where slug = 'barbearia-of-brothers'
   and not exists (select 1 from public.units where slug = 'leiria-centro');

update public.units set slug = 'vale-de-lobos'
 where slug = 'barbearia-of-brothers-2'
   and not exists (select 1 from public.units where slug = 'vale-de-lobos');
