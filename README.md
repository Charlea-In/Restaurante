# Restaurante

Sistema de operación para restaurantes. Conecta en un solo flujo a **el dueño, el sitio público, la cocina, los meseros y el cliente sentado en la mesa**.

> **Estado:** fase de diseño. Este repositorio contiene la especificación funcional, el modelo de datos, la arquitectura, el plan de construcción y un **prototipo navegable** de los cinco sistemas.

---

## Prototipo navegable

La carpeta [`prototipo/`](prototipo/) contiene una demo funcional, sin backend ni build, que recorre el flujo completo: el cliente pide desde la mesa, el mesero confirma, la cocina prepara y el dueño ve las métricas.

```bash
cd prototipo
python -m http.server 8099
```

Abre <http://127.0.0.1:8099/> o directamente `prototipo/index.html`.

| Ruta | Sistema |
|------|---------|
| `#/` | Sitio público |
| `#/mesa/7` | Cliente en mesa |
| `#/mesero` | Mesero (PIN `1234`) |
| `#/cocina` | Cocina |
| `#/admin` | Administración |

Detalles y guion de prueba en [prototipo/README.md](prototipo/README.md).

---

## Los 6 niveles del sistema

El sistema se percibe como cinco experiencias, pero técnicamente son **cinco frontends sobre un mismo núcleo de datos y reglas**. El sexto nivel es el servidor, que no se ve pero sostiene todo.

| # | Sistema | Quién lo usa | Dispositivo | Objetivo |
|---|---------|--------------|-------------|----------|
| 1 | **Administración** | Dueño / gerente | Laptop, tablet | Ver el negocio en vivo: ingresos, pedidos, mesas, tiempos. Configurar menú, personal y mesas. |
| 2 | **Sitio público** | Cliente potencial | Celular | Conocer el negocio antes de llegar: horarios, menú, ubicación, servicios y reservas (opcional). |
| 3 | **Cocina (KDS)** | Cocina | Tablet o monitor fijo | Recibir comandas, cronometrar preparación y marcar platos listos. |
| 4 | **Meseros** | Mesero | Celular o tablet | Abrir mesa, tomar o confirmar pedidos, editar con notas, recoger platos listos y cerrar la mesa. |
| 5 | **Cliente en mesa** | Comensal | Su propio celular | Armar su pedido desde la mesa sin esperar al mesero. |
| 6 | **Núcleo / API** | — | Servidor | Autenticación, precios, estados, tiempo real, auditoría. |

### Cómo se conectan

```mermaid
flowchart LR
    C[Cliente en mesa] -->|envía pedido| S[(Núcleo<br/>pedidos + estados)]
    M[Mesero] -->|confirma / edita / toma pedido| S
    S -->|comanda| K[Cocina]
    K -->|plato listo| S
    S -->|aviso: listo para recoger| M
    M -->|entrega y cierra mesa| S
    S -->|métricas en vivo| A[Administración]
    W[Sitio público] -.->|reservas y menú| S
```

**Regla de oro:** el cliente puede *proponer* un pedido, pero **nadie cocina hasta que un mesero lo confirma**. Esa confirmación es el punto de control del negocio y la razón por la que el sistema puede confiar en pedidos escritos por el cliente.

---

## Reglas del producto

Estas reglas no son configurables; forman parte del diseño:

1. **Modo claro y oscuro** en los cinco sistemas, más un tema de alto contraste para cocina.
2. **Sin consultas ilimitadas.** Todo el diseño asume cuotas: actualizaciones por delta, sondeo adaptativo y tiempo real por WebSocket en lugar de *polling* agresivo. Ver [docs/05-cuotas-y-costos.md](docs/05-cuotas-y-costos.md).
3. **El mesero siempre confirma.** Los pedidos del cliente entran como *propuesta* y el mesero puede editar, agregar notas o rechazar antes de enviarlos a cocina.
4. **El mesero puede tomar el pedido completo** sin esperar a que el cliente use su celular.
5. **Solo se pide desde dentro del restaurante.** Se valida con un QR de mesa firmado y rotativo, no con GPS (el GPS no funciona bien bajo techo y se puede falsificar).
6. **Cada mesero tiene un código único** para operar. Puede ver todos los pedidos pendientes de confirmación, pero solo edita los que toma o los que le asignan.
7. **Los precios los calcula el servidor.** El navegador nunca decide cuánto cuesta un pedido.
8. **Toda acción queda auditada**: quién confirmó, quién editó, a qué hora, desde qué dispositivo.
9. **Sin imágenes en la v1**, pero el modelo las admite desde el inicio (`image_url` opcional) para agregarlas después sin migrar datos.
10. **Español primero, multi-idioma después.** Todo el texto vive en archivos de traducción.

---

## Stack propuesto

