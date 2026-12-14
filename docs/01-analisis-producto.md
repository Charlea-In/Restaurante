# 01 · Análisis de producto

## Opinión general

La idea es **buena y viable**, y el enfoque de cinco roles está bien pensado: cada pantalla responde a una persona distinta, en un momento distinto, con una necesidad distinta. Eso es exactamente lo que diferencia un sistema usable de un "panel con muchas pestañas".

También es un mercado real. Los restaurantes pequeños y medianos en El Salvador suelen operar con comandas en papel, WhatsApp y una caja registradora. Los sistemas grandes (Toast, Square, Poster) están pensados para otro mercado, otro idioma y otro hardware. Hay espacio para algo local, simple y barato.

Pero hay una diferencia importante entre **la idea** y **el producto**: la idea cabe en una frase, el producto exige decidir decenas de casos borde. Los tres que más van a doler son la **concurrencia** (dos meseros tocando el mismo pedido), la **conectividad** (el WiFi del restaurante falla) y la **adopción** (el personal tiene que usarlo bien desde el primer turno).

**Dificultad: media.** No hay tecnología exótica. Es más trabajo de producto y de detalles operativos que de algoritmos. Un MVP sólido para un restaurante es alcanzable en 4–6 semanas de trabajo enfocado; un producto multi-restaurante listo para vender, en 3–4 meses.

---

## Lo que está bien

1. **Separación por rol.** Admin, cocina, mesero y cliente tienen pantallas distintas. Muchos sistemas cometen el error de darle al mesero la misma interfaz del dueño.
2. **El mesero confirma.** Es la decisión más importante del diseño. Da control, evita pedidos falsos y permite corregir antes de cocinar. Convierte una función "arriesgada" (que el cliente escriba) en una función segura.
3. **El mesero puede tomar el pedido completo.** No obliga al cliente a usar el celular. Esto es clave para personas mayores o mesas que simplemente prefieren hablar con alguien.
4. **Cocina simple.** Un cocinero no va a aprender un CRM. Recibir, ver el tiempo, marcar listo. Correcto.
5. **Reservas como módulo opcional.** Bien: no todos los restaurantes reservan, y quien no lo necesita no debería cargar con esa complejidad.
6. **Pensar en las cuotas desde el inicio.** La mayoría de proyectos descubre el problema de las consultas cuando ya está en producción.

---

## Lo que falta definir (y que cambia la arquitectura)

### 1. ¿Es un producto para un restaurante o para muchos?
Si en el futuro vas a vender esto a varios restaurantes, **cada tabla necesita `tenant_id` desde el día uno**. Agregarlo después implica migrar datos, reescribir políticas de seguridad y rediseñar el login. Es barato ahora, carísimo después.

Recomendación: multi-tenant desde el inicio, aunque la v1 solo tenga un cliente.

### 2. ¿Qué pasa si se cae el internet?
En un restaurante, el WiFi se cae. Si el sistema deja de funcionar, el negocio se detiene y el cliente pierde la confianza en una hora.

Recomendación: la app de mesero y la de cocina deben **encolar acciones** y reintentar. No es "offline completo" (eso es un proyecto aparte), es "no pierdo lo que ya escribí".

### 3. ¿Quién cobra y cómo?
Aunque la caja sea futura, el pedido debe saber si está **pagado** o no. Si no lo modelas ahora, después no puedes cerrar mesas correctamente ni calcular ingresos reales.

### 4. ¿Los precios incluyen IVA?
En El Salvador el IVA es 13%. Hay que decidir si el menú muestra precios con IVA incluido (lo habitual en restaurantes) o sin IVA y se suma al final. Esta decisión afecta cada cálculo y cada recibo.

### 5. ¿Qué es una "mesa"?
¿Un número físico? ¿Una sesión con comensales? ¿Puede una mesa pedir varias rondas? ¿Se puede mover un pedido de mesa? Necesitas el concepto de **sesión de mesa**, no solo un número.

