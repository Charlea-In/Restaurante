# 08 · Decisiones abiertas

Estas son las decisiones que conviene cerrar **antes** de escribir código. Cada una trae una recomendación; si no hay objeción, se toma la recomendada.

---

## 1. ¿Un restaurante o muchos?

| Opción | Ventaja | Desventaja |
|--------|---------|------------|
| Instalación única por restaurante | Más simple de construir | Cada cliente nuevo es un despliegue nuevo; no escala como negocio |
| **Multi-tenant desde el inicio** | Un solo sistema para todos; se puede vender | Un poco más de trabajo al principio (`tenant_id`, RLS, onboarding) |

**Recomendación:** multi-tenant desde el inicio. El costo inicial es de unas 10–15 horas; hacerlo después cuesta semanas.

---

## 2. ¿Backend?

| Opción | Ventaja | Desventaja |
|--------|---------|------------|
| **Supabase** | Tiempo real, RLS, gratis para empezar, poco mantenimiento | Dependencia de un proveedor |
| Apps Script + Sheets | Conocido, cero costo, rápido de arrancar | No soporta concurrencia ni tiempo real; se degrada |
| Backend propio (Node + Postgres) | Control total | Mantenimiento, despliegue, seguridad a tu cargo |
| Firebase | Tiempo real maduro | Límite de lecturas diarias; modelo NoSQL incómodo para pedidos |

**Recomendación:** Supabase. Ver el cálculo en [05](05-cuotas-y-costos.md).

---

## 3. ¿Impuestos y propina?

| Decisión | Opciones | Recomendación |
|----------|----------|---------------|
| IVA | Incluido en el precio / sumado al final | **Incluido** en el precio mostrado (práctica común en restaurantes) |
| Propina | No / sugerida / obligatoria | **Sugerida** con opciones 10% / 15% / personalizada |
| Redondeo | Centavos exactos / redondear a 5 o 10 | **Centavos exactos**, con desglose visible |
| Moneda | USD / multimoneda | **USD** (`es-SV`) en la v1 |

---

## 4. ¿El cliente necesita cuenta?

| Opción | Ventaja | Desventaja |
|--------|---------|------------|
| **Anónimo con token de mesa** | Cero fricción: escanea y pide | Sin historial del cliente |
| Nombre + teléfono opcional | Permite contacto y fidelización | Un paso más, menos conversión |
| Cuenta con email | Historial y puntos | Alta fricción en la mesa |

**Recomendación:** anónimo por defecto, con nombre opcional para identificar el pedido. Nada de registro obligatorio.

---

## 5. ¿Reservas en la v1?

| Opción | Ventaja | Desventaja |
|--------|---------|------------|
| Sí, versión simple | Completa el sitio público | Más alcance y más casos borde |
| **No, en la v1** | Menos superficie, foco en la operación | El sitio público queda más básico |
| Sí, con depósito | Menos ausencias | Pagos, reembolsos, complejidad legal |

**Recomendación:** dejar la estructura de datos lista, pero construir la interfaz de reservas después del piloto operativo.

---

## 6. ¿Cobro en la v1?

| Opción | Recomendación |
|--------|---------------|
| Registrar "pagado / no pagado" sin método | **Sí, en la v1** |
| Método de pago (efectivo, tarjeta) | Fase 5 |
| Pasarela en línea | No antes de tener caja |

Sin el estado `paid` no se puede cerrar una mesa correctamente ni calcular ingresos reales. Pero cobrar de verdad (caja, arqueo, DTE) es otro proyecto.

---

## 7. ¿Impresión térmica?

**Recomendación:** no en la v1. La pantalla de cocina reemplaza al papel. La impresión agrega hardware, drivers, soporte y compatibilidad con modelos. Fase 5, y solo si un cliente la pide.

---

## 8. ¿Cómo se restringe "solo dentro del restaurante"?

| Opción | Veredicto |
|--------|-----------|
| **QR firmado por mesa + rotación** | **Recomendado** |
| WiFi del local | Complemento opcional |
| GPS | No confiable bajo techo y falsificable |
| Código que muestra el mesero | Alternativa si no se quieren QR |

**Recomendación:** QR + confirmación del mesero.

---

## 9. ¿Nombre y marca?

Falta definir:

- Nombre del producto (no del restaurante).
- Paleta y tipografía.
- Tono de comunicación.
- Dominio.

**Recomendación:** definir el nombre antes de la Fase 2, porque aparece en la PWA, el título y las notificaciones. Mientras tanto, usar "Restaurante" como marcador.

---

## 10. ¿Dónde se despliega?

| Opción | Costo | Nota |
|--------|-------|------|
| Cloudflare Pages | Gratis | Rutas SPA sin configuración extra |
| Vercel | Gratis (hobby) | Muy cómodo para React |
| GitHub Pages | Gratis | Requiere `404.html` o hash router para SPA |

**Recomendación:** Cloudflare Pages.

---

## 11. ¿Quién administra la base de datos en producción?

- **Opción A:** tú, con migraciones versionadas en el repo (`supabase/migrations`).
- **Opción B:** el dueño del restaurante, desde el panel, sin tocar SQL.

**Recomendación:** ambas. El dueño gestiona menú y personal desde el panel; los cambios de esquema solo salen del repo.

---

## 12. ¿Qué pasa con los datos si el cliente cancela el servicio?

Definir desde el contrato:

- Exportación de sus datos (CSV o JSON) a solicitud.
- Plazo de conservación tras la cancelación (por ejemplo, 90 días).
- Eliminación definitiva posterior.

---

## Plantilla para registrar decisiones

Cuando se cierre una decisión, anotarla así:

```markdown
### D-01 · Backend
- Fecha: 2026-12-14
- Decisión: Supabase
- Motivo: tiempo real nativo, RLS, costo cero inicial
- Consecuencias: dependencia del proveedor; migrable a Postgres propio
```