| Capa | Tecnología | Motivo |
|------|-----------|--------|
| Frontend | React + Vite + TypeScript | Una sola app, cinco rutas por rol. Rápida en tablets baratas. |
| UI | Tailwind CSS + shadcn/ui | Componentes accesibles, temas claros/oscuros por tokens. |
| Estado remoto | TanStack Query | Caché, reintentos y actualizaciones optimistas. |
| Backend | Supabase (Postgres + Auth + Realtime + RLS) | Tiempo real real, consultas ilimitadas en el plan gratuito, seguridad a nivel de fila. |
| PWA | vite-plugin-pwa | Instalable en tablet y celular; funciona como app sin tienda. |
| Deploy | Cloudflare Pages o Vercel | Gratuito, HTTPS, despliegues por rama. |
| Imágenes (futuro) | Supabase Storage | Fotos del menú con transformación y CDN. |

**Por qué no Google Apps Script como núcleo:** funciona para un salón de belleza con citas espaciadas, pero un restaurante en hora pico genera ráfagas de escrituras concurrentes. Apps Script tiene 30 ejecuciones simultáneas por usuario y `SpreadsheetApp` serializa con `LockService`, lo que produce colas y errores justo cuando más se necesita. Se puede usar como respaldo o para exportar reportes, no como motor de comandas. El análisis completo está en [docs/05-cuotas-y-costos.md](docs/05-cuotas-y-costos.md).

---

## Estructura del repositorio (propuesta)

```text
├─ README.md
├─ docs/
│  ├─ 01-analisis-producto.md
│  ├─ 02-arquitectura.md
│  ├─ 03-modelo-de-datos.md
│  ├─ 04-estados-y-flujos.md
│  ├─ 05-cuotas-y-costos.md
│  ├─ 06-seguridad.md
│  ├─ 07-roadmap-y-estimacion.md
│  ├─ 08-decisiones-abiertas.md
│  └─ 09-ui-y-experiencia.md
├─ db/
│  ├─ schema.sql          Tablas, enums, índices
│  └─ policies.sql        Row Level Security por rol
├─ src/                   (se crea en la fase 1)
│  ├─ app/                Rutas y layout por rol
│  ├─ features/           orders, menu, tables, kitchen, staff, reports
│  ├─ components/         Sistema de diseño compartido
│  ├─ lib/                Cliente Supabase, formato, i18n
│  └─ styles/             Tokens de tema claro / oscuro / cocina
└─ supabase/
   └─ functions/          Edge Functions (crear pedido, validar QR)
```

### Rutas de la aplicación

| Ruta | Sistema | Acceso |
|------|---------|--------|
| `/` | Sitio público | Abierto |
| `/reservar` | Reservas | Abierto |
| `/mesa/:token` | Cliente en mesa | QR de mesa |
| `/mesero` | Meseros | Código único + PIN |
| `/cocina` | Cocina | Código de cocina |
| `/admin` | Administración | Cuenta del dueño |
| `/kiosco` | Opcional: autoservicio en mostrador | Token de local |

---

## Puesta en marcha (cuando exista código)

```bash
npm install
cp .env.example .env      # URL y anon key de Supabase
npm run dev
```

Para la base de datos:

```bash
supabase db push          # aplica db/schema.sql y db/policies.sql
```

Variables de entorno mínimas:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_PUBLIC_SITE_URL=
```

Nunca se sube la `service_role` al frontend. Las operaciones sensibles (crear pedido desde el QR, cobrar, facturar) corren en Edge Functions.

---

## Documentación

| Documento | Contenido |
|-----------|-----------|
| [01 · Análisis de producto](docs/01-analisis-producto.md) | Opinión honesta, fortalezas, riesgos, mejoras y alcance del MVP. |
| [02 · Arquitectura](docs/02-arquitectura.md) | Cómo se comunican los cinco sistemas, tiempo real, temas y modo offline. |
| [03 · Modelo de datos](docs/03-modelo-de-datos.md) | Tablas, relaciones y decisiones de persistencia. |
| [04 · Estados y flujos](docs/04-estados-y-flujos.md) | Máquina de estados del pedido y permisos por rol. |
| [05 · Cuotas y costos](docs/05-cuotas-y-costos.md) | Cálculo real de consultas, límites de Apps Script y costos a escala. |
| [06 · Seguridad](docs/06-seguridad.md) | PINs, QR, RLS, idempotencia y auditoría. |
| [07 · Roadmap y estimación](docs/07-roadmap-y-estimacion.md) | Fases, horas, riesgos y criterios de aceptación. |
| [08 · Decisiones abiertas](docs/08-decisiones-abiertas.md) | Lo que falta definir antes de escribir código. |
| [09 · UI y experiencia](docs/09-ui-y-experiencia.md) | Inventario de pantallas, tokens de diseño y accesibilidad. |

---

## Alcance de la versión 1

Incluye: menú y categorías, mesas con QR, pedidos de cliente, confirmación y edición por mesero, pantalla de cocina con cronómetros, panel de administración con métricas del día, tres temas, PWA y auditoría.

No incluye (queda para versiones posteriores): facturación electrónica, caja y pagos, impresión térmica, inventario, fidelización, múltiples sucursales en una sola cuenta y app nativa.

## Licencia

MIT. Ver [LICENSE](LICENSE).
