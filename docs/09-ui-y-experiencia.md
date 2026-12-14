# 09 · UI y experiencia

## Dirección visual

**Moderna, limpia, cálida.** No debe parecer un sistema contable ni una plantilla genérica de dashboard.

- **Base neutra cálida** (piedra / arena) en lugar de gris azulado frío.
- **Un solo color de acento** para acciones primarias. Sugerencia: terracota o naranja quemado, que evoca comida sin caer en el rojo de "peligro".
- **Semánticos reservados:** verde = listo, ámbar = en tiempo, rojo = demorado/cancelado. Nunca se usan para decorar.
- **Tipografía:** una sans geométrica y legible para interfaz (Inter, Geist o similar) y, opcionalmente, una display con carácter para el sitio público.
- **Bordes suaves, sombras mínimas, mucho aire.** La jerarquía se construye con espacio y peso tipográfico, no con cajas dentro de cajas.
- **Sin imágenes en la v1:** los platos usan un bloque de color derivado de su nombre con la inicial, en proporción 4:3. Cuando lleguen las fotos, ocupan el mismo espacio.

### Lo que se evita

- Gradientes morados de plantilla.
- Iconos de relleno sin significado.
- Tablas con 12 columnas.
- Animaciones que retrasan una acción operativa.
- Texto gris claro sobre fondo claro en la cocina.

---

## Principios por rol

| Rol | Contexto | Principio de diseño |
|-----|----------|---------------------|
| Cliente | De pie o sentado, celular propio, poca luz | Menos pasos, letra grande, precios claros, una acción principal por pantalla |
| Mesero | De pie, una mano, prisa, ruido | Botones grandes, mapa de mesas, cero escritura innecesaria |
| Cocina | De lejos, manos ocupadas, calor | Letra enorme, alto contraste, sin scroll fino, alertas por color y sonido |
| Admin | Sentado, con calma | Densidad de información, filtros, gráficas, exportación |
| Público | Curiosidad, comparación | Estética, fotos (futuro), horarios visibles, reserva en dos toques |

---

## Inventario de pantallas

### Sitio público
1. **Inicio** — hero, propuesta, horarios, ubicación, accesos a menú y reservas.
2. **Menú** — categorías, platos, precios, disponibilidad.
3. **Reservar** — fecha, hora, personas, nombre y teléfono.
4. **Confirmación de reserva** — código y opción de cancelar.
5. **Contacto / ubicación** — mapa, teléfono, redes.

### Cliente en mesa
6. **Bienvenida de mesa** — "Mesa 7", número de comensales, botón "Ver menú".
7. **Menú** — búsqueda, categorías, platos agotados marcados.
8. **Detalle del plato** — descripción, modificadores, nota, cantidad.
9. **Carrito** — resumen editable, total estimado, botón "Enviar pedido".
10. **Pedido enviado** — estado en vivo, opción de agregar más.
11. **Acciones de mesa** — llamar al mesero, pedir la cuenta.

### Mesero
12. **Acceso** — código de empleado + PIN.
13. **Mapa de mesas** — estado por color, mesas libres/ocupadas/por cobrar.
14. **Mesa** — sesión, comensales, pedidos, total, acciones.
15. **Nuevo pedido** — menú, modificadores, notas, envío directo.
16. **Pendientes de confirmación** — bandeja con badge y temporizador.
17. **Editar pedido** — cambiar cantidades, quitar platos, agregar nota.
18. **Listos para recoger** — avisos de cocina por mesa.
19. **Cierre de mesa** — total, propina, método (futuro), confirmar.
20. **Mi turno** — pedidos atendidos, propinas estimadas.

### Cocina
21. **Acceso** — código de estación + PIN.
22. **Cola de comandas** — columnas Nuevo / En preparación / Listo.
23. **Detalle de comanda** — platos, modificadores, notas, tiempos.
24. **Historial del turno** — completados, tiempos promedio.

### Administración
25. **Acceso** — email + contraseña.
26. **Dashboard** — ingresos del día, pedidos activos, mesas, tiempos, gráfica por hora.
27. **Pedidos en vivo** — lista filtrable con estado y responsable.
28. **Historial** — búsqueda por fecha, mesa, mesero, estado.
29. **Menú** — categorías, platos, precios, modificadores, disponibilidad.
30. **Mesas y QR** — alta, edición, imprimir/descargar QR.
31. **Personal** — alta, roles, códigos, PIN, activar/desactivar.
32. **Reservas** — calendario por día y hora.
33. **Reportes** — ventas, platos top, tiempos, productividad.
34. **Ajustes** — datos del negocio, horarios, IVA, propina, temas.
35. **Auditoría** — eventos sensibles.

**Total: ~35 pantallas.** Muchas comparten layout y componentes; el esfuerzo real está en 12–15 pantallas distintas.

---

## Componentes del sistema de diseño

