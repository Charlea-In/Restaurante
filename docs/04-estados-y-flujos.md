# 04 · Estados y flujos

## Por qué importa

El estado del pedido es el contrato entre las cinco pantallas. Si la cocina y el mesero no coinciden en qué significa "listo", el restaurante se traba. Por eso la máquina de estados se define antes de escribir la primera línea de interfaz.

---

## Máquina de estados del pedido

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> submitted: el cliente envía
    draft --> submitted: el mesero envía
    submitted --> confirmed: el mesero confirma
    submitted --> rejected: el mesero rechaza
    submitted --> cancelled: el cliente cancela
    confirmed --> in_kitchen: cocina acepta / marca en preparación
    in_kitchen --> partially_ready: algún plato está listo
    in_kitchen --> ready: todos los platos listos
    partially_ready --> ready: el último plato está listo
    ready --> served: el mesero entrega
    served --> paid: se registra el pago
    paid --> closed: se cierra la sesión
    served --> closed: sin cobro registrado (modo básico)
    confirmed --> cancelled: cancelación autorizada
    in_kitchen --> cancelled: cancelación con costo
    closed --> [*]
    rejected --> [*]
    cancelled --> [*]
```

### Significado operativo

| Estado | Qué ve el cliente | Qué ve el mesero | Qué ve la cocina | Quién puede moverlo |
|--------|-------------------|------------------|------------------|---------------------|
| `draft` | Su carrito | Nada (o "escribiendo") | Nada | Cliente |
| `submitted` | "Enviado, esperando confirmación" | **Bandeja de pendientes**, con badge | Nada | Mesero |
| `confirmed` | "Confirmado" | En cocina | **Cola de comandas** | Cocina / mesero |
| `in_kitchen` | "Preparando" | Preparando | En preparación | Cocina |
| `partially_ready` | "Algunos platos listos" | Aviso parcial | Algunos listos | Cocina |
| `ready` | "Listo, el mesero lo lleva" | **Listo para recoger** | Servido/retirado | Mesero |
| `served` | "Entregado" | En mesa | — | Mesero |
| `paid` | "Pagado" | Pagado | — | Mesero / caja |
| `closed` | Historial | Mesa libre | — | Mesero / caja |
| `rejected` | "No disponible, habla con tu mesero" | Rechazado | — | Mesero |
| `cancelled` | "Cancelado" | Cancelado con motivo | Desaparece | Mesero / gerente |

### Reglas de transición

1. **Solo avanza hacia adelante**, salvo cancelación autorizada.
2. **Nadie salta `submitted`.** Un pedido del cliente nunca llega directo a cocina.
3. **Cocina no puede cancelar**, solo pedir al mesero. El mesero o el gerente cancela, con motivo.
4. **Cancelar en `in_kitchen` exige rol `manager`** o autorización registrada.
5. **`paid` no bloquea `served`.** Se puede cobrar antes o después de servir, según el restaurante.
6. **Cerrar la sesión cierra los pedidos abiertos** de esa mesa o los marca como deuda según configuración.

---

## Estados del plato

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> preparing: cocina empieza
    pending --> void: cancelado
    preparing --> ready: cocina termina
    preparing --> void: cancelado
    ready --> served: mesero entrega
    served --> [*]
    void --> [*]
```

El pedido se deriva de sus platos:

```
todos pending          → confirmed / in_kitchen
alguno ready           → partially_ready
todos ready o served   → ready
todos served           → served
```

Esto se calcula en el servidor con un trigger o una función, nunca en el navegador.

---

## Flujo 1 · Cliente pide desde la mesa

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant App as PWA cliente
    participant EF as Edge Function
    participant DB as Postgres
    participant M as Mesero
    participant K as Cocina

    C->>App: Escanea QR de la mesa
    App->>EF: Valida token de mesa
    EF->>DB: Abre/recupera sesión abierta
    EF-->>App: Sesión + menú disponible
    C->>App: Arma carrito y envía
    App->>EF: POST /orders (token + items + idempotency_key)
    EF->>DB: Recalcula precios y valida disponibilidad
    EF->>DB: Inserta pedido en `submitted`
    EF-->>App: Pedido recibido
    DB-->>M: Realtime: nuevo pendiente
    M->>App: Revisa, edita, agrega notas y confirma
    M->>DB: PATCH status = confirmed
    DB-->>K: Realtime: nueva comanda
    DB-->>C: Realtime: estado "confirmado"
```

**Puntos de control:**

- Si el token no es válido o la sesión está cerrada, el cliente solo ve el menú, no puede pedir.
- Si un plato se agotó entre que el cliente abrió el menú y envió, la función lo rechaza con un mensaje claro y resalta el plato.
- Si el mesero rechaza, el cliente recibe una explicación y puede volver a armar el pedido.

---

## Flujo 2 · Mesero toma el pedido

```mermaid
sequenceDiagram
    autonumber
    actor M as Mesero
    participant App as PWA mesero
    participant DB as Postgres
    participant K as Cocina

    M->>App: Entra con código + PIN
    M->>App: Selecciona mesa (abre sesión)
    M->>App: Agrega platos y notas
    M->>App: Envía a cocina
    App->>DB: Inserta pedido en `confirmed` con created_by
    DB-->>K: Realtime: nueva comanda
    K->>DB: Marca platos listos
    DB-->>App: Realtime: listo para recoger
    M->>App: Marca servido
    M->>App: Cobra y cierra mesa