### 6. ¿Quién puede cancelar y hasta cuándo?
Si cocina ya empezó, cancelar tiene costo. El sistema debe bloquear o registrar la cancelación con motivo y responsable.

---

## Mejoras concretas a la idea

### Producto

1. **Máquina de estados explícita.** El pedido no es "pendiente / listo". Necesita al menos: propuesto → confirmado → en cocina → parcialmente listo → listo → servido → pagado → cerrado, más cancelado y rechazado. Y cada *plato* tiene su propio estado. Ver [04](04-estados-y-flujos.md).
2. **Sesión de mesa con QR.** Cada mesa tiene un QR firmado que abre una sesión. La sesión sabe cuántos comensales hay, qué mesero atiende y qué pedidos pertenecen a esa visita. Sin esto no hay cuentas separadas ni liberación de mesas.
3. **Modificadores de plato.** "Sin cebolla", "término medio", "extra queso +$0.75", "con papas o ensalada". Es lo que más se subestima y lo que más se usa en la vida real. Debe ser parte del modelo, no una nota de texto libre.
4. **Producto agotado en un toque.** Botón "86" que oculta el plato del menú del cliente al instante. Es una de las funciones que más valoran los dueños.
5. **Idempotencia en el envío.** Si el cliente toca "enviar" dos veces o el WiFi reintenta, no pueden aparecer dos pedidos. Cada envío lleva una clave única.
6. **El servidor recalcula todo.** Subtotal, impuestos, propina y total se calculan en el backend con los precios vigentes. El navegador solo muestra.
7. **Tiempo por etapa.** Registrar a qué hora se confirmó, empezó y terminó cada plato permite medir el tiempo de preparación y detectar cuellos de botella. Es información que el dueño va a querer y que casi nadie captura.
8. **Llamar al mesero / pedir la cuenta** desde el celular del cliente. Función pequeña, impacto grande en la experiencia.

### Restricción "solo dentro del restaurante"

El GPS es la opción obvia y la peor:

- Bajo techo el error es de 10 a 50 metros y con frecuencia no hay señal.
- Se falsifica con apps gratuitas.
- Consume batería y requiere permisos que muchos usuarios niegan.

**Alternativa recomendada (por capas):**

| Capa | Mecanismo | Qué aporta |
|------|-----------|------------|
| 1 | QR físico pegado en la mesa, con token firmado y rotativo | Prueba de presencia física. Simple y confiable. |
| 2 | Token con vigencia corta (por ejemplo, cambia cada día o al cerrar la mesa) | Evita que alguien comparta el enlace desde su casa. |
| 3 | Validación de red WiFi del local (nombre de red) | Señal secundaria, no bloqueante. |
| 4 | Confirmación del mesero | Control humano final. |

El QR resuelve el 99% del caso con cero fricción y sin permisos. La geolocalización puede quedar como señal opcional de apoyo, nunca como única barrera.

### Operación

9. **Mapa de mesas** para el mesero: ocupadas, por cobrar, listas para servir. Es más rápido que una lista.
10. **Unir y mover pedidos** entre mesas, y dividir la cuenta. Se usa todas las noches.
11. **Rondas y tiempos de cocina.** No todos los platos salen juntos. La cocina necesita "marcar listo por plato", no solo por pedido.
12. **Estaciones.** Barra, cocina caliente, postres. Cada plato se enruta a su estación. Si el restaurante es pequeño, todo va a una sola estación; el modelo debe permitir ambas cosas.
13. **Alertas por tiempo.** Un plato que lleva 15 minutos se pone ámbar, 25 rojo. Con sonido opcional.
14. **Auditoría visible.** Quién canceló, quién editó, quién confirmó. Reduce robo hormiga y discusiones.
15. **Modo demo.** Un interruptor que llena el sistema con datos de ejemplo y no toca la base real. Perfecto para vender el sistema a un restaurante sin arriesgar sus datos.

### Diseño