| Componente | Uso |
|-----------|-----|
| `AppShell` | Marco con navegación adaptada al rol |
| `ThemeToggle` | Claro / oscuro / cocina |
| `OrderStatusBadge` | Estado con color + texto + icono |
| `OrderTimer` | Cronómetro con escalado de color |
| `DishCard` | Plato con placeholder o foto |
| `ModifierSheet` | Selección de opciones de un plato |
| `CartSheet` | Carrito lateral en móvil |
| `TableCard` | Mesa con estado y total |
| `PinPad` | Entrada numérica grande para mesero/cocina |
| `EmptyState` | Ilustración simple + texto + acción |
| `OfflineBanner` | Aviso persistente de conexión |
| `ConfirmDialog` | Confirmación de acciones destructivas |
| `KpiCard` | Métrica del dashboard |
| `MoneyInput` | Montos en centavos, con formato local |
| `QrCard` | QR descargable por mesa |

Todos con estados: normal, hover, foco visible, deshabilitado, cargando.

---

## Tokens

```css
/* Espaciado: escala de 4px */
--space-1: 0.25rem;  --space-2: 0.5rem;   --space-3: 0.75rem;
--space-4: 1rem;     --space-6: 1.5rem;   --space-8: 2rem;
--space-12: 3rem;    --space-16: 4rem;

/* Radios */
--radius-sm: 6px;
--radius-md: 10px;
--radius-lg: 16px;
--radius-full: 999px;

/* Tipografía */
--font-sans: "Inter", system-ui, sans-serif;
--text-xs: 0.75rem;
--text-sm: 0.875rem;
--text-base: 1rem;
--text-lg: 1.125rem;
--text-xl: 1.25rem;
--text-2xl: 1.5rem;
--text-3xl: 2rem;

/* Sombras: casi invisibles */
--shadow-sm: 0 1px 2px rgb(0 0 0 / 0.05);
--shadow-md: 0 4px 12px rgb(0 0 0 / 0.08);

/* Movimiento */
--ease: cubic-bezier(0.2, 0.8, 0.2, 1);
--duration: 160ms;
```

Cocina sobrescribe tamaños:

```css
[data-theme="kitchen"] {
  --text-base: 1.125rem;
  --text-2xl: 1.75rem;
  --duration: 0ms;
}
```

---

## Estados de cada pantalla

Cada pantalla debe tener cinco estados, no solo el feliz:

1. **Cargando** — esqueleto, no spinner infinito.
2. **Vacío** — explicación y acción ("Aún no hay pedidos. Cuando el cliente envíe uno, aparecerá aquí.").
3. **Error** — qué pasó y qué hacer ("No pudimos conectar. Reintentar").
4. **Sin conexión** — aviso persistente + acciones en cola.
5. **Con datos** — el caso normal.

Si falta alguno, la pantalla se considera incompleta.

---

## Accesibilidad

- Contraste mínimo **4.5:1** en texto normal y **7:1** en cocina.
- Área táctil mínima **44×44 px**; en cocina, **56 px**.
- Foco visible en todos los controles.
- Nunca transmitir estado solo por color: siempre color + texto o icono.
- Formularios con etiquetas reales, no solo placeholders.
- Respetar `prefers-reduced-motion`.
- Navegación completa por teclado en el panel de administración.
- Zoom al 200% sin romper el layout.

---

## Microcopy

El texto es parte del producto. Reglas:

- Verbos en imperativo y en segunda persona: "Confirma el pedido", no "Confirmación de pedido".
- Sin tecnicismos: "Pedido", no "Transacción"; "Plato", no "Ítem".
- Errores que dicen qué hacer: "El plato se agotó. Quítalo para continuar."
- Confirmaciones con consecuencia: "¿Cancelar el pedido de la Mesa 4? La cocina ya empezó."
- Un solo glosario, aplicado en todo el sistema.

**Glosario oficial:**

| Término | Significado |
|---------|-------------|
| Pedido / comanda | El conjunto de platos enviados |
| Plato | Un ítem del menú dentro de un pedido |
| Mesa | El mueble físico |
| Sesión | La visita de un grupo a una mesa |
| Confirmar | Acción del mesero que envía a cocina |
| Listo | Plato terminado en cocina |
| Servido | Plato entregado en la mesa |
| Cerrada | Mesa liberada |

---

## Responsive

| Ancho | Uso típico | Layout |
|-------|-----------|--------|
| 360–480 px | Cliente, mesero en celular | Una columna, navegación inferior, acciones fijas abajo |
| 768–1024 px | Tablet de mesero y cocina | Dos columnas; cocina en 3 columnas |
| 1280 px+ | Admin, cocina en monitor | Sidebar + contenido; cocina en 3–4 columnas |

La pantalla de cocina se diseña **primero** para 1280×800 y luego se adapta a tablet. No al revés.

---

## Modo demo

Un interruptor en el admin que:

- Carga un restaurante ficticio con menú, mesas y pedidos.
- Bloquea el envío a la base real.
- Muestra un banner visible: "Modo demostración".
- Permite recorrer los cinco sistemas sin credenciales reales.

Es la mejor herramienta de venta y también la forma más rápida de probar cambios de diseño.
