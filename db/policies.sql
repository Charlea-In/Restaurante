-- ============================================================
-- Restaurante · Row Level Security
-- Todas las tablas quedan cerradas por defecto.
-- El cliente anónimo NO escribe pedidos directo: usa Edge Function.
-- ============================================================

alter table tenants               enable row level security;
alter table locations             enable row level security;
alter table staff                 enable row level security;
alter table dining_tables         enable row level security;
alter table table_sessions        enable row level security;
alter table menu_categories       enable row level security;
alter table menu_items            enable row level security;
alter table modifier_groups       enable row level security;
alter table modifiers             enable row level security;
alter table item_modifier_groups  enable row level security;
alter table orders                enable row level security;
alter table order_items           enable row level security;
alter table order_item_modifiers  enable row level security;
alter table order_events          enable row level security;
alter table reservations          enable row level security;
alter table invoices              enable row level security;

-- ---------- Helpers ----------
-- SECURITY DEFINER para leer `staff` sin recursión de políticas.
create or replace function current_staff()
returns staff
language sql stable security definer
set search_path = public
as $$
  select * from staff where auth_user_id = auth.uid() and active limit 1;
$$;

create or replace function current_tenant()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select tenant_id from staff where auth_user_id = auth.uid() and active limit 1;
$$;

create or replace function current_location()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select location_id from staff where auth_user_id = auth.uid() and active limit 1;
$$;

create or replace function current_role_name()
returns staff_role
language sql stable security definer
set search_path = public
as $$
  select role from staff where auth_user_id = auth.uid() and active limit 1;
$$;

-- ---------- Catálogo público (sin RLS) ----------
create view public_locations
with (security_invoker = false) as
select l.id, l.tenant_id, t.name as business_name, t.slug,
       l.name as location_name, l.address, l.phone, l.hours, l.settings
  from locations l
  join tenants t on t.id = l.tenant_id
 where l.active and t.active;

create view public_menu
with (security_invoker = false) as
select c.id as category_id, c.name as category_name, c.sort_order as category_order,
       i.id as item_id, i.name, i.description, i.price_cents, i.image_url,
       i.allergens, i.station, i.prep_minutes, i.sort_order AS item_order
  from menu_categories c
  join menu_items i on i.category_id = c.id
 where c.active and i.available;

grant select on public_locations to anon, authenticated;
grant select on public_menu to anon, authenticated;

-- ---------- Tenants / locations ----------
create policy tenants_read on tenants
  for select using (id = current_tenant());

create policy tenants_owner_update on tenants
  for update using (id = current_tenant() and current_role_name() = 'owner');

create policy locations_read on locations
  for select using (tenant_id = current_tenant());

create policy locations_manage on locations
  for all using (tenant_id = current_tenant() and current_role_name() in ('owner', 'manager'));

-- ---------- Staff ----------
create policy staff_read on staff
  for select using (tenant_id = current_tenant());

create policy staff_owner_write on staff
  for all using (tenant_id = current_tenant() and current_role_name() = 'owner');

-- ---------- Sala ----------
create policy tables_read on dining_tables
  for select using (
    location_id = (select location_id from current_staff())
  );

create policy tables_manage on dining_tables
  for all using (
    location_id = (select location_id from current_staff())
    and current_role_name() in ('owner', 'manager')
  );

create policy sessions_read on table_sessions
  for select using (
    table_id in (select id from dining_tables where location_id = current_location())
  );

create policy sessions_write on table_sessions
  for all using (
    table_id in (select id from dining_tables where location_id = current_location())
  );

-- ---------- Menú ----------
create policy menu_categories_read on menu_categories
  for select using (location_id = current_location());

create policy menu_items_read on menu_items
  for select using (location_id = current_location());

create policy menu_manage on menu_items
  for all using (
    location_id = current_location()
    and current_role_name() in ('owner', 'manager')
  );

create policy menu_categories_manage on menu_categories
  for all using (
    location_id = current_location()
    and current_role_name() in ('owner', 'manager')
  );

create policy modifier_groups_read on modifier_groups
  for select using (location_id = current_location());

