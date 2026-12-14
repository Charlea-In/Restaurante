# Prototipo navegable

Demo funcional de los cinco sistemas, **sin backend y sin build**. Todo corre en el navegador con datos de ejemplo guardados en `localStorage`.

El objetivo es validar la experiencia y el flujo operativo antes de escribir la aplicación real.

## Abrir

Doble clic en `index.html`, o desde la carpeta:

```bash
python -m http.server 8099
```

y visita <http://127.0.0.1:8099/>.

También puede publicarse en GitHub Pages: el workflow `.github/workflows/pages.yml` despliega esta carpeta en cada push. Solo hay que activarlo una vez en **Settings → Pages → Source: GitHub Actions**.

## Rutas

| Ruta | Sistema |
|------|---------|
| `#/` | Sitio público con menú, horarios y reservas |
| `#/mesa/7` | Cliente pidiendo desde la mesa |
| `#/mesero` | Mesero (PIN `1234`, código `M-014`) |
| `#/cocina` | Pantalla de cocina en tema de alto contraste |
| `#/admin` | Panel del dueño |

La barra superior cambia entre sistemas y entre los temas **claro**, **oscuro** y **cocina**.

## Guion para probar el flujo completo

1. **Cliente** (`#/mesa/7`): toca un plato, elige opciones, agrega una nota y envía el pedido.
2. **Mesero** (`#/mesero`, PIN `1234`): el pedido aparece en *Por confirmar*. Ajusta cantidades, escribe una nota para cocina y confirma.
3. **Cocina** (`#/cocina`): la comanda entra en *Nuevas*. Pulsa **Empezar** y luego **Listo** en un plato: el pedido pasa a *Parcial*.
4. **Mesero**: en *Listos para recoger* aparece lo que cocina terminó. Pulsa **Servir en mesa**.
5. **Admin** (`#/admin`): revisa ventas, tiempos, pedidos activos y desactiva un plato con el interruptor (desaparece del menú del cliente al instante).

También puedes **tomar el pedido sin el cliente**: en el salón del mesero, toca una mesa libre y arma la comanda; entra directo a cocina confirmada.

## Sincronización entre pestañas

Abre el mismo prototipo en dos pestañas (por ejemplo, cocina y mesero) y verás los cambios aparecer en ambas. Se sincroniza con `BroadcastChannel` y el evento `storage`.

## Qué está simulado

- Los datos viven en el navegador; no hay servidor ni base de datos.
- El PIN se valida en el cliente: en producción se verifica en el backend.
- Los precios incluyen IVA y se calculan en centavos.
- No hay imágenes: los platos usan un bloque de color con iniciales, listo para sustituirse por fotos.
- Las reservas del sitio público se guardan y aparecen en el panel, pero no envían correo ni SMS.

## Reiniciar

El botón `↺` de la barra superior restaura los datos de ejemplo.

## Estructura

```text
prototipo/
├─ index.html   Estructura y barra de demostración
├─ styles.css   Tokens de tema, componentes y responsive
└─ app.js       Datos, estado, vistas y flujos
```

Sin dependencias, sin instalación y sin proceso de compilación.
