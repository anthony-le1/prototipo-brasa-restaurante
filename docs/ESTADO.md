# Estado de Brasa

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** S1 · Acceso, hecha y por revisar por Anthony (ver el plan en el [README](../README.md#plan-de-construcción))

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

## En curso 🔄

- Confirmar la CI en verde en GitHub después del primer push (nada de S0 ni S1 está subido: el trabajo queda sin commit hasta que Anthony lo pida).

## Pendiente o por decidir

- **D-15, D-16 y D-17** esperan tu aprobación (`docs/DECISIONES.md`).
- **Captura de la pantalla de acceso** para el README (regla de cambio visual): falta.
- **Intentos de código TOTP:** solo los limita Auth (30 verificaciones cada 5 minutos por IP). Un hook `mfa_verification_attempt` los bloquearía como a la contraseña.
- **Primera activación de dos pasos:** quien sepa la contraseña de una gerencia aún sin dos pasos podría activarlos antes que ella. Se reduce al hacerlo justo después de aceptar la invitación.
- **Invitación perdida:** no hay «reenviar». Se usa «Olvidé mi contraseña» (a probar con una cuenta aún sin confirmar).
- **Duración de sesión** (`sessions.timebox` e `inactivity_timeout`): sin definir. Depende del turno del restaurante y del plan de Supabase.
- **`contrasena_cambiada` aparece dos veces al aceptar una invitación:** Auth escribe la contraseña dos veces. Es inofensivo, pero ensucia la bitácora.
- Producción: SMTP propio (Resend), `site_url` real y `SUPABASE_SERVICE_ROLE_KEY` en los secretos de Vercel.

## Siguiente ⏭️

- **S2 · Sitio y carta**, cuando Anthony lo pida.
- Antes de S2: responder las preguntas para el primer cliente de `docs/DECISIONES.md`.
