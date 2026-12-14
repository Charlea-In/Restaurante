-- ============================================================
-- Restaurante · esquema inicial (Postgres / Supabase)
-- Montos en centavos enteros. Fechas en timestamptz (UTC).
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Tipos ----------
create type staff_role        as enum ('owner', 'manager', 'waiter', 'kitchen', 'cashier');
create type station           as enum ('kitchen', 'bar', 'dessert');
create type session_status    as enum ('open', 'awaiting_payment', 'closed', 'abandoned');
create type order_status      as enum ('draft', 'submitted', 'confirmed', 'in_kitchen',
                                       'partially_ready', 'ready', 'served', 'paid',
                                       'closed', 'cancelled', 'rejected');
create type order_source      as enum ('customer', 'waiter');
create type item_status       as enum ('pending', 'preparing', 'ready', 'served', 'void');
create type reservation_status as enum ('requested', 'confirmed', 'seated', 'no_show', 'cancelled');
create type invoice_status    as enum ('draft', 'issued', 'voided');

-- ---------- Utilidades ----------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Tenants ----------
create table tenants (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  currency     char(3) not null default 'USD',
  timezone     text not null default 'America/El_Salvador',
  plan         text not null default 'basic',
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table locations (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  name       text not null,
  address    text,
  phone      text,
  hours      jsonb not null default '{}'::jsonb,
  settings   jsonb not null default '{}'::jsonb,  -- tax_rate, tip_default, theme…
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on locations (tenant_id);

create table staff (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id) on delete cascade,
  location_id    uuid not null references locations(id) on delete cascade,
  auth_user_id   uuid unique,                    -- solo owner / manager
  name           text not null,
  role           staff_role not null default 'waiter',
  code           text not null,                  -- M-014, C-01
  pin_hash       text,                           -- null para owner
  pin_attempts   int not null default 0,
  pin_locked_until timestamptz,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (location_id, code)
);
create index on staff (tenant_id);

-- ---------- Mesas y sesiones ----------
create table dining_tables (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  number      int not null,
  label       text,
  seats       int not null default 4,
  qr_nonce    text not null default encode(gen_random_bytes(16), 'hex'),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (location_id, number)
);

create table table_sessions (
  id                  uuid primary key default gen_random_uuid(),
  table_id            uuid not null references dining_tables(id) on delete cascade,
  opened_by_staff_id  uuid references staff(id),
  assigned_waiter_id  uuid references staff(id),
  guests              int not null default 1,
  status              session_status not null default 'open',
  client_token_hash   text,
  opened_at           timestamptz not null default now(),
  closed_at           timestamptz,
  updated_at          timestamptz not null default now()
);

-- Una sola sesión abierta por mesa
create unique index one_open_session_per_table
  on table_sessions (table_id)
  where status in ('open', 'awaiting_payment');

create index on table_sessions (table_id, status);

-- ---------- Menú ----------
create table menu_categories (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  name        text not null,
  sort_order  int not null default 0,
  active      boolean not null default true
);

create table menu_items (
  id            uuid primary key default gen_random_uuid(),
  location_id   uuid not null references locations(id) on delete cascade,
  category_id   uuid not null references menu_categories(id) on delete cascade,
  name          text not null,
  description   text,
  price_cents   int not null check (price_cents >= 0),
  image_url     text,
  station       station not null default 'kitchen',
  prep_minutes  int not null default 15,
  allergens     text[] not null default '{}',
  available     boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on menu_items (category_id, sort_order);

create table modifier_groups (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  name        text not null,
  min_select  int not null default 0 check (min_select >= 0),
  max_select  int not null default 1 check (max_select >= 1),
  required    boolean not null default false
);

create table modifiers (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references modifier_groups(id) on delete cascade,
  name              text not null,
  price_delta_cents int not null default 0,
  available         boolean not null default true,
  sort_order        int not null default 0
);

create table item_modifier_groups (
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  group_id     uuid not null references modifier_groups(id) on delete cascade,
  sort_order   int not null default 0,
  primary key (menu_item_id, group_id)
);

-- ---------- Pedidos ----------
create table orders (
  id                   uuid primary key default gen_random_uuid(),
  location_id          uuid not null references locations(id) on delete cascade,
  table_session_id     uuid references table_sessions(id) on delete set null,
  number               int not null,
  business_date        date not null default (now() at time zone 'America/El_Salvador')::date,
  status               order_status not null default 'draft',
  source               order_source not null default 'customer',
  created_by_staff_id  uuid references staff(id),
  confirmed_by_staff_id uuid references staff(id),
  subtotal_cents       int not null default 0 check (subtotal_cents >= 0),
  tax_cents            int not null default 0 check (tax_cents >= 0),
  tip_cents            int not null default 0 check (tip_cents >= 0),
  total_cents          int not null default 0 check (total_cents >= 0),
  note                 text,
  idempotency_key      text unique,
  cancel_reason        text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  confirmed_at         timestamptz,
  ready_at             timestamptz,
  served_at            timestamptz,
  closed_at            timestamptz,
  unique (location_id, business_date, number)
);

create index on orders (location_id, status, created_at desc);
create index on orders (table_session_id);
create index on orders (business_date);

create table order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id) on delete cascade,
  menu_item_id     uuid references menu_items(id) on delete set null,
  name_snapshot    text not null,
  unit_price_cents int not null check (unit_price_cents >= 0),
  quantity         int not null check (quantity > 0),
  status           item_status not null default 'pending',
  station          station not null default 'kitchen',
  note             text,
  started_at       timestamptz,
  ready_at         timestamptz,
  created_at       timestamptz not null default now()
);

