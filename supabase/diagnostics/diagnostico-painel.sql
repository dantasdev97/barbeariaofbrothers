-- =====================================================================
-- Diagnóstico do painel — SÓ LEITURA
-- =====================================================================
--
-- Como usar: Supabase → SQL Editor → New query → colar tudo → Run.
-- O resultado é uma única coluna de texto. Copia todas as linhas
-- (ou "Export → CSV") e envia.
--
-- O que faz:
--   1. tamanho e atividade de cada tabela (linhas, leituras sequenciais);
--   2. índices existentes e quantas vezes foram usados;
--   3. chaves estrangeiras sem índice;
--   4. políticas RLS;
--   5. planos de execução (EXPLAIN ANALYZE) das consultas do painel,
--      primeiro sem RLS e depois como o dono autenticado (com RLS);
--   6. as consultas mais pesadas, se pg_stat_statements estiver ativo.
--
-- O que NÃO faz: não altera dados, não cria índices nem tabelas.
-- A única coisa criada é uma função temporária (pg_temp), que desaparece
-- sozinha quando a ligação fecha. O EXPLAIN ANALYZE executa as consultas
-- de leitura para medir o tempo real; nenhuma delas escreve.
-- O resultado não inclui nomes, emails, telefones nem outros dados de
-- clientes — só nomes de tabelas, contagens e tempos.
-- =====================================================================

