# 07 · Roadmap y estimación

## Resumen

| Escenario | Tiempo (1 persona, tiempo completo) | Esfuerzo |
|-----------|-------------------------------------|----------|
| Prototipo visual navegable, sin datos reales | 1 semana | 30–40 h |
| MVP para un restaurante real | 4–6 semanas | 160–240 h |
| Producto pulido, multi-restaurante, listo para vender | +2–3 meses | 250–350 h adicionales |
| Caja + facturación electrónica (DTE) | +2–3 meses | 200–300 h + proveedor |

Si se trabaja a medio tiempo, multiplicar por 2. Si se trabaja solo los fines de semana, multiplicar por 4.

**Conclusión honesta:** no es un proyecto de un fin de semana, pero tampoco es un año. Un MVP usable está al alcance de un desarrollador dedicado en mes y medio.

---

## Fases

### Fase 0 · Decisiones y diseño (2–3 días)

**Objetivo:** no escribir código hasta que las decisiones de [08](08-decisiones-abiertas.md) estén cerradas.

- [ ] Confirmar alcance del MVP.
- [ ] Elegir backend (recomendado: Supabase).
- [ ] Definir si es multi-restaurante desde el inicio (recomendado: sí).
- [ ] Definir IVA, propina y redondeo.
- [ ] Aprobar el mapa de pantallas y los tres temas.
- [ ] Crear el proyecto de Supabase y el repo de la app.

**Entregable:** este documento actualizado + prototipo de una pantalla por rol.

---

### Fase 1 · Cimientos (1 semana)

**Objetivo:** que exista la app, los temas y el menú cargado desde la base.

- [ ] Proyecto Vite + React + TypeScript + Tailwind + shadcn/ui.
- [ ] Tokens de tema claro / oscuro / cocina y selector persistente.
- [ ] Cliente Supabase y variables de entorno.
- [ ] Esquema de base aplicado (`db/schema.sql`).
- [ ] Autenticación del dueño (email + contraseña).
- [ ] Login de mesero y cocina con código + PIN (Edge Function).
- [ ] Layout y navegación por rol, con rutas protegidas.
- [ ] CRUD de categorías y platos con precios en centavos.
- [ ] Semilla de datos y modo demo.

**Criterio de aceptación:** el dueño entra, crea una categoría y tres platos, y los ve en el menú público. Un mesero entra con su código.

**Riesgo:** subestimar el sistema de temas. Se resuelve definiendo tokens antes de construir pantallas.

---

### Fase 2 · Núcleo operativo (2 semanas)

**Objetivo:** el ciclo completo cliente → mesero → cocina → mesero funciona.

- [ ] Mesas y sesiones; generación de QR firmados.
- [ ] Menú público del cliente (`/mesa/:token`) con carrito y modificadores.
- [ ] Edge Function `create-order` con idempotencia y recálculo de precios.
- [ ] Bandeja de pedidos pendientes para el mesero.
- [ ] Edición de pedido, notas y confirmación.
- [ ] Toma de pedido directa por el mesero.
- [ ] Pantalla de cocina con cola, cronómetros y estados por plato.
- [ ] Aviso de "listo para recoger" al mesero.
- [ ] Realtime en las cuatro pantallas.
- [ ] Servir y cerrar mesa.

**Criterio de aceptación:** dos personas simulan un turno completo: una pide desde el celular, otra confirma, cocina marca listo, el mesero sirve y cierra. Sin recargar la página.

**Riesgo:** concurrencia y estados inconsistentes. Se mitiga con la máquina de estados de [04](04-estados-y-flujos.md) y pruebas de transición.

---

### Fase 3 · Administración y operación real (1–2 semanas)

**Objetivo:** el dueño puede operar el negocio con el sistema.

- [ ] Dashboard en vivo: ingresos del día, pedidos activos, mesas ocupadas.
- [ ] Métricas: ticket promedio, tiempo de preparación, platos más vendidos.
- [ ] CRUD de personal con códigos y PINs.
- [ ] Mapa de mesas y reimpresión de QR.
- [ ] Botón "86" (agotado) con efecto inmediato en el cliente.
- [ ] Reservas simples (si aplica).
- [ ] Historial de pedidos y auditoría.
- [ ] Exportar a CSV.
- [ ] PWA instalable + aviso de actualización.

**Criterio de aceptación:** al final del turno el dueño ve cuánto se vendió, cuántos pedidos hubo y cuánto tardó la cocina, sin revisar papeles.

---

### Fase 4 · Piloto en un restaurante (1–2 semanas)

**Objetivo:** sobrevivir a la realidad.

