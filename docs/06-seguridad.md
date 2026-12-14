# 06 · Seguridad

## Modelo de confianza

| Actor | Confianza | Qué puede hacer |
|-------|-----------|-----------------|
| Cliente con QR de mesa | Baja, pero limitada a una mesa y una sesión | Crear pedidos para esa mesa |
| Mesero autenticado | Media | Operar pedidos del local |
| Cocina autenticada | Media | Cambiar estado de platos |
| Dueño / gerente | Alta | Configuración, personal, cancelaciones, reportes |
| Servidor (Edge Functions) | Total | Recalcular precios, validar tokens, escribir |

**Regla central:** el navegador propone, el servidor decide. Ningún precio, total, rol ni estado final se acepta desde el cliente sin validación.

---

## Códigos de mesero

El requisito es "cada mesero ingresa un código único". Un PIN de 4 dígitos por sí solo es débil: 10,000 combinaciones y, viendo a alguien teclear, se adivina.

### Diseño recomendado

- **Código de empleado** visible (`M-014`) + **PIN** secreto de 4–6 dígitos.
- El PIN se guarda **hasheado** con argon2 o bcrypt. Nunca en texto plano, nunca en el frontend.
- El hash se verifica en una Edge Function, no en el navegador.
- Se emite un **JWT de turno** con `staff_id`, `role`, `location_id` y expiración de 12 horas.
- El token se guarda en memoria o `sessionStorage`, no en `localStorage` permanente.
- **Límite de intentos:** 5 por minuto por dispositivo y 10 por hora por cuenta. Al superarlo, bloqueo temporal y aviso al gerente.
- **Revocación inmediata:** desactivar un empleado invalida sus sesiones activas.
- **Registro de dispositivo:** cada sesión guarda un identificador para poder cerrarla desde el panel del dueño.

### Qué NO hacer

- Guardar el PIN en `config.js` o en el código.
- Comparar el PIN en el navegador.
- Usar el mismo PIN para todos.
- Permitir acceso a `/admin` solo ocultando el botón.

---

## QR de mesa

El QR es la prueba de presencia física. Debe ser un token, no un número de mesa.

### Estructura

```text
https://app.mirestaurante.com/mesa/<token>
```

El token contiene, firmado con HMAC:

```json
{
  "table_id": "uuid",
  "location_id": "uuid",
  "session_id": "uuid",
  "nonce": "aleatorio",
  "exp": 1735689600
}
```

### Reglas

1. **Firmado en el servidor.** El cliente no puede fabricar uno.
2. **Vigencia corta.** Expira al cerrar la sesión o máximo 24 horas.
3. **Rotación.** Al cerrar la mesa se genera un token nuevo; el anterior deja de funcionar.
4. **Alcance mínimo.** Solo permite crear pedidos para esa sesión y leer ese pedido.
5. **Sin datos personales** dentro del token.
6. **Un token no sirve para dos sesiones.** Se valida contra `table_sessions.client_token_hash`.

### Sobre el GPS

No se usa como barrera principal:

- Bajo techo el error es de 10–50 m y a veces no hay señal.
- Se falsifica con apps gratuitas.
- Requiere permisos que el usuario puede negar.

Si se quiere una capa extra, se puede validar el nombre de la red WiFi del local, pero **nunca como única condición**. El QR + confirmación del mesero ya resuelve el caso.

---

## Row Level Security (RLS)

Todas las tablas tienen RLS activado. El frontend usa la clave `anon`, y las políticas deciden qué filas ve cada quien.

### Funciones auxiliares

```sql
-- Empleado actual a partir del JWT
create or replace function current_staff()
returns staff
language sql stable
as $$
  select * from staff where auth_user_id = auth.uid() and active = true limit 1;
$$;

create or replace function current_tenant()
returns uuid
language sql stable
as $$
  select tenant_id from current_staff();
$$;
```

### Ejemplos de políticas

```sql
-- Menú: lectura pública del local activo
create policy menu_public_read on menu_items
  for select using (available = true);

-- Pedidos: un empleado ve los de su local
create policy orders_staff_read on orders
  for select using (
    location_id = (select location_id from current_staff())
  );

-- Cocina solo ve pedidos confirmados en adelante
create policy orders_kitchen_read on orders
  for select using (
    (select role from current_staff()) = 'kitchen'
    and status in ('confirmed','in_kitchen','partially_ready','ready')
  );

-- Solo el dueño modifica personal
create policy staff_owner_write on staff
  for all using (
    (select role from current_staff()) in ('owner')
  );
```