create policy modifier_groups_manage on modifier_groups
  for all using (
    location_id = current_location()
    and current_role_name() in ('owner', 'manager')
  );

create policy modifiers_read on modifiers
  for select using (
    group_id in (select id from modifier_groups where location_id = current_location())
  );

create policy modifiers_manage on modifiers
  for all using (
    group_id in (select id from modifier_groups where location_id = current_location())
    and current_role_name() in ('owner', 'manager')
  );

create policy item_groups_read on item_modifier_groups
  for select using (
    menu_item_id in (select id from menu_items where location_id = current_location())
  );

create policy item_groups_manage on item_modifier_groups
  for all using (
    menu_item_id in (select id from menu_items where location_id = current_location())
    and current_role_name() in ('owner', 'manager')
  );

-- ---------- Pedidos ----------
-- Meseros y admin: todos los del local.
-- Cocina: solo desde `confirmed` en adelante.
create policy orders_read on orders
  for select using (
    location_id = current_location()
    and (
      current_role_name() in ('owner', 'manager', 'waiter', 'cashier')
      or (
        current_role_name() = 'kitchen'
        and status in ('confirmed', 'in_kitchen', 'partially_ready', 'ready')
      )
    )
  );

-- Actualización: meseros sobre pedidos propios o pendientes; admin sobre todos.
create policy orders_update on orders
  for update using (
    location_id = current_location()
    and (
      current_role_name() in ('owner', 'manager')
      or (
        current_role_name() = 'waiter'
        and (
          status = 'submitted'
          or created_by_staff_id = (select id from current_staff())
          or confirmed_by_staff_id = (select id from current_staff())
        )
      )
      or (
        current_role_name() = 'kitchen'
        and status in ('confirmed', 'in_kitchen', 'partially_ready')
      )
    )
  );

-- El cliente no inserta directo: usa la Edge Function create-order.
create policy orders_staff_insert on orders
  for insert with check (
    location_id = current_location()
    and current_role_name() in ('owner', 'manager', 'waiter')
  );

create policy order_items_read on order_items
  for select using (
    order_id in (select id from orders where location_id = current_location())
  );

create policy order_items_update on order_items
  for update using (
    order_id in (select id from orders where location_id = current_location())
    and current_role_name() in ('owner', 'manager', 'waiter', 'kitchen')
  );

create policy order_items_insert on order_items
  for insert with check (
    order_id in (
      select id from orders
       where location_id = current_location()
         and current_role_name() in ('owner', 'manager', 'waiter')
    )
  );

create policy order_item_modifiers_read on order_item_modifiers
  for select using (
    order_item_id in (
      select oi.id from order_items oi
      join orders o on o.id = oi.order_id
      where o.location_id = current_location()
    )
  );

create policy order_item_modifiers_write on order_item_modifiers
  for all using (
    order_item_id in (
      select oi.id from order_items oi
      join orders o on o.id = oi.order_id
      where o.location_id = current_location()
        and current_role_name() in ('owner', 'manager', 'waiter')
    )
  );

-- ---------- Auditoría ----------
create policy events_read on order_events
  for select using (
    order_id in (select id from orders where location_id = current_location())
  );

create policy events_insert on order_events
  for insert with check (
    order_id in (select id from orders where location_id = current_location())
  );

-- Inmutable: nadie actualiza ni borra eventos desde el cliente.
revoke update, delete on order_events from authenticated, anon;

-- ---------- Reservas ----------
create policy reservations_read on reservations
  for select using (location_id = current_location());

create policy reservations_manage on reservations
  for all using (
    location_id = current_location()
    and current_role_name() in ('owner', 'manager', 'waiter')
  );

-- La creación pública de reservas pasa por Edge Function (rate limit + validación).

-- ---------- Facturas ----------
create policy invoices_read on invoices
  for select using (
    order_id in (select id from orders where location_id = current_location())
    and current_role_name() in ('owner', 'manager', 'cashier')
  );

create policy invoices_manage on invoices
  for all using (
    order_id in (select id from orders where location_id = current_location())
    and current_role_name() in ('owner', 'manager', 'cashier')
  );
