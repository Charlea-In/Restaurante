# 02 · Arquitectura

## Principio rector

**Un solo producto, cinco experiencias.** No se construyen cinco aplicaciones separadas. Se construye una aplicación con cinco grupos de rutas, un sistema de diseño compartido y un modelo de permisos por rol. Esto reduce el costo a la mitad y evita que las pantallas evolucionen de forma inconsistente.

```mermaid
flowchart TB
    subgraph Clientes
        P[Sitio público<br/>SSR/estático]
        C[Cliente en mesa<br/>PWA]
        M[Mesero<br/>PWA]
        K[Cocina<br/>PWA / pantalla fija]
        A[Admin<br/>SPA]
    end

    subgraph Borde
        CDN[CDN + HTTPS]
        EF[Edge Functions<br/>crear pedido · validar QR · cobrar]
    end

    subgraph Núcleo
        AUTH[Auth + JWT por rol]
        PG[(Postgres<br/>RLS multi-tenant)]
        RT[Realtime<br/>WebSocket]
        ST[Storage<br/>imágenes]
    end

    P --> CDN
    C --> CDN --> EF
    M --> CDN
    K --> CDN
    A --> CDN

    CDN --> AUTH
    EF --> PG
    CDN --> PG
    PG --> RT
    RT -.->|suscripción| M
    RT -.->|suscripción| K
    RT -.->|suscripción| A
    RT -.->|suscripción| C
```

---

## Stack y por qué

### Frontend: React + Vite + TypeScript

- **Una app, varios roles.** El enrutador decide qué se carga según el rol. El código compartido (formato de precios, estados, componentes) vive una sola vez.
- **Vite** produce bundles pequeños y arranque rápido, importante en tablets económicas y celulares de gama baja.
- **TypeScript** evita una clase entera de errores en la máquina de estados y en los cálculos de dinero.

Alternativa válida: Next.js. Aporta SSR al sitio público y rutas de API, a cambio de más complejidad de despliegue. Para este caso el sitio público es pequeño y puede ser estático, así que Vite es suficiente.

### UI: Tailwind + shadcn/ui + tokens propios

Tailwind da velocidad; shadcn/ui da componentes accesibles (diálogos, menús, tablas, formularios) sin imponer una estética. Encima se define un sistema de tokens para los tres temas.

### Backend: Supabase

| Necesidad | Cómo la cubre |
|-----------|---------------|
| Base de datos relacional | Postgres (integridad real, no hojas de cálculo) |
| Autenticación | Auth con JWT, sesiones por dispositivo |
| Permisos por rol | Row Level Security: el rol se aplica en la base, no en el navegador |
| Tiempo real | Realtime por WebSocket sobre cambios de tabla |
| Lógica sensible | Edge Functions (Deno) para crear pedidos y validar tokens |
| Archivos | Storage para fotos del menú |
| Reportes | Vistas SQL y `pg_cron` para agregados |

**Costo:** plan gratuito con consultas ilimitadas, 500 MB de base, 2 millones de mensajes de tiempo real al mes y 200 conexiones simultáneas. Un restaurante usa una fracción mínima. Ver [05](05-cuotas-y-costos.md).

### Despliegue: Cloudflare Pages o Vercel

HTTPS automático, despliegues por rama y URL de vista previa. GitHub Pages también sirve, pero no maneja rutas de SPA sin trucos (`hash router` o `404.html`), y aquí conviene tener URLs limpias para los QR.

---

## Comunicación en tiempo real

El error clásico es que cada pantalla consulte el servidor cada 2 segundos. Con 30 mesas activas eso son cientos de miles de peticiones al día y una base de datos trabajando para nada.

### Estrategia recomendada

1. **WebSocket por suscripción.** Cada pantalla se suscribe solo a lo que necesita:
   - Cocina: pedidos con estado `confirmed` o `in_kitchen` del local.
   - Mesero: pedidos pendientes de confirmación + los de sus mesas.
   - Cliente: su propio pedido.
   - Admin: agregados del día (con un canal menos frecuente).
2. **Sondeo de respaldo** cada 30–60 segundos, solo si el WebSocket se cayó y solo con la pestaña visible.
3. **Delta, no snapshot.** Los eventos llevan solo lo que cambió (`order_id`, `status`, `updated_at`), no el pedido completo.
4. **Reconciliación al reconectar.** Al volver la conexión se pide el estado actual de las mesas abiertas, no el historial.

### Por qué no *polling* puro

| Estrategia | Peticiones/día (6 dispositivos, 12 h) | Latencia percibida |
|-----------|----------------------------------------|--------------------|
| Sondeo cada 2 s | 129,600 | Baja, pero insostenible |
| Sondeo cada 15 s | 17,280 | Media, se siente lento |
| WebSocket + respaldo 45 s | ~1,400 de respaldo + eventos | Inmediata |

El cálculo completo está en [05](05-cuotas-y-costos.md).

---

## Identidad y sesiones

| Actor | Cómo entra | Duración |
|-------|-----------|----------|
| Dueño / gerente | Email + contraseña (Supabase Auth), opcional 2FA | Sesión persistente |
| Mesero | Código de empleado + PIN de 4–6 dígitos | Turno (12 h), revalidar cada mañana |
| Cocina | Código de estación + PIN | Turno |
| Cliente en mesa | QR (sin cuenta) | Sesión de mesa |
| Visitante del sitio | Sin cuenta | — |