create index on order_items (order_id);
create index on order_items (station, status);

create table order_item_modifiers (
  id               uuid primary key default gen_random_uuid(),
  order_item_id    uuid not null references order_items(id) on delete cascade,
  modifier_id      uuid references modifiers(id) on delete set null,
  name_snapshot    text not null,
  price_delta_cents int not null default 0
);

-- ---------- Auditoría ----------
create table order_events (
  id             bigserial primary key,
  order_id       uuid not null references orders(id) on delete cascade,
  order_item_id  uuid references order_items(id) on delete cascade,
  type           text not null,
  actor_staff_id uuid references staff(id),
  actor_role     text,
  payload        jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);
create index on order_events (order_id, created_at);
create index on order_events (created_at);

-- ---------- Reservas ----------
create table reservations (
  id               uuid primary key default gen_random_uuid(),
  location_id      uuid not null references locations(id) on delete cascade,
  name             text not null,
  phone            text,
  party_size       int not null check (party_size > 0),
  starts_at        timestamptz not null,
  duration_minutes int not null default 90,
  status           reservation_status not null default 'requested',
  note             text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on reservations (location_id, starts_at);

-- ---------- Facturación (futuro) ----------
create table invoices (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete restrict,
  kind        text not null default 'receipt',
  number      text,
  total_cents int not null default 0,
  dte_payload jsonb,
  status      invoice_status not null default 'draft',
  issued_at   timestamptz,
  created_at  timestamptz not null default now()
);

-- ---------- Numeración de pedidos ----------
-- Consecutivo por local y día, seguro ante concurrencia.
create or replace function next_order_number(p_location uuid)
returns int language plpgsql as $$
declare
  v_date date := (now() at time zone 'America/El_Salvador')::date;
  v_next int;
begin
  perform pg_advisory_xact_lock(hashtext(p_location::text || v_date::text));
  select coalesce(max(number), 0) + 1 into v_next
    from orders
   where location_id = p_location and business_date = v_date;
  return v_next;
end;
$$;

-- ---------- Totales ----------
create or replace function recalc_order_totals(p_order uuid)
returns void language plpgsql as $$
declare
  v_subtotal int;
  v_tax_rate numeric := 0.13;
  v_tip int;
  v_tax int;
begin
  select coalesce(sum((oi.unit_price_cents + coalesce(mods.extra, 0)) * oi.quantity), 0)
    into v_subtotal
    from order_items oi
    left join lateral (
      select sum(m.price_delta_cents) as extra
        from order_item_modifiers m
       where m.order_item_id = oi.id
    ) mods on true
   where oi.order_id = p_order and oi.status <> 'void';

  select tip_cents into v_tip from orders where id = p_order;
  v_tax := round(v_subtotal * v_tax_rate)::int;

  update orders
     set subtotal_cents = v_subtotal,
         tax_cents      = v_tax,
         total_cents    = v_subtotal + v_tax + coalesce(v_tip, 0),
         updated_at     = now()
   where id = p_order;
end;
$$;

-- ---------- Triggers updated_at ----------
create trigger trg_tenants_upd        before update on tenants        for each row execute function set_updated_at();
create trigger trg_locations_upd      before update on locations      for each row execute function set_updated_at();
create trigger trg_staff_upd          before update on staff          for each row execute function set_updated_at();
create trigger trg_sessions_upd       before update on table_sessions for each row execute function set_updated_at();
create trigger trg_items_upd          before update on menu_items     for each row execute function set_updated_at();
create trigger trg_orders_upd         before update on orders         for each row execute function set_updated_at();
create trigger trg_reservations_upd   before update on reservations   for each row execute function set_updated_at();
