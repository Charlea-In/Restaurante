# 05 · Cuotas, tiempo real y costos

## La pregunta concreta

> "Google Scripts se acabaría en medio turno. ¿20,000 consultas diarias alcanzan con el plan gratis o hay que pagar más?"

Respuesta corta: **el límite que te preocupa no es el que te va a afectar, y el que sí te va a afectar no se arregla pagando.**

Hay tres cosas distintas que se están mezclando:

1. Las 20,000 llamadas de `UrlFetchApp` al día.
2. Las peticiones HTTP que recibe una Web App (`doGet` / `doPost`).
3. Los accesos a Google Sheets y la concurrencia de ejecuciones.

Solo la primera tiene un límite diario de 20,000, y **no cuenta las visitas a tu Web App**. Las peticiones entrantes no consumen esa cuota. Lo que sí limita una Web App es otra cosa: **30 ejecuciones simultáneas por usuario** y **6 minutos por ejecución**.

---

## Cuotas reales de Apps Script (cuenta gratuita)

| Recurso | Límite gratuito | ¿Aplica a un restaurante? |
|---------|-----------------|---------------------------|
| Llamadas `UrlFetchApp` | 20,000 / día | Solo si tu script llama a servicios externos. **No** cuenta `doGet`. |
| Ejecuciones simultáneas por usuario | **30** | **Sí. Es el cuello de botella real.** |
| Duración por ejecución | 6 min | No, cada petición tarda menos. |
| Runtime de triggers | 90 min / día | Solo si usas triggers programados. |
| Tasa de invocaciones por segundo | Límite no publicado ("too many times per second") | Sí, en hora pico. |
| Google Workspace | 100,000 `UrlFetch` / día, 6 h de triggers | Pagando Workspace (~$7/usuario/mes). |

Con Workspace subes las llamadas salientes, pero **sigues con 30 ejecuciones simultáneas**. Ese es el problema estructural: no se resuelve con dinero, se resuelve cambiando de arquitectura.

### El problema de Sheets, no de las cuotas

Cada petición a una Web App que lee Google Sheets hace algo así:

```text
doGet → abrir hoja → leer 6 pestañas → filtrar filas → armar JSON → responder
```

Eso tarda entre 0.5 y 2 segundos. Si además escribe, `LockService` obliga a esperar turno: dos meseros confirmando a la vez se serializan. En un restaurante eso significa que en la hora pico las comandas **aparecen tarde**, no que el servidor diga "cuota excedida". El síntoma es peor: se siente lento y el personal pierde confianza.

Y hay un segundo muro: una hoja de cálculo se vuelve lenta pasadas unas 5,000–10,000 filas. Un restaurante con 300 pedidos al día supera eso en un mes.

---

## Cálculo: ¿cuántas consultas genera este sistema?

Supuestos: turno de 12 horas (comida + cena), 6 dispositivos de personal (1 admin, 1 cocina, 4 meseros), 20 mesas activas.

### Sondeo cada N segundos, por dispositivo

| Intervalo | Peticiones por dispositivo/día | 6 dispositivos/día | ¿Aguanta Apps Script? |
|-----------|-------------------------------|--------------------|------------------------|
| 2 s | 21,600 | 129,600 | No |
| 5 s | 8,640 | 51,840 | No en la práctica |
| 10 s | 4,320 | 25,920 | Muy justo |
| 15 s | 2,880 | 17,280 | Técnicamente sí, con latencia |
| 20 s | 2,160 | 12,960 | Sí, pero se siente lento |
| 30 s | 1,440 | 8,640 | Sí, sin tiempo real |
| 60 s | 720 | 4,320 | Sí, pero inservible para cocina |

Ahora suma los celulares de los clientes. 20 mesas activas consultando cada 30 segundos durante 4 horas:

```text
20 mesas × 4 h × 120 consultas/h = 9,600 peticiones/día
```

**Total realista con sondeo de 15 s en personal y 30 s en clientes: ~27,000 peticiones/día.**

Aquí está el matiz importante: esas 27,000 **no consumen las 20,000 de `UrlFetch`**, porque son entrantes. Pero sí consumen ejecuciones, y cada una toca Sheets. En la práctica, Apps Script empieza a fallar por concurrencia y por tasa antes de que alguien vea un error de cuota diaria.

### Comparación con tiempo real

| Estrategia | Peticiones/día | Latencia | Carga en la base |
|-----------|----------------|----------|------------------|
| Sondeo 2 s | 129,600 | Baja | Altísima, insostenible |
| Sondeo 15 s | 17,280 | Media | Alta |
| **WebSocket + respaldo 45 s** | **~1,400 de respaldo + ~11,000 eventos** | **Inmediata (<1 s)** | **Baja** |

En tiempo real, la mayoría del tráfico son **eventos de cambio**, no consultas. Ese es el cambio de modelo que hace viable el sistema.

---

## Veredicto sobre Apps Script

| Escenario | ¿Funciona? |
|-----------|------------|
| Demo / validación con un restaurante | Sí, con sondeo de 20–30 s |
| Un restaurante pequeño, un turno, 4 meseros | Sí, con mucho cuidado y aceptando latencia |
| Restaurante concurrido en hora pico | Riesgoso: colas, comandas tardías |
| Varios restaurantes | No |
| Facturación, caja, reportes históricos | No: la hoja se degrada |

### Si de todas formas quieres Apps Script

Reglas mínimas para que no se caiga:

