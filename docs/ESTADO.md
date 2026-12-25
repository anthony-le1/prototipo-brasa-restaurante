# Estado de Brasa

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** S2 · Sitio y carta, hecha y por revisar por Anthony (S1 ya está commiteada) (ver el plan en el [README](../README.md#plan-de-construcción))

## Hecho ✅

**S0 · Cimientos**

- Decisiones D-01 a D-14 aprobadas por Anthony el 2026-12-24 (`docs/DECISIONES.md`).
- Prototipo visual en `docs/prototipo/` (referencia de diseño; se abre con `python -m http.server`).
- Proyecto Next.js 16 (App Router, TypeScript, Tailwind 4); variables de color del README en `src/app/globals.css`; tipografías con `next/font`.
- Cabeceras de seguridad en `next.config.ts` y CSP con nonce en `src/proxy.ts`.
- Supabase local con puertos propios (API :55221, Studio :55223, correo de prueba :55224).
- Migración base `20261224000000_s0_base.sql`: 8 tablas con RLS, `mi_negocio()/mi_rol()`, `registrar_auditoria()`, `consumir_cuota()`, catálogo de 8 módulos.
- CI en `.github/workflows/ci.yml`: lint, Prettier, build, `npm audit` y pruebas de la base.

**S1 · Acceso** (migración `20261224010000_s1_acceso.sql`)

- **Dos pasos:** `mi_negocio()` y `mi_rol()` devuelven `null` a `gerencia` si la sesión no es `aal2`. Activación con QR y verificación con TOTP.
- **Bloqueo:** 3 intentos fallidos bloquean 15 minutos, también contra la API directa (Auth Hook en la base). Mismo mensaje para cualquier fallo.
- **Sin registro público** (`enable_signup = false`). Contraseña de 10 a 72 caracteres con letras y números.
- **Invitaciones:** `invitar_usuario()` + disparador en `auth.users` que crea el perfil. La clave de servicio solo envía el correo (`src/lib/supabase/admin.ts`).
- **Gestión de usuarios** (`/panel/usuarios`, solo gerencia): invitar, cambiar rol, activar y desactivar. No se puede cambiar el propio rol ni desactivarse.
- **Recuperación de contraseña:** enlace con un clic de confirmación (los antivirus no lo consumen). Si la cuenta tiene dos pasos, pide el código antes de cambiarla. Cierra las demás sesiones al cambiarla.
- **Auditoría intocable:** disparador que impide `update`, `delete` y `truncate`. Registra invitación, perfil creado, rol, activación, bloqueo, contraseña cambiada y dos pasos activados o quitados. El detalle guarda el rol, nunca correos ni nombres.
- Tres capas de sesión: `src/proxy.ts`, `src/lib/auth/sesion.ts` (layout del panel) y RLS.
- Pantallas: `/panel/acceso`, `/recuperar`, `/confirmar`, `/nueva-contrasena`, `/dos-pasos`, `/dos-pasos/activar`, `/panel`, `/panel/usuarios`. Componentes shadcn: button, input, label.
- Pruebas: `supabase/tests/acceso.sql` (nuevo) y `seguridad.sql` (la gerencia de prueba ya usa `aal2`). Verificado a mano en navegador: login, activar dos pasos, invitar, aceptar invitación, rol sin permiso y recuperación con dos pasos.

**S2 · Sitio y carta** (migración `20261224020000_s2_carta.sql`)

- Tablas `partidas`, `categorias_carta`, `platos` (14 alérgenos en lista cerrada, imagen opcional) y `horario_atencion`, con RLS y llaves compuestas con `negocio_id`. Cocina no lee platos (no ve precios).
- Vistas públicas `web_negocio`, `web_carta` y `web_horario`: lo único que lee el sitio. Un plato agotado, retirado o de un negocio sin el módulo `carta` **desaparece de la web al instante**.
- Funciones `guardar_plato()` y `cambiar_disponibilidad_plato()` (solo gerencia, con auditoría; el cambio de precio guarda el valor anterior y el nuevo).
- Sitio público en `/` (`src/app/(sitio)/`): portada con la frase y la foto del prototipo, carta agrupada por categoría con precio y alérgenos, horario, reserva por WhatsApp y pie de página. Datos desde la base con la clave anónima (`src/lib/supabase/publico.ts`).
- Panel `/panel/carta` (gerencia): interruptor Agotado/Disponible, edición de nombre, precio y alérgenos, retirar un plato y crear uno nuevo.
- Seed: la carta del prototipo (8 platos; el ceviche viene agotado a propósito) y el horario martes a domingo.
- Pruebas: `supabase/tests/carta.sql` (la web solo ve lo disponible, módulo contratado, roles, aislamiento entre negocios y auditoría de precios). Verificado en navegador: agotar un plato lo quita de la web y editar un precio lo cambia.

**S3 · Reservas y salón**

- Tablas `zonas`, `mesas` y `reservas` con RLS. La regla principal vive en la base: una restricción de exclusión (`btree_gist`) impide que **la misma mesa se reserve dos veces en horarios que se cruzan**; probado con cruce, horario contiguo, cancelación y reserva simultánea.
- Duración del turno (90 min), limpieza (15), anticipación mínima (60) y días máximos (60) son columnas de `negocios` (supuestos, ver D-18).
- Reserva web en `/reservar`: día y personas → horas libres → nombre, celular, nota opcional y casilla de consentimiento sin marcar (más un campo trampa). Funciones solo para `service_role`; el negocio sale del servidor (`NEGOCIO_SLUG`). Límite de 5 solicitudes por hora por persona (código irreversible de la IP) y 60 por negocio. Guarda el consentimiento (`atender_reserva`, canal web, versión del aviso).
- `/reserva/[token]`: estado y cancelación con un enlace secreto; no muestra celular ni nota y vence un día después del turno.
- `/privacidad`: aviso **borrador** (versión `borrador-2026-12`), pendiente de abogado.
- Panel `/panel/reservas` (anfitrión y gerencia): lista por día, confirmar, sentar, no asistió, cancelar, mover de mesa y crear reserva telefónica (exige marcar que se informó el aviso). Las transiciones de estado se validan en la base.
- Panel `/panel/plano` (anfitrión, mesero y gerencia): mesas por zona con estado libre, reservada (próxima hora) u ocupada con glifo y texto, **sin nombres ni celulares**.
- La nota de una reserva (puede ser una alergia: dato de salud) se borra sola al terminar o cancelar. `anonimizar_reservas_antiguas()` existe para programarla con pg_cron en S7.
- Seed: zonas Salón y Terraza, 12 mesas, 5 reservas de ejemplo, y usuarios de demostración `anfitrion@`, `mesero@` y `cocina@brasa-demo.test` (clave `Demo12345!`).
- Pruebas: `supabase/tests/reservas.sql`. Verificado en navegador: la reserva web sin consentimiento se rechaza conservando lo escrito, una con consentimiento crea la reserva y su auditoría, y cancelar desde el enlace libera la mesa.

**S4 · Comandas y cocina**

- Tablas `servicios_mesa` (una sola mesa abierta a la vez, por índice único), `comandas`, `comanda_items` y `comanda_precios`, con RLS de solo lectura; todo cambio pasa por funciones.
- Funciones: `abrir_mesa` (también sienta una reserva confirmada), `enviar_comanda` (valida que el plato esté activo y disponible, copia nombre, partida y **precio de la carta en ese momento**), `marcar_listo` (la comanda queda lista cuando todos sus platos lo están), `marcar_servida`, `anular_comanda` (solo gerencia, con motivo, solo si cocina aún no empezó) y `pantalla_cocina`.
- **Cocina no ve precios ni reservas ni la carta**: el precio vive en `comanda_precios`, que solo leen mesero y gerencia, y la pantalla sale de `pantalla_cocina()`.
- Las notas de los platos (pueden ser alergias) se borran al cerrar el servicio de la mesa.
- `plano_salon()` marca ocupada una mesa con servicio abierto.
- Panel: `/panel/mesa/[id]` (abrir mesa, pedir, ver comandas con subtotal, marcar servida, anular) y `/panel/cocina` (tarjetas por mesa con minutos, filtro por partida, borde y texto «Retrasada» a los 15 minutos, aviso sin conexión). Desde el plano se toca una mesa para atenderla.
- Pruebas: `supabase/tests/comandas.sql` (plato agotado rechazado, precio congelado, cocina sin precios, roles, anulación auditada, aislamiento y borrado de notas). Verificado en navegador: mesero abre M5 y envía 2 platos; cocina los ve con su nota, filtra por partida, marca listo y la comanda pasa a lista.

**S5 · Cuenta, recetas e insumos y cierre de mesa**

- Tablas `insumos`, `recetas`, `movimientos_insumo` (libro que no se edita ni se borra) y `pagos_mesa`; solo gerencia lee costos, insumos y cobros.
- **El costo del plato sale de la receta** (`costeo_platos`): cambia el costo de un insumo o la cantidad de la receta y el costo y el margen se recalculan. Probado en `supabase/tests/cuenta.sql`.
- `cuenta_servicio` (subtotal + IVA, tomando los precios congelados de la comanda), `pedir_cuenta` (el plano muestra «Cuenta pedida») y `cerrar_mesa`: exige comandas servidas, registra el pago (efectivo, tarjeta o transferencia), cierra el servicio y la reserva, **descuenta los insumos** según la receta y **marca agotado** el plato que ya no alcanza para una porción (auditado como `plato_agotado_auto`).
- Panel: la mesa muestra subtotal, IVA y total, y cobra y cierra; `/panel/recetas` (costo, margen, porciones posibles y editor de ingredientes) y `/panel/insumos` (stock, mínimo con aviso, compras y ajustes). Seed con 10 insumos y 10 líneas de receta ficticias.
- Verificado en navegador: cobro rechazado con comanda sin servir; con todo servido, $42,00 + IVA $6,30 = $48,30; el stock bajó 220 g de lomo, 6 higos y 120 g de queso, y quedaron los movimientos.

**S6 · Avisos de reserva (parcial: sin agente ni envío automático)**

- Tabla `avisos`: cada reserva con celular deja un aviso de confirmación pendiente (disparador); si la reserva se cancela, se sienta o termina, el aviso pendiente se descarta. El texto no se guarda: se arma al mostrarlo, para no duplicar datos personales.
- `marcar_aviso` (anfitrión y gerencia, con auditoría) y `/panel/avisos`: lista de pendientes con el mensaje listo y el botón «Abrir WhatsApp» (enlace `wa.me` con el texto y el enlace para ver o cancelar la reserva); luego «Ya lo envié» o «Descartar». No pasa por ningún proveedor: lo envía una persona desde su WhatsApp.
- Pruebas: `supabase/tests/avisos.sql` (con y sin celular, cancelar descarta, roles y aislamiento). Verificado en navegador con las reservas de ejemplo.
- **No se construyó el agente de WhatsApp con la API de Meta ni el envío automático**: exigen una cuenta de Meta Business a nombre del restaurante, número, plantillas aprobadas y, si hay IA, autorización escrita y evaluación (regla 7 y `docs/IA.md`). La cola `avisos` está lista para que un worker la consuma después. El prototipo `agente/` sigue aparte.

**S7 · Cierre (parcial)**

- **Retención automática** con `pg_cron`: cada día se anonimizan las reservas de más de 12 meses (nombre, celular y nota; quedan fecha, personas y estado) y se purgan los contadores de límite (7 días) y los bloqueos de acceso viejos (30 días). Prueba: `supabase/tests/retencion.sql`.
- **Respaldo y restauración**: `scripts/respaldo.sh` (`respaldar` y `probar`). Verificado: el respaldo se restaura en una base nueva y coincide en las 16 tablas de negocio.
- **Permisos contra la API real con la clave pública**: todas las tablas y funciones privadas responden 401 o 404; solo las vistas `web_*` responden 200.
- **Cabeceras de seguridad** comprobadas en el servidor de producción: CSP con nonce, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y `frame-ancestors 'none'`.
- Manual de uso por rol y para quien opera: `docs/MANUAL.md`.

## En curso 🔄

- Confirmar la CI en verde en GitHub después del primer push (nada está subido a GitHub todavía).

## Pendiente o por decidir

- **S2:** la entrada con video de fuego, la salsa animada y el recorrido por actos del prototipo no se portaron; son la «firma» del diseño y se hacen al pulir la presentación. Falta la captura del sitio para el README. Las fotos siguen sin licencia confirmada. El panel no sube fotos de platos (la columna `imagen` acepta solo rutas de `/public/img`). No hay panel para categorías, partidas ni horario: se cargan por seed.

- **S3:** falta la confirmación por WhatsApp o correo (S6); hoy el estado se ve en el enlace. No hay edición del plano ni de mesas desde el panel (seed). El cálculo de horas usa el huso `-05:00` fijo en el panel. Sin captura del plano ni del formulario para el README. Sin pg_cron para anonimizar (S7).
- **S4:** la pantalla de cocina se actualiza cada 3 s (no Realtime: D-19); la meta de «menos de 1 segundo» se mide al conectar Realtime o con un canal propio. «Probar sin conexión» queda como aviso, sin cola local. La cocina no se limita por partida de usuario. Sin captura de cocina ni mesa para el README. Falta el cobro (S5): el subtotal no incluye impuestos ni propina.
- **S5:** IVA 15 % y sin propina ni servicio (D-20, supuesto). Un cobro por mesa (sin pagos mixtos ni anulación de cobro ni cuentas divididas). El stock puede quedar negativo. Reponer stock no vuelve a poner disponible un plato agotado automáticamente: lo hace gerencia desde Carta. Sin factura electrónica (fuera de la versión 1). Sin captura de insumos, recetas ni cuenta para el README.
- **S6:** falta el agente de WhatsApp, el envío automático y el recordatorio previo a la visita; dependen de la cuenta de Meta y de la decisión sobre IA. Falta la cancelación por mensaje: hoy se cancela desde el enlace de la reserva. El enlace del aviso usa `SITIO_URL`.
- **S7:** faltan OWASP ZAP, una revisión de accesibilidad con herramienta (lector de pantalla y axe), cifrar y guardar el respaldo fuera de Supabase con retención de 30 días, la prueba de carga de la comanda en menos de 1 segundo, y pruebas de navegador automatizadas. La IP de la auditoría no se guarda (no hay columna), así que el plazo de 90 días no aplica hoy.
- **D-15 a D-21** esperan tu aprobación (`docs/DECISIONES.md`).
- **Captura de la pantalla de acceso** para el README (regla de cambio visual): falta.
- **Intentos de código TOTP:** solo los limita Auth (30 verificaciones cada 5 minutos por IP). Un hook `mfa_verification_attempt` los bloquearía como a la contraseña.
- **Primera activación de dos pasos:** quien sepa la contraseña de una gerencia aún sin dos pasos podría activarlos antes que ella. Se reduce al hacerlo justo después de aceptar la invitación.
- **Invitación perdida:** no hay «reenviar». Se usa «Olvidé mi contraseña» (a probar con una cuenta aún sin confirmar).
- **Duración de sesión** (`sessions.timebox` e `inactivity_timeout`): sin definir. Depende del turno del restaurante y del plan de Supabase.
- **`contrasena_cambiada` aparece dos veces al aceptar una invitación:** Auth escribe la contraseña dos veces. Es inofensivo, pero ensucia la bitácora.
- Producción: SMTP propio (Resend), `site_url` real y `SUPABASE_SERVICE_ROLE_KEY` en los secretos de Vercel.

## Siguiente ⏭️

- Cerrar lo pendiente de S7 y decidir con Anthony: aprobar D-15 a D-21, el agente de WhatsApp (cuenta de Meta e IA), la licencia de las fotos y el aviso de privacidad con abogado.
- Antes de S2: responder las preguntas para el primer cliente de `docs/DECISIONES.md`.