```

El pedido del mesero **nace confirmado** porque él ya está frente al cliente. No pasa por la bandeja de pendientes.

---

## Flujo 3 · Cocina

```mermaid
flowchart LR
    A[Comanda nueva] --> B[En preparación]
    B --> C{¿Todos los platos?}
    C -- No --> D[Algún plato listo<br/>avisa al mesero]
    C -- Sí --> E[Listo para recoger]
    E --> F[Retirado]
```

Reglas de la pantalla de cocina:

- Ordenar por **hora de confirmación**, no por hora de creación.
- Cronómetro visible desde que llega la comanda.
- Alertas: verde < 10 min, ámbar 10–20, rojo > 20 (configurable por plato).
- **Marcar por plato**, no solo por pedido.
- Un plato marcado listo se puede **recuperar** (deshacer) durante 2 minutos si fue un error.
- Sonido opcional, con botón de silencio visible.
- Sin scroll horizontal: columnas o lista según el tamaño de pantalla.

---

## Flujo 4 · Cierre de mesa

```mermaid
flowchart TD
    A[Mesero pide la cuenta] --> B[Se calcula total de la sesión]
    B --> C{¿Pago registrado?}
    C -- Sí --> D[Pedidos a `paid`]
    C -- No --> E[Modo básico: se cierra igual<br/>queda como ingreso estimado]
    D --> F[Sesión `closed`]
    E --> F
    F --> G[Mesa libre y QR regenerado]
```

El QR se regenera al cerrar la sesión. Así el enlace viejo deja de servir y nadie pide desde una captura de pantalla.

---

## Flujo 5 · Reserva (opcional)

```mermaid
stateDiagram-v2
    [*] --> requested: cliente solicita
    requested --> confirmed: el local confirma
    requested --> cancelled: se rechaza o expira
    confirmed --> seated: llega y se sienta
    confirmed --> no_show: no llega
    confirmed --> cancelled: cancela a tiempo
    seated --> [*]
```

La reserva **no** crea un pedido. Solo bloquea capacidad. Al sentarse, el mesero abre una sesión de mesa normal.

---

## Matriz de permisos

| Acción | Cliente | Mesero | Cocina | Gerente | Dueño |
|--------|:-------:|:------:|:------:|:-------:|:-----:|
| Crear pedido en su mesa | ✅ | ✅ | — | ✅ | ✅ |
| Ver pedidos pendientes del local | — | ✅ | — | ✅ | ✅ |
| Editar pedido antes de confirmar | — | ✅ | — | ✅ | ✅ |
| Confirmar y enviar a cocina | — | ✅ | — | ✅ | ✅ |
| Rechazar pedido | — | ✅ | — | ✅ | ✅ |
| Ver su propia comanda | — | ✅ | ✅ | ✅ | ✅ |
| Cambiar estado de plato | — | — | ✅ | ✅ | ✅ |
| Marcar servido | — | ✅ | — | ✅ | ✅ |
| Cancelar pedido en cocina | — | — | — | ✅ | ✅ |
| Cobrar y cerrar mesa | — | ✅ | — | ✅ | ✅ |
| Editar menú y precios | — | — | — | ✅ | ✅ |
| Desactivar plato (86) | — | ✅ | ✅ | ✅ | ✅ |
| Gestionar personal y PINs | — | — | — | — | ✅ |
| Ver reportes y finanzas | — | — | — | ✅ | ✅ |
| Ver auditoría | — | — | — | ✅ | ✅ |

> El mesero ve **todos** los pedidos pendientes de confirmación (regla del negocio), pero solo edita los que él tomó o los que aún no tienen mesero asignado. Si otro mesero ya lo tomó, necesita permiso de gerente para modificarlo.

---

## Casos borde obligatorios

| Caso | Comportamiento esperado |
|------|-------------------------|
| Doble toque en "enviar" | La clave de idempotencia devuelve el mismo pedido, no crea otro. |
| Cliente envía y cierra el navegador | El pedido queda en `submitted`; el mesero lo ve igual. |
| Dos meseros confirman a la vez | Gana el primero; el segundo recibe "ya fue confirmado por X". |
| Plato agotado al confirmar | Se bloquea y se pide sustituir o quitar. |
| Mesa se cierra con pedidos abiertos | Se avisa y se exige decisión: cancelar o marcar deuda. |
| Cliente escanea el QR de otra mesa | El token identifica la mesa; el pedido se crea en la correcta. |
| Se cae internet al confirmar | Se encola y se reintenta; la interfaz muestra "enviando". |
| Cocina marca listo un plato cancelado | Se ignora y se registra un evento. |
| Mesero olvida cerrar la mesa | Aviso automático al admin después de X minutos. |