1. **Nada de tiempo real.** Sondeo de 20 s en personal, y **cero sondeo** en el celular del cliente (el estado se actualiza al recargar o cada 60 s).
2. **Delta, no snapshot.** La respuesta incluye solo pedidos con `updated_at` mayor al último visto.
3. **`CacheService`** para el menú (se lee mucho y cambia poco). El menú no debería tocar Sheets en cada petición.
4. **Una sola pestaña de pedidos activos.** Los pedidos cerrados se mueven a una hoja de archivo.
5. **`LockService` solo en escrituras**, con tiempo de espera corto y respuesta clara si falla.
6. **Pestaña por dispositivo visible.** Con `visibilitychange`, dejar de sondear si la tablet está bloqueada.
7. **Nunca** leer la hoja completa; usar rangos y filtros por fecha.

Aun así, el día que el restaurante crezca vas a reescribir el backend. Por eso la recomendación es no empezar ahí.

---

## La alternativa recomendada: Supabase

### Límites del plan gratuito (verificados)

| Recurso | Gratis | Pro ($25/mes) |
|---------|--------|---------------|
| Peticiones a la API | **Ilimitadas** | Ilimitadas |
| Base de datos | 500 MB | 8 GB |
| Mensajes de tiempo real | **2,000,000 / mes** | 5,000,000 / mes |
| Conexiones de tiempo real simultáneas | 200 | 500 |
| Egress | 5 GB | 250 GB |
| Usuarios activos | 50,000 / mes | 100,000 / mes |
| Almacenamiento de archivos | 1 GB | 100 GB |
| Pausa por inactividad | Sí, tras 1 semana | No |

"Peticiones ilimitadas" resuelve de raíz la preocupación original.

### Cálculo para un restaurante

**Mensajes de tiempo real**

```text
300 pedidos/día × 6 eventos por pedido = 1,800 eventos/día
1,800 eventos × 6 pantallas suscritas = 10,800 mensajes/día
10,800 × 30 días = 324,000 mensajes/mes
```

Eso es el **16% del plan gratuito**. Incluso un restaurante tres veces más ocupado se queda dentro.

**Base de datos**

```text
Pedido promedio: cabecera 1.5 KB + 4 platos × 0.4 KB + 6 eventos × 0.5 KB ≈ 6 KB
300 pedidos/día × 6 KB = 1.8 MB/día
1.8 MB × 30 = 54 MB/mes
```

Con 500 MB hay espacio para **9–10 meses** de operación. Al año conviene archivar pedidos cerrados (mover a una tabla de histórico o exportar a un archivo) para liberar espacio. Eso es sano incluso en el plan Pro.

**Conexiones simultáneas**

Un restaurante necesita 10–15 como máximo (6 dispositivos + clientes). El límite es 200.

**Egress**

El sitio estático vive en Cloudflare Pages, no en Supabase. Las respuestas de API son JSON pequeños. Con tiempo real, el volumen es de megabytes al mes, no gigabytes.

### Cuándo tendrías que pagar

| Situación | Plan |
|-----------|------|
| 1 restaurante, operación normal | Gratis |
| 5–10 restaurantes | Gratis o Pro, según volumen |
| 20+ restaurantes o >500 MB de historial | Pro: $25/mes |
| Cadena con varias sucursales y reportes pesados | Pro + compute adicional |

**Costo real por restaurante en la etapa inicial: $0 a $2 al mes.** El plan Pro de $25 cubre decenas de locales pequeños antes de necesitar más.

### Advertencia sobre la pausa

El plan gratuito pausa el proyecto tras **una semana sin actividad**. Un restaurante en operación nunca se pausa. Pero un proyecto de demostración sí: si lo usas para vender, mantenlo activo con una visita programada o pásalo a Pro cuando tengas clientes reales.

---

## Otras opciones evaluadas

| Opción | Gratis | Tiempo real | Veredicto |
|--------|--------|-------------|-----------|
| **Supabase** | Consultas ilimitadas, 2M mensajes RT | ✅ WebSocket nativo | **Recomendada** |
| Firebase Firestore | 50k lecturas/día, 20k escrituras/día | ✅ | El límite de lecturas se agota con 6 pantallas sincronizadas |
| Cloudflare Workers + D1 | 100k peticiones/día | Durable Objects (más trabajo) | Buena si quieres control total y cero dependencias |
| PocketBase autoalojado | Gratis | ✅ | Requiere un servidor propio y respaldos |
| Apps Script + Sheets | "Gratis" | ❌ | Solo para demo o un local muy pequeño |
| VPS propio (Railway, Fly) | ~$5/mes | ✅ | Más control, más mantenimiento |

---

## Presupuesto de infraestructura

| Concepto | Costo |
|----------|-------|
| Dominio `.com` | $10–15 / año |
| Hosting del frontend (Cloudflare Pages / Vercel) | $0 |
| Supabase | $0 (o $25/mes al escalar) |
| Correo transaccional (reservas) | $0 hasta 3,000/mes |
| CDN de imágenes (futuro) | incluido en Supabase |
| **Total operando 1 restaurante** | **~$1 / mes** |

Con un solo cliente de $25/mes ya se cubre la infraestructura de todo el año.

---

## Objetivos de rendimiento

| Métrica | Objetivo |
|---------|----------|
| Confirmar pedido → aparece en cocina | < 2 s |
| Cocina marca listo → aviso en mesero | < 2 s |
| Carga inicial del menú (4G) | < 2 s |
| Carga de la pantalla de cocina | < 1.5 s |
| Peticiones por pedido | < 15 |
| Peso del bundle inicial | < 250 KB gzip |

Si el sistema cumple esto, la percepción es "instantáneo" y el personal lo adopta.
