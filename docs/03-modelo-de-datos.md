# 03 · Modelo de datos

## Diagrama

```mermaid
erDiagram
    TENANTS ||--o{ LOCATIONS : tiene
    LOCATIONS ||--o{ STAFF : emplea
    LOCATIONS ||--o{ DINING_TABLES : contiene
    LOCATIONS ||--o{ MENU_CATEGORIES : organiza
    MENU_CATEGORIES ||--o{ MENU_ITEMS : agrupa
    MENU_ITEMS ||--o{ ITEM_MODIFIER_GROUPS : admite
    MODIFIER_GROUPS ||--o{ ITEM_MODIFIER_GROUPS : aplica
    MODIFIER_GROUPS ||--o{ MODIFIERS : contiene
    MENU_ITEMS ||--o{ ORDER_ITEMS : aparece_en
    TABLES ||--o{ TABLE_SESSIONS : abre
    TABLE_SESSIONS ||--o{ ORDERS : agrupa
    STAFF ||--o{ ORDERS : atiende
    ORDERS ||--o{ ORDER_ITEMS : contiene
    ORDER_ITEMS ||--o{ ORDER_ITEM_MODIFIERS : personaliza
    ORDERS ||--o{ ORDER_EVENTS : registra
    ORDERS ||--o| INVOICES : factura
    LOCATIONS ||--o{ RESERVATIONS : recibe
```

---

## Tablas

### `tenants`
Una fila por restaurante (o por grupo de sucursales). Es la raíz de todo el aislamiento.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `name` | text | Nombre comercial |
| `slug` | text unique | Para la URL pública: `mi-restaurante` |
| `currency` | char(3) | `USD` |
| `timezone` | text | `America/El_Salvador` |
| `plan` | text | `basic` / `pro` |
| `created_at` | timestamptz | |

### `locations`
Cada sucursal. La v1 usa una; el modelo admite varias desde el inicio.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `tenant_id` | uuid | FK |
| `name` | text | |
| `address` | text | |
| `phone` | text | |
| `hours` | jsonb | Horario por día |
| `settings` | jsonb | IVA, propina, tema por defecto, textos del sitio |

### `staff`
Empleados. El dueño es un empleado con rol `owner` vinculado a `auth.users`.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `tenant_id`, `location_id` | uuid | FK |
| `auth_user_id` | uuid null | Solo para owner/manager |
| `name` | text | |
| `role` | `staff_role` | `owner`, `manager`, `waiter`, `kitchen`, `cashier` |
| `code` | text | Código de empleado, único por local (`M-014`) |
| `pin_hash` | text | Hash argon2/bcrypt, nunca el PIN |
| `active` | boolean | |
| `pin_attempts`, `pin_locked_until` | int, timestamptz | Protección de fuerza bruta |

### `dining_tables`
Mesas físicas del local.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `location_id` | uuid | FK |
| `number` | int | Visible al cliente |
| `label` | text | "Terraza 3", "Barra 2" |
| `seats` | int | Capacidad |
| `qr_nonce` | text | Semilla del token del QR |
| `active` | boolean | |

Regla: `unique (location_id, number)`.

### `table_sessions`
Una visita a la mesa. Es la pieza que permite cuentas separadas y mesas que se liberan.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `table_id` | uuid | FK |
| `opened_by_staff_id` | uuid null | Si la abrió un mesero |
| `assigned_waiter_id` | uuid null | Mesero a cargo |
| `guests` | int | Comensales |
| `status` | `session_status` | `open`, `awaiting_payment`, `closed`, `abandoned` |
| `opened_at`, `closed_at` | timestamptz | |
| `client_token_hash` | text | Token del QR activo para esta sesión |

Índice parcial: solo puede haber **una sesión abierta por mesa**.

```sql
create unique index one_open_session_per_table
  on table_sessions (table_id)
  where status in ('open', 'awaiting_payment');
```

### `menu_categories`

| Campo | Tipo | Notas |
|-------|------|-------|
| `id`, `location_id` | uuid | |
| `name` | text | Entradas, Platos fuertes, Postres, Bebidas |
| `sort_order` | int | |
| `active` | boolean | |

### `menu_items`

| Campo | Tipo | Notas |
|-------|------|-------|
| `id`, `category_id`, `location_id` | uuid | |
| `name`, `description` | text | |
| `price_cents` | int | Entero, moneda menor |
| `image_url` | text null | Vacío en la v1 |
| `station` | `station` | `kitchen`, `bar`, `dessert` |
| `prep_minutes` | int | Estimado para alertas |
| `allergens` | text[] | |
| `available` | boolean | El botón "86" cambia esto |
| `sort_order` | int | |

### `modifier_groups` y `modifiers`
"Término de la carne" (obligatorio, elegir 1), "Extras" (opcional, varios).

| `modifier_groups` | |
|-------------------|--|
| `id`, `location_id` | |
| `name` | |
| `min_select`, `max_select` | 1,1 / 0,5 |
| `required` | boolean |

| `modifiers` | |
|-------------|--|
| `id`, `group_id` | |
| `name` | "Sin cebolla", "Extra queso" |
| `price_delta_cents` | 0 o 75 |
| `available` | |

`item_modifier_groups` une platos con grupos (muchos a muchos).

