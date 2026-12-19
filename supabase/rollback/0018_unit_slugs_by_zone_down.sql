-- Desfaz 0018: volta aos endereços antigos das unidades.
-- Atenção: com o next.config.ts atual, os endereços antigos redirecionam para
-- os novos. Reverter também esse bloco (RENAMED_UNITS) antes de aplicar isto.

update public.units set slug = 'barbearia-of-brothers'
 where slug = 'leiria-centro'
   and not exists (select 1 from public.units where slug = 'barbearia-of-brothers');

update public.units set slug = 'barbearia-of-brothers-2'
 where slug = 'vale-de-lobos'
   and not exists (select 1 from public.units where slug = 'barbearia-of-brothers-2');