Detalle de seguridad en [06](06-seguridad.md).

**Multi-dispositivo:** un mesero puede estar logueado en su celular y en la tablet del local. Cada sesión se registra con un identificador de dispositivo para poder revocarla.

---

## Temas: claro, oscuro y cocina

Se implementan con variables CSS sobre un atributo en `<html>`:

```css
:root, [data-theme="light"] {
  --bg: #faf9f7;
  --surface: #ffffff;
  --text: #1c1917;
  --muted: #78716c;
  --border: #e7e5e4;
  --accent: #c2410c;
  --accent-contrast: #ffffff;
  --success: #15803d;
  --warning: #b45309;
  --danger: #b91c1c;
}

[data-theme="dark"] {
  --bg: #0c0a09;
  --surface: #1c1917;
  --text: #fafaf9;
  --muted: #a8a29e;
  --border: #292524;
  --accent: #fb923c;
  --accent-contrast: #1c1917;
}

[data-theme="kitchen"] {
  --bg: #000000;
  --surface: #111111;
  --text: #ffffff;
  --muted: #d4d4d4;
  --border: #333333;
  --accent: #facc15;
  --accent-contrast: #000000;
}
```

Reglas:

- **Sin parpadeo:** un script mínimo en el `<head>` lee la preferencia guardada antes de pintar.
- **Por dispositivo:** la tablet de cocina queda en tema cocina aunque el dueño use claro en su laptop.
- **Por sistema:** el cliente nuevo usa `prefers-color-scheme` la primera vez.
- **Cocina:** tipografía base 18–20 px, contraste mínimo 7:1, sin transiciones largas.
- **El color nunca es el único indicador de estado**: siempre va acompañado de texto o icono.

---

## Modo offline y conectividad

No se promete "funciona sin internet", porque sincronizar operaciones concurrentes sin servidor es un problema serio. Se promete algo más realista: **no perder trabajo**.

| Escenario | Comportamiento |
|-----------|----------------|
| Se cae el WiFi al enviar | La acción se guarda en una cola local y se reintenta con retroceso exponencial. |
| Se recarga la página | La cola sobrevive en IndexedDB. |
| Cocina sin conexión | Muestra la última lista conocida con un aviso visible de "sin conexión". |
| Vuelve la conexión | Se envían las acciones pendientes en orden, con su clave de idempotencia. |
| Conflicto (otro usuario cambió lo mismo) | Gana la versión del servidor; se avisa al usuario con un mensaje claro. |

Detalles técnicos: `navigator.onLine`, eventos `online`/`offline`, IndexedDB con una cola ordenada, y un indicador persistente en la interfaz. Las acciones críticas (confirmar pedido, cancelar) muestran su estado: pendiente, enviando, confirmado o fallido.

---

## Estructura del frontend

```text
src/
├─ app/
│  ├─ router.tsx           Rutas por rol y carga diferida
│  ├─ providers.tsx        QueryClient, tema, i18n, sesión
│  └─ guards.tsx           Protección de rutas
├─ features/
│  ├─ public/              Sitio público y reservas
│  ├─ customer/            Menú, carrito, estado del pedido
│  ├─ waiter/              Mapa de mesas, comandas, confirmación
│  ├─ kitchen/             Cola de comandas y cronómetros
│  ├─ admin/               Dashboard, menú, personal, mesas
│  └─ orders/              Máquina de estados y hooks compartidos
├─ components/             Button, Card, Sheet, OrderStatus, Timer…
├─ lib/
│  ├─ supabase.ts
│  ├─ money.ts             Formato y redondeo en centavos
│  ├─ i18n.ts
│  └─ offline-queue.ts
└─ styles/
   ├─ tokens.css
   └─ globals.css
```

### Regla de dinero

Todos los montos se guardan y se calculan en **centavos enteros** (`numeric(10,2)` en Postgres, pero en la app se trabaja en enteros). Sumar flotantes produce diferencias de un centavo que arruinan los cortes de caja.

---

## Capa de datos: vistas para el admin

El panel no debe calcular métricas en el navegador. Se crean vistas SQL:

- `v_orders_today`: pedidos del día con estado y tiempos.
- `v_sales_today`: ingresos por hora.
- `v_prep_times`: tiempo promedio de preparación por plato y por estación.
- `v_table_status`: mesa, sesión activa, total, minutos ocupada.

Así el admin recibe una fila lista para mostrar y no descarga miles de pedidos.

---

## Ambientes

| Ambiente | Base | Datos | Uso |
|----------|------|-------|-----|
| Local | Supabase local (Docker) o proyecto de desarrollo | Semilla | Desarrollo |
| Staging | Proyecto separado | Datos de demo | Pruebas con el restaurante |
| Producción | Proyecto Pro | Datos reales | Operación |

Nunca se prueba en producción ni un viernes por la noche. Las migraciones se aplican primero en staging.

---

## Decisiones que se evitan a propósito

- **No microservicios.** Un restaurante no necesita doce servicios; necesita uno que no se caiga.
- **No WebSocket propio.** Realtime de Supabase ya resuelve reconexión, permisos y escala.
- **No estado global complejo.** TanStack Query para datos del servidor y estado local por pantalla. Redux sería exceso.
- **No app nativa en la v1.** PWA instalable cubre el 95% del caso y se actualiza sin tiendas.
- **No impresión térmica en la v1.** Es hardware, drivers y soporte; merece su propia fase.
