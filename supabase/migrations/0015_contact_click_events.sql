-- ---------------------------------------------------------------------
-- 0015 — Cliques em telefone e WhatsApp como eventos próprios
-- ---------------------------------------------------------------------
-- O site passa a registar quem toca no número de telefone ou no link de
-- WhatsApp de uma unidade. São contactos diretos — muitas vezes uma
-- marcação feita por outra via — e sem tipo próprio não apareciam em lado
-- nenhum. Mantém todos os tipos anteriores, incluindo 'loyalty_click' (0007).
--
-- Seguro de reaplicar: remove e recria a mesma constraint.

alter table public.events
  drop constraint if exists events_type_check;
alter table public.events
  add constraint events_type_check
  check (type in (
    'page_view', 'booking_click', 'product_view',
    'barber_view', 'whatsapp_checkout', 'add_to_cart',
    'loyalty_click', 'phone_click', 'whatsapp_click'
  ));