- [ ] Prueba en hora pico con personal real.
- [ ] Medir latencia y errores.
- [ ] Ajustar tamaños de letra, sonidos y flujos según quejas.
- [ ] Capacitación de 30 minutos por rol.
- [ ] Documento de una página para el personal.
- [ ] Plan de contingencia si se cae el internet.

**Criterio de aceptación:** un turno completo sin papel y sin que el personal pida "volver a lo de antes".

---

### Fase 5 · Producto (después del piloto)

- [ ] Multi-tenant con onboarding (crear restaurante en 10 minutos).
- [ ] Suscripciones y facturación del SaaS.
- [ ] Impresión térmica (ESC/POS).
- [ ] Caja: apertura, cierre, cortes, propinas.
- [ ] Facturación electrónica (con proveedor certificado).
- [ ] Inventario y costos de receta.
- [ ] Fotos del menú.
- [ ] Varias sucursales por cuenta.
- [ ] App nativa (solo si la PWA no alcanza).

---

## Estimación por módulo (MVP)

| Módulo | Horas |
|--------|------:|
| Sistema de diseño y temas | 20–30 |
| Autenticación y roles (dueño, mesero, cocina) | 15–25 |
| Menú: categorías, platos, modificadores | 25–35 |
| Cliente en mesa: QR, carrito, envío | 30–40 |
| Mesero: mesas, comandas, edición, notas | 50–70 |
| Cocina: cola, cronómetros, estados | 30–40 |
| Admin: dashboard, personal, mesas | 40–60 |
| Realtime, estados y sincronización | 25–40 |
| Reservas simples | 15–25 |
| PWA, offline básico, despliegue | 15–25 |
| Pruebas, correcciones, documentación | 30–40 |
| **Total** | **295–430 h** |

Para una persona a tiempo completo: **8–11 semanas** de trabajo real, que con imprevistos se convierten en los 4–6 meses del escenario conservador si se compagina con otras responsabilidades.

---

## Riesgos y mitigación

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|:------------:|:-------:|------------|
| El alcance crece sin control | Alta | Alto | Lista congelada del MVP; todo lo nuevo va a "después del piloto". |
| WiFi del restaurante inestable | Alta | Alto | Cola local, reintentos, avisos claros, plan B en papel. |
| El personal no adopta el sistema | Media | Alto | Interfaz grande, en español, capacitación corta, escuchar al mesero. |
| Concurrencia mal resuelta | Media | Alto | Máquina de estados + idempotencia + pruebas. |
| La cocina se satura de información | Media | Medio | Una columna, orden por tiempo, alertas por color. |
| Datos crecen y todo se vuelve lento | Media | Medio | Índices, vistas, archivo anual. |
| Dependencia de un solo desarrollador | Alta | Alto | Documentación, respaldos, código simple. |
| Facturación electrónica se promete antes de tiempo | Media | Alto | Tratarla como fase independiente con proveedor. |
| Problemas legales con datos de clientes | Baja | Medio | Pedir lo mínimo, política de privacidad, retención definida. |

---

## Plan de pruebas

### Automáticas
- Transiciones válidas e inválidas de la máquina de estados.
- Cálculo de totales: subtotal, IVA, propina, redondeo, modificadores.
- Idempotencia: dos envíos con la misma clave producen un solo pedido.
- Políticas RLS: cada rol solo ve lo suyo (pruebas contra la base).
- Tokens de mesa: expirados, alterados y de otra mesa son rechazados.

### Manuales (guion de turno)
1. Abrir mesa desde el mesero.
2. Pedir desde el celular del cliente.
3. Confirmar, editar y agregar nota.
4. Cocina marca un plato listo y luego el resto.
5. Mesero sirve y cierra.
6. Verificar el total contra un cálculo a mano.

Se repite en los tres temas y en una tablet de gama baja.

---

## Definición de "terminado"

Un módulo está terminado cuando:

- Funciona en claro, oscuro y cocina.
- Funciona en un celular de 360 px y en una tablet de 10".
- Tiene estados de carga, vacío y error.
- Está en español y sin textos de relleno.
- Tiene pruebas de sus reglas críticas.
- Está documentado en el README.
- Pasó por una persona real que no es el desarrollador.

---

## Qué mostrar primero

Si necesitas vender la idea antes de construir todo, el orden de demostración es:

1. **Cocina recibiendo una comanda con cronómetro.** Es lo más visual e impactante.
2. **Cliente pidiendo desde el QR.** Muestra el diferenciador.
3. **Mesero confirmando y editando.** Muestra el control.
4. **Admin con ingresos del día.** Cierra la venta con el argumento de negocio.

Con esas cuatro pantallas funcionando ya se puede conseguir un restaurante piloto.