16. **Tres temas, no dos.** Claro, oscuro y **cocina** (alto contraste, tipografía grande, sin animaciones). La cocina tiene luz distinta y se mira de lejos.
17. **Sin imágenes no significa vacío.** Placeholders con proporción fija y color derivado del nombre del plato. Cuando lleguen las fotos, encajan sin rediseñar.
18. **Español neutro y consistente.** Un solo glosario: "pedido", "comanda", "mesa", "plato", "listo". No mezclar "orden", "order" y "ticket".
19. **Botones grandes y confirmaciones claras.** El mesero opera de pie, con una mano, con prisa.

---

## Competencia y diferenciación

| Referente | Qué hace bien | Dónde deja espacio |
|-----------|---------------|--------------------|
| Toast / Square | Ecosistema completo, hardware propio | Precio alto, inglés, dependencia de hardware, poco flexible |
| Poster / Loyverse | POS económico, buena base | Poco enfocado en el cliente en mesa y en la experiencia visual |
| GloriaFood / Menú digital | Menú y pedidos online simples | No cubre la operación interna (cocina, meseros, mesas) |
| WhatsApp + papel | Cero costo, todos lo saben usar | Sin métricas, sin trazabilidad, errores y pérdidas |

**Propuesta de valor:** "El sistema que conecta al cliente con la cocina sin cambiar cómo trabaja tu restaurante, en español, sin hardware especial y por una fracción del costo."

Ese "sin cambiar cómo trabaja" es importante: el sistema debe adaptarse al flujo del restaurante, no al revés.

---

## Alcance recomendado del MVP

**Sí, en la v1:**

- Menú con categorías, precios y disponibilidad.
- Mesas con QR y sesión.
- Cliente arma pedido y lo envía.
- Mesero ve pendientes, confirma, edita, agrega notas y envía a cocina.
- Mesero toma pedidos sin cliente.
- Cocina recibe por estación, cronometra y marca listo (por plato).
- Mesero ve "listo para recoger" y marca servido.
- Admin: pedidos en vivo, ingresos del día, tiempos promedio, CRUD de menú, personal con códigos, mesas y QR.
- Tres temas y PWA.
- Auditoría básica.

**No, en la v1:**

- Pagos en línea y pasarela.
- Facturación electrónica (DTE).
- Impresión térmica.
- Inventario y costos de receta.
- Programa de puntos.
- App nativa.
- Múltiples sucursales en una cuenta.
- Reservas avanzadas con depósito (dejar la versión simple).

**Criterio para saber si el MVP está listo:** un restaurante real opera un turno completo (comida y cena) sin usar papel, y al final del día el dueño puede ver cuánto vendió, cuántos pedidos hubo y cuánto tardó la cocina.

---

## Modelo de negocio posible

| Plan | Qué incluye | Precio sugerido |
|------|-------------|-----------------|
| Básico | 1 sucursal, 5 meseros, menú, pedidos, cocina | $15–25 / mes |
| Pro | Mesas ilimitadas, reservas, reportes, varios usuarios admin | $35–50 / mes |
| Caja | Pro + caja, cortes, facturación electrónica | $60–90 / mes |

El costo de infraestructura por restaurante es de $0 a $2 al mes, así que el margen es sano desde el primer cliente. El gasto real no es el servidor: es el soporte y la capacitación.

---

## Riesgos principales

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Alcance demasiado grande | Alto | Congelar el MVP de arriba; todo lo demás a una lista de espera. |
| WiFi inestable | Alto | Cola local de acciones y reintentos; probar en el restaurante real. |
| Personal se resiste | Alto | Capacitación de 30 min, interfaz en español, botones grandes, modo mesero simplificado. |
| Un solo desarrollador | Medio | Documentación, pruebas automatizadas de la máquina de estados, despliegues pequeños. |
| Datos crecen sin control | Medio | Archivar pedidos cerrados cada 6–12 meses. |
| Facturación electrónica | Alto | No prometerla hasta tener un proveedor certificado; aislar el módulo de pagos. |