**El cliente no tiene políticas de escritura directa.** Crear un pedido pasa por una Edge Function con `service_role`, que:

1. Valida el token de mesa.
2. Verifica que la sesión esté abierta.
3. Comprueba disponibilidad de cada plato.
4. Recalcula precios con los datos de la base.
5. Inserta el pedido y sus platos en una transacción.
6. Devuelve el pedido creado.

Así, aunque alguien manipule el frontend, no puede alterar precios ni pedir en mesas ajenas.

---

## Idempotencia

Un pedido duplicado es un problema real: el cliente toca dos veces, el WiFi reintenta, la PWA reenvía.

Solución: el cliente genera una clave única (`crypto.randomUUID()`) al abrir el carrito y la envía con el pedido.

```sql
alter table orders add column idempotency_key text unique;
```

Si la clave ya existe, el servidor devuelve el pedido existente con `200`, no crea otro. La misma técnica se usa para confirmar y cobrar.

---

## Integridad del dinero

- Precios y totales se guardan en **centavos enteros**.
- El servidor recalcula `subtotal`, `tax`, `tip` y `total`; los valores del cliente se ignoran.
- Se guarda una copia del precio y del nombre del plato en `order_items`.
- Los cálculos de impuesto y propina viven en **una sola función compartida** entre frontend y backend, con pruebas.
- Nunca se usa `float` para dinero.

---

## Auditoría

`order_events` es inmutable: solo inserción, sin `update` ni `delete`.

Se registra:

| Evento | Datos |
|--------|-------|
| Pedido creado | Origen (cliente/mesero), mesa, IP aproximada |
| Confirmado | Quién, cuándo |
| Editado | Campos cambiados, valores antes/después |
| Plato listo | Estación, quién |
| Cancelado | Motivo obligatorio, quién autorizó |
| Cobrado | Monto, método (futuro) |

El dueño puede consultar la auditoría desde el panel. No se puede borrar desde la interfaz.

---

## Protección de datos

- **Datos de clientes:** solo nombre opcional y, en reservas, teléfono. No se piden correos ni tarjetas en la v1.
- **Retención:** los pedidos se archivan a los 12 meses; los datos de reservas se pueden anonimizar.
- **Acceso:** cada local solo ve sus datos. RLS lo garantiza a nivel de base.
- **Respaldos:** Supabase Pro incluye respaldos diarios. En el plan gratuito, exportar periódicamente.
- **Secretos:** `service_role` solo en Edge Functions. Las claves del frontend son públicas por diseño (`anon`), pero RLS las limita.
- **HTTPS obligatorio.** Sin excepciones.
- **Cabeceras:** CSP, `X-Frame-Options`, `Referrer-Policy`. La app no debe poder embeberse en un iframe ajeno.
- **Dependencias:** revisar vulnerabilidades antes de cada despliegue (`npm audit`).

---

## Facturación electrónica (futuro)

En El Salvador, una factura no es un PDF: es un **Documento Tributario Electrónico (DTE)** validado por el Ministerio de Hacienda, generalmente a través de un proveedor certificado.

Implicaciones:

- No se puede "inventar" el formato.
- Requiere certificado de firma, numeración autorizada y transmisión.
- El módulo de facturación debe aislarse del núcleo del restaurante: el pedido genera una `invoice`, y un adaptador se encarga del DTE.
- No prometer facturación electrónica hasta tener un proveedor definido.

Recomendación: diseñar `invoices` desde ahora, implementar después.

---

## Lista de verificación antes de producción

- [ ] RLS activo en todas las tablas y probado con cada rol.
- [ ] Ninguna tabla accesible con `anon` sin política explícita.
- [ ] PINs hasheados y con límite de intentos.
- [ ] Tokens de mesa firmados, con expiración y rotación al cerrar.
- [ ] Idempotencia en crear, confirmar y cobrar.
- [ ] Precios recalculados en el servidor.
- [ ] Auditoría de cancelaciones y ediciones.
- [ ] Respaldos configurados y **probados** (restaurar, no solo crear).
- [ ] HTTPS y cabeceras de seguridad.
- [ ] Registro de errores del frontend (Sentry o equivalente).
- [ ] Procedimiento escrito para desactivar a un empleado.