create or replace function pg_temp.diagnostico_painel()
returns setof text
language plpgsql
as $$
declare
  r record;
  l text;
  q record;
  dono uuid;
  desde text := quote_literal((now() - interval '30 days')::text);
  inicio_mes text := quote_literal(date_trunc('month', now())::text);
  consultas text[][] := array[
    ['Painel · série de 30 dias (gráfico)',
     'select type, meta, created_at from public.events
       where type in (''booking_click'',''page_view'',''product_view'',''add_to_cart'')
         and created_at >= ' || desde || ' and created_at < now() limit 5000'],
    ['Painel · contagem de um indicador (×4 por página)',
     'select count(*) from public.events
       where type = ''booking_click'' and created_at >= ' || desde || ' and created_at < now()'],
    ['Painel · atividade recente (página 1)',
     'select id, type, ref_id, meta, unit_id, created_at from public.events
       where type <> ''booking_click'' and created_at >= ' || desde || ' and created_at < now()
       order by created_at desc limit 20'],
    ['Painel · total da atividade (count exact)',
     'select count(*) from public.events
       where type <> ''booking_click'' and created_at >= ' || desde || ' and created_at < now()'],
    ['Fidelidade · movimentos de 30 dias',
     'select id, type, points, created_at, reward_id, service_id, client_id, unit_id, note
        from public.loyalty_transactions
       where created_at >= ' || desde || ' order by created_at desc limit 5000'],
    ['Fidelidade · saldos (view client_unit_balances)',
     'select balance from public.client_unit_balances limit 5000'],
    ['Fidelidade · clientes novos este mês',
     'select count(*) from public.clients where created_at >= ' || inicio_mes],
    ['Clientes · página 1 (com count exact)',
     'select id, count(*) over () from public.clients order by created_at desc limit 20']
  ];
  i int;
begin
  return next '=== 0. Versão ===';
  return next version();

  return next '';
  return next '=== 1. Tabelas: tamanho e leituras ===';
  for r in
    select c.relname, c.reltuples::bigint as linhas,
           pg_size_pretty(pg_total_relation_size(c.oid)) as tamanho,
           s.seq_scan, s.seq_tup_read, s.idx_scan, s.n_live_tup, s.n_dead_tup,
           s.last_autoanalyze
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      left join pg_stat_user_tables s on s.relid = c.oid
     where n.nspname = 'public' and c.relkind in ('r', 'p')
     order by pg_total_relation_size(c.oid) desc
  loop
    return next format(
      '%s | linhas=%s | %s | seq_scan=%s (linhas lidas=%s) | idx_scan=%s | mortas=%s | analyze=%s',
      r.relname, coalesce(r.n_live_tup, r.linhas), r.tamanho, r.seq_scan, r.seq_tup_read,
      r.idx_scan, r.n_dead_tup, coalesce(r.last_autoanalyze::text, 'nunca'));
  end loop;

  return next '';
  return next '=== 2. Índices e uso ===';
  for r in
    select s.relname, s.indexrelname, s.idx_scan,
           pg_size_pretty(pg_relation_size(s.indexrelid)) as tamanho,
           pg_get_indexdef(s.indexrelid) as def
      from pg_stat_user_indexes s
     where s.schemaname = 'public'
     order by s.relname, s.indexrelname
  loop
    return next format('%s | usos=%s | %s | %s', r.relname, r.idx_scan, r.tamanho, r.def);
  end loop;

  return next '';
  return next '=== 3. Chaves estrangeiras sem índice na 1.ª coluna ===';
  for r in
    select c.conrelid::regclass as tabela, c.conname, pg_get_constraintdef(c.oid) as def
      from pg_constraint c
     where c.contype = 'f'
       and c.connamespace = 'public'::regnamespace
       and not exists (
         select 1 from pg_index i
          where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
     order by 1, 2
  loop
    return next format('%s | %s | %s', r.tabela, r.conname, r.def);
  end loop;

  return next '';
  return next '=== 4. Políticas RLS ===';
  for r in
    select c.relname, c.relrowsecurity as rls_ligada,
           p.policyname, p.cmd, p.roles::text as roles, p.qual, p.with_check
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
     where n.nspname = 'public' and c.relkind = 'r'
     order by c.relname, p.policyname
  loop
    return next format('%s | rls=%s | %s | %s | %s | using: %s | check: %s',
      r.relname, r.rls_ligada, coalesce(r.policyname, '(sem políticas)'), r.cmd, r.roles,
      coalesce(r.qual, '-'), coalesce(r.with_check, '-'));
  end loop;

  return next '';
  return next '=== 5a. Planos sem RLS (como postgres) ===';
  for i in 1 .. array_length(consultas, 1) loop
    return next '--- ' || consultas[i][1];
    begin
      for l in execute 'explain (analyze, buffers) ' || consultas[i][2] loop
        return next l;
      end loop;
    exception when others then
      return next 'falhou: ' || sqlerrm;
    end;
  end loop;

  return next '';
  return next '=== 5b. Planos com RLS (como o dono autenticado) ===';
  select id into dono from public.profiles where role = 'super_admin' order by created_at limit 1;
  if dono is null then
    return next '(não há perfil super_admin — passo ignorado)';
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', dono, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', dono::text, true);
    for i in 1 .. array_length(consultas, 1) loop
      return next '--- ' || consultas[i][1];
      begin
        execute 'set local role authenticated';
        for l in execute 'explain (analyze, buffers) ' || consultas[i][2] loop
          return next l;
        end loop;
        execute 'reset role';
      exception when others then
        execute 'reset role';
        return next 'falhou: ' || sqlerrm;
      end;
    end loop;
  end if;

  return next '';
  return next '=== 6. Consultas mais pesadas (pg_stat_statements) ===';
  if exists (select 1 from pg_extension where extname = 'pg_stat_statements') then
    begin
      for q in execute
        'select calls, round(total_exec_time::numeric, 1) as total_ms,
                round(mean_exec_time::numeric, 2) as media_ms, rows,
                left(regexp_replace(query, ''\s+'', '' '', ''g''), 220) as texto
           from pg_stat_statements
          where query ilike ''%public.%'' or query ilike ''%from "%''
          order by total_exec_time desc limit 25'
      loop
        return next format('chamadas=%s | total=%s ms | média=%s ms | linhas=%s | %s',
          q.calls, q.total_ms, q.media_ms, q.rows, q.texto);
      end loop;
    exception when others then
      return next 'sem acesso: ' || sqlerrm;
    end;
  else
    return next '(extensão não ativa)';
  end if;
end;
$$;

select * from pg_temp.diagnostico_painel();