### `orders`
La comanda.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | uuid | PK |
| `location_id`, `table_session_id` | uuid | |
| `number` | int | Consecutivo por local y día |
| `status` | `order_status` | Ver [04](04-estados-y-flujos.md) |
| `source` | `order_source` | `customer` o `waiter` |
| `created_by_staff_id` | uuid null | Null si lo creó el cliente |
| `confirmed_by_staff_id` | uuid null | Quien lo mandó a cocina |
| `subtotal_cents`, `tax_cents`, `tip_cents`, `total_cents` | int | Calculados en servidor |
| `note` | text | Nota general |
| `idempotency_key` | text unique | Evita duplicados |
| `created_at`, `confirmed_at`, `ready_at`, `served_at`, `closed_at` | timestamptz | |
| `cancel_reason` | text null | |

### `order_items`

| Campo | Tipo | Notas |
|-------|------|-------|
| `id`, `order_id` | uuid | |
| `menu_item_id` | uuid | |
| `name_snapshot`, `unit_price_cents` | | Se copian al crear; si el menú cambia, el pedido histórico no se altera |
| `quantity` | int | |
| `status` | `item_status` | `pending`, `preparing`, `ready`, `served`, `void` |
| `note` | text | "Sin sal" |
| `station` | `station` | Copiado del plato |
| `started_at`, `ready_at` | timestamptz | |

### `order_item_modifiers`
Copia del modificador aplicado, con su precio en ese momento.

### `order_events`
Bitácora inmutable. Es la fuente de verdad para auditoría y para calcular tiempos.

| Campo | Tipo |
|-------|------|
| `id` | bigserial |
| `order_id`, `order_item_id` | uuid null |
| `type` | text (`created`, `confirmed`, `edited`, `item_ready`, `cancelled`, …) |
| `actor_staff_id` | uuid null |
| `actor_role` | text |
| `payload` | jsonb |
| `created_at` | timestamptz |

### `reservations`

| Campo | Tipo |
|-------|------|
| `id`, `location_id` | uuid |
| `name`, `phone` | text |
| `party_size` | int |
| `starts_at` | timestamptz |
| `duration_minutes` | int |
| `status` | `reservation_status` |
| `note` | text |

### `invoices` (fase futura)

| Campo | Tipo | Notas |
|-------|------|-------|
| `id`, `order_id` | uuid | |
| `kind` | text | `receipt` / `dte` |
| `number` | text | |
| `total_cents` | int | |
| `dte_payload` | jsonb | Respuesta del proveedor certificado |
| `status` | text | `draft`, `issued`, `voided` |

---

## Decisiones de modelado

### 1. `tenant_id` en todas las tablas
Aunque la v1 tenga un solo restaurante. El aislamiento se aplica con RLS, no con `where` en el código.

### 2. Precios en centavos enteros
`price_cents int` en lugar de `numeric` o `float`. Evita errores de redondeo y hace triviales las comparaciones.

### 3. Copia de nombre y precio en `order_items`
Si mañana el dueño sube el precio de la hamburguesa, los pedidos de ayer deben seguir mostrando el precio de ayer. Se guarda `name_snapshot` y `unit_price_cents`.

### 4. Estados separados por pedido y por plato
Un pedido de cuatro platos puede estar "parcialmente listo". Sin estado por plato, la cocina no puede avisar que las entradas ya salieron.

### 5. Eventos en lugar de sobrescribir
`order_events` nunca se actualiza ni se borra. Es lo que permite responder "¿quién canceló la mesa 4?" y calcular tiempos reales.

### 6. Sesión de mesa, no solo mesa
Permite reabrir la misma mesa con otro cliente sin mezclar cuentas.

### 7. Snapshot de la sesión en el pedido
`orders.table_session_id` conecta el pedido a la visita. Si mañana se mueve la mesa, el pedido conserva su origen.

### 8. Soft delete donde importa
`active` en menú, personal y mesas. No se borran filas con historial; se desactivan.

### 9. `jsonb` solo para configuración
`settings`, `hours`, `payload`. Los datos que se consultan o filtran van en columnas tipadas.

### 10. Índices desde el inicio
Los que importan en operación:

```sql
create index on orders (location_id, status, created_at desc);
create index on orders (table_session_id);
create index on order_items (order_id);
create index on order_items (station, status);
create index on order_events (order_id, created_at);
create index on reservations (location_id, starts_at);
```

---

## Crecimiento y archivo

| Dato | Volumen estimado | Estrategia |
|------|------------------|------------|
| Pedidos | 300/día → ~110k/año | Archivar cerrados > 12 meses en tabla `orders_archive` |
| Eventos | ~5 por pedido → 550k/año | Particionar por mes o archivar junto con el pedido |
| Reservas | 20/día | Sin problema |
| Imágenes | 100 platos × 200 KB | Supabase Storage con transformación |

Con 500 MB del plan gratuito y pedidos de ~2 KB, hay espacio para más de un año de operación de un restaurante antes de necesitar archivo o plan Pro.

---

## Semilla de datos

Para desarrollo y para el modo demo:

- 1 local, 12 mesas, 4 meseros, 1 cocina, 2 estaciones.
- 5 categorías y 24 platos con precios realistas en USD.
- 6 grupos de modificadores (término, extras, acompañamientos, tamaño de bebida).
- 3 sesiones abiertas y 8 pedidos en distintos estados.
- 1 semana de historial para que las gráficas del admin no salgan vacías.

El modo demo debe usar un esquema separado o un `tenant_id` de demostración para no mezclarse con datos reales.
