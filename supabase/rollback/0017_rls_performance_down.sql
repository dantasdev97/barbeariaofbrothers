-- =====================================================================
-- Desfaz 0017_rls_performance.sql
-- =====================================================================
-- Repõe as regras exatamente como estavam em produção a 2026-12-09
-- (incluindo as sete duplicadas e a inserção pública em `events`) e o
-- índice `clients_phone_idx`. Não mexe em dados.
-- =====================================================================

begin;

-- events: só o dono lê; qualquer pessoa insere
drop policy if exists admin_read_events on public.events;
create policy admin_read_events on public.events
  for select using (public.is_super_admin());
create policy public_insert_events on public.events
  for insert with check (true);

-- regras com a função chamada por linha
drop policy if exists admin_all_units on public.units;
create policy admin_all_units on public.units
  for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists admin_all_barbers on public.barbers;
create policy admin_all_barbers on public.barbers
  for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists self_read_own_barber on public.barbers;
create policy self_read_own_barber on public.barbers
  for select using (auth_user_id = auth.uid());

drop policy if exists admin_all_products on public.products;
create policy admin_all_products on public.products
  for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists admin_all_categories on public.product_categories;
create policy admin_all_categories on public.product_categories
  for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists admin_all_profiles on public.profiles;
create policy admin_all_profiles on public.profiles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists self_or_admin_read_profile on public.profiles;
create policy self_or_admin_read_profile on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());

drop policy if exists staff_read_clients on public.clients;
create policy staff_read_clients on public.clients
  for select using (public.is_staff());

drop policy if exists manager_write_clients on public.clients;
create policy manager_write_clients on public.clients
  for all using (public.is_manager()) with check (public.is_manager());

drop policy if exists self_read_own_client on public.clients;
create policy self_read_own_client on public.clients
  for select using (auth_user_id = auth.uid());

drop policy if exists staff_read_services on public.loyalty_services;
create policy staff_read_services on public.loyalty_services
  for select using (public.is_staff());

drop policy if exists manager_write_services on public.loyalty_services;
create policy manager_write_services on public.loyalty_services
  for all using (public.is_manager()) with check (public.is_manager());

drop policy if exists staff_read_rewards on public.loyalty_rewards;
create policy staff_read_rewards on public.loyalty_rewards
  for select using (public.is_staff());

drop policy if exists manager_write_rewards on public.loyalty_rewards;
create policy manager_write_rewards on public.loyalty_rewards
  for all using (public.is_manager()) with check (public.is_manager());

drop policy if exists staff_read_bonuses on public.loyalty_bonuses;
create policy staff_read_bonuses on public.loyalty_bonuses
  for select using (public.is_staff());

drop policy if exists manager_write_bonuses on public.loyalty_bonuses;
create policy manager_write_bonuses on public.loyalty_bonuses
  for all using (public.is_manager()) with check (public.is_manager());

drop policy if exists scope_unit_transactions on public.loyalty_transactions;
create policy scope_unit_transactions on public.loyalty_transactions
  for select using (
    public.is_staff()
    and (public.current_role() = 'super_admin' or unit_id = public.current_unit_id())
  );

drop policy if exists self_read_own_transactions on public.loyalty_transactions;
create policy self_read_own_transactions on public.loyalty_transactions
  for select using (client_id = public.current_client_id());

drop policy if exists staff_read_coupons on public.loyalty_coupons;
create policy staff_read_coupons on public.loyalty_coupons
  for select using (public.is_staff());

drop policy if exists self_read_own_coupons on public.loyalty_coupons;
create policy self_read_own_coupons on public.loyalty_coupons
  for select using (client_id = public.current_client_id());

-- as sete regras duplicadas que existiam em produção
create policy "admin read events" on public.events
  for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));
create policy "insert events" on public.events
  for insert with check (true);
create policy "admin write units" on public.units
  for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));
create policy "public read active units" on public.units
  for select using (active = true);
create policy "public read active barbers" on public.barbers
  for select using (active = true);
create policy "public read active products" on public.products
  for select using (active = true);
create policy "public read categories" on public.product_categories
  for select using (true);

create index if not exists clients_phone_idx on public.clients (phone);

commit;
