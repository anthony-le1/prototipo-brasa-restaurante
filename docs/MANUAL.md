# Manual de uso

Para el equipo del restaurante y para quien opera el sistema. Todo lo que ves aquí es del prototipo: datos ficticios, sin facturación electrónica y con el aviso de privacidad en borrador.

Vuelve al [README](../README.md) · Qué falta: [Estado](ESTADO.md)

## Cuentas de demostración

Contraseña de todas: `Demo12345!`. Solo existen en el entorno local con datos de ejemplo.

| Rol | Correo | Qué ve |
|---|---|---|
| Gerencia | `gerencia@brasa-demo.test` | Todo. Exige código de dos pasos (se configura al primer ingreso) |
| Anfitrión | `anfitrion@brasa-demo.test` | Reservas, avisos, plano |
| Mesero | `mesero@brasa-demo.test` | Plano, mesas y comandas, cuenta y cobro |
| Cocina | `cocina@brasa-demo.test` | Solo la pantalla de cocina (sin precios ni reservas) |

## Si eres anfitrión

1. **Reservas** (`/panel/reservas`): elige el día. Cada reserva muestra persona, mesa y estado. **Confirmar** una pendiente; **Sentar** cuando llegan (abre la mesa); **No asistió** o **Cancelar** libera la mesa. **Mover** cambia de mesa si cabe y está libre.
2. **Reserva por teléfono**: abajo, «Nueva reserva». Antes de crearla, **informa a la persona** para qué usarás su nombre y celular y marca la casilla.
3. **Avisos** (`/panel/avisos`): por cada reserva con celular hay un mensaje de confirmación. **Abrir WhatsApp** abre el chat con el texto listo; envíalo y vuelve a marcar **Ya lo envié**.
4. **Plano** (`/panel/plano`): libre ○, reservada ◐ (en la próxima hora), ocupada ●, cuenta pedida ◆.

## Si eres mesero

1. En el **Plano**, toca una mesa. **Abrir mesa** si está libre.
2. Escribe la cantidad de cada plato (y una nota si hace falta, por ejemplo «sin gluten») y **Enviar a cocina**. Un plato agotado ya no aparece.
3. Cuando cocina termina, la comanda queda «Lista»: llévala y marca **Marcar servida**.
4. **Pedir la cuenta** (la mesa cambia a ◆) y **Cobrar y cerrar la mesa** con la forma de pago. Solo cierra si todas las comandas están servidas.

## Si eres cocina

Abre **Cocina**. Verás una tarjeta por mesa con los minutos que lleva; a los 15 minutos aparece «Retrasada». Filtra por **partida** (Parrilla, Pastelería…). Marca **Listo** cada plato; cuando todos lo están, la comanda pasa a «Lista para servir». La pantalla se actualiza sola cada 3 segundos; si se cae la red avisa «Sin conexión».

## Si eres gerencia

- **Carta**: cambia nombre, precio o alérgenos, marca un plato **Agotado** (sale de la web al instante) o retíralo.
- **Recetas y costos**: abre un plato para ver su receta; el costo y el margen salen de ella. Con receta, al cobrar una mesa baja el stock y un plato que ya no alcanza se marca agotado solo.
- **Insumos**: costo, mínimo, compras y ajustes de stock. «◆ Bajo» avisa cuando llega al mínimo.
- **Usuarios**: invita por correo, cambia el rol o desactiva. No puedes cambiar tu propio rol.
- **Anular una comanda**: desde la mesa, solo si cocina aún no la empezó, con motivo.

## Para quien opera el sistema

| Tarea | Cómo |
|---|---|
| Levantar todo en local | `npx supabase start` y `npm run dev` (http://localhost:3003) |
| Recrear la base con datos de ejemplo | `npx supabase db reset` |
| Pruebas de permisos y reglas | `npm run test:bd` |
| Respaldo | `bash scripts/respaldo.sh respaldar` guarda en `respaldos/` (no se sube a Git) |
| Probar que un respaldo se restaura | `bash scripts/respaldo.sh probar` |
| Retención | Tareas diarias de la base: anonimizar reservas de más de 12 meses y purgar contadores y bloqueos viejos |

**Producción, antes de la primera venta:** SMTP propio, `SITIO_URL` y `NEGOCIO_SLUG` reales, `SUPABASE_SERVICE_ROLE_KEY` solo en los secretos del servidor, respaldo diario cifrado guardado fuera de Supabase y la lista de [Cumplimiento §9](CUMPLIMIENTO.md).
