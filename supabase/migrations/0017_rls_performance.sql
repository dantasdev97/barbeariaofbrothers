-- =====================================================================
-- 0017 · Regras de acesso (RLS): limpeza, desempenho e eventos
-- =====================================================================
--
-- Baseado no diagnóstico de produção (supabase/diagnostics/diagnostico-painel.sql)
-- de 2026-12-09. Para desfazer: supabase/rollback/0017_rls_performance_down.sql.
--
-- 1. Regras duplicadas
--    Em produção existiam, além das regras das migrações, sete regras com
--    nomes com espaços ("admin read events", "public read active units"…)
--    que não estão em nenhuma migração — criadas à mão no início do projeto.
--    Faziam exatamente o mesmo que as oficiais. Como regras permissivas se
--    combinam com OR, o Postgres avaliava as duas em cada linha. Saem.
--
-- 2. Funções avaliadas uma vez por consulta, não uma vez por linha
--    `is_super_admin()`, `is_staff()`, `current_unit_id()`… são STABLE e
--    não dependem da linha, mas numa regra RLS escrita como `using
--    (is_staff())` o Postgres chama-as para cada linha lida. Cada chamada é
--    uma consulta a `profiles` — 3,8 milhões de leituras de `profiles` no
--    diagnóstico, para uma tabela de 3 linhas. Escritas como
--    `(select is_staff())` passam a um InitPlan: calculadas uma vez e
--    reutilizadas. É a recomendação da própria Supabase
--    ("RLS performance: wrap functions with select"). O resultado de cada
--    regra é o mesmo; só muda quantas vezes é calculado.
--
-- 3. Ninguém escreve diretamente em `events`
--    `public_insert_events` (e a duplicada "insert events") permitiam a
--    qualquer pessoa com a chave anónima — que é pública — inserir eventos
--    diretamente pela API do Supabase, sem passar pela validação de
--    /api/analytics. O site regista eventos só por essa rota, que usa o
--    service role (ignora a RLS); a regra não faz falta a nada.
--
-- 4. Gerentes passam a ver os eventos
--    O painel (/admin) abre para `super_admin` e `manager`, mas a leitura de
--    `events` só era permitida ao `super_admin`: um gerente via todos os
--    indicadores a zero. Decisão do dono (2026-12-09): o gerente vê as duas
--    unidades. `is_manager()` inclui o super_admin.
--
-- 5. Índice repetido
--    `clients_phone_idx` é igual ao índice único `clients_phone_key` (0 usos
--    no diagnóstico). Cada escrita em `clients` atualizava os dois.
--
-- Não há índices novos: com ~7 400 eventos as consultas do painel levam
-- 1–13 ms na base de dados. Rever quando `events` passar das ~100 mil linhas.
-- =====================================================================

begin;

-- 1. Regras duplicadas (só existem em produção) -------------------------
drop policy if exists "admin read events"           on public.events;
drop policy if exists "insert events"               on public.events;
drop policy if exists "admin write units"           on public.units;
drop policy if exists "public read active units"    on public.units;
drop policy if exists "public read active barbers"  on public.barbers;
drop policy if exists "public read active products" on public.products;
drop policy if exists "public read categories"      on public.product_categories;

-- 3. Sem inserção direta em events -------------------------------------
drop policy if exists public_insert_events on public.events;

-- 2 + 4. events ---------------------------------------------------------
drop policy if exists admin_read_events on public.events;
create policy admin_read_events on public.events
  for select using ((select public.is_manager()));

-- 2. Mesmas regras, funções numa subconsulta ----------------------------

-- units / barbers / products / categorias / perfis (dono)
drop policy if exists admin_all_units on public.units;
create policy admin_all_units on public.units
  for all using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

drop policy if exists admin_all_barbers on public.barbers;
create policy admin_all_barbers on public.barbers
  for all using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

drop policy if exists self_read_own_barber on public.barbers;
create policy self_read_own_barber on public.barbers
  for select using (auth_user_id = (select auth.uid()));

drop policy if exists admin_all_products on public.products;
create policy admin_all_products on public.products
  for all using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

drop policy if exists admin_all_categories on public.product_categories;
create policy admin_all_categories on public.product_categories
  for all using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

drop policy if exists admin_all_profiles on public.profiles;
create policy admin_all_profiles on public.profiles
  for all using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

drop policy if exists self_or_admin_read_profile on public.profiles;
create policy self_or_admin_read_profile on public.profiles
  for select using (id = (select auth.uid()) or (select public.is_super_admin()));

-- clientes
drop policy if exists staff_read_clients on public.clients;
create policy staff_read_clients on public.clients
  for select using ((select public.is_staff()));

drop policy if exists manager_write_clients on public.clients;
create policy manager_write_clients on public.clients
  for all using ((select public.is_manager())) with check ((select public.is_manager()));

drop policy if exists self_read_own_client on public.clients;
create policy self_read_own_client on public.clients
  for select using (auth_user_id = (select auth.uid()));

-- catálogo da fidelidade
drop policy if exists staff_read_services on public.loyalty_services;
create policy staff_read_services on public.loyalty_services
  for select using ((select public.is_staff()));

drop policy if exists manager_write_services on public.loyalty_services;
create policy manager_write_services on public.loyalty_services
  for all using ((select public.is_manager())) with check ((select public.is_manager()));

drop policy if exists staff_read_rewards on public.loyalty_rewards;
create policy staff_read_rewards on public.loyalty_rewards
  for select using ((select public.is_staff()));

drop policy if exists manager_write_rewards on public.loyalty_rewards;
create policy manager_write_rewards on public.loyalty_rewards
  for all using ((select public.is_manager())) with check ((select public.is_manager()));

drop policy if exists staff_read_bonuses on public.loyalty_bonuses;
create policy staff_read_bonuses on public.loyalty_bonuses
  for select using ((select public.is_staff()));

drop policy if exists manager_write_bonuses on public.loyalty_bonuses;
create policy manager_write_bonuses on public.loyalty_bonuses
  for all using ((select public.is_manager())) with check ((select public.is_manager()));

-- movimentos e cupões
drop policy if exists scope_unit_transactions on public.loyalty_transactions;
create policy scope_unit_transactions on public.loyalty_transactions
  for select using (
    (select public.is_staff())
    and ((select public.current_role()) = 'super_admin' or unit_id = (select public.current_unit_id()))
  );

drop policy if exists self_read_own_transactions on public.loyalty_transactions;
create policy self_read_own_transactions on public.loyalty_transactions
  for select using (client_id = (select public.current_client_id()));

drop policy if exists staff_read_coupons on public.loyalty_coupons;
create policy staff_read_coupons on public.loyalty_coupons
  for select using ((select public.is_staff()));

drop policy if exists self_read_own_coupons on public.loyalty_coupons;
create policy self_read_own_coupons on public.loyalty_coupons
  for select using (client_id = (select public.current_client_id()));

-- 5. Índice repetido ----------------------------------------------------
drop index if exists public.clients_phone_idx;

commit;
