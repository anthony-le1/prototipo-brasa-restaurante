# Decisiones de Brasa

Son **propuestas** hasta que Anthony las confirme. Al aprobar una, cambia su estado a «Aprobada» y anota la fecha. Vuelve al [README](../README.md).

| # | Decisión | Motivo | Estado |
|---|---|---|---|
| D-01 | Next.js + TypeScript para el sitio y el panel | Es el stack de GymOS: SEO, vista previa al compartir y un solo lenguaje | Aprobada 2026-12-24 |
| D-02 | Supabase sin backend propio | Autenticación, permisos, archivos y funciones en un mismo servicio | Aprobada 2026-12-24 |
| D-03 | `negocio_id` en todas las tablas desde el inicio | Añadirlo después obliga a migrar todo | Aprobada 2026-12-24 |
| D-04 | Las reglas críticas viven en PostgreSQL | Una validación solo en pantalla se puede saltar | Aprobada 2026-12-24 |
| D-05 | Agente de WhatsApp con menú y palabras clave | Predecible y de bajo costo; la IA se evalúa después | Aprobada 2026-12-24 |
| D-06 | Desarrollo en local; nube solo al mostrar o vender | El plan gratuito de Supabase permite 2 proyectos activos | Aprobada 2026-12-24 |
| D-07 | La cocina recibe por Realtime y puede recargar el estado completo | Si se pierde un evento, la pantalla se corrige sola | Aprobada 2026-12-24 |
| D-08 | Sin facturación electrónica en la versión 1 | El sistema entrega el detalle y el restaurante factura con su herramienta actual | Aprobada 2026-12-24 |
| D-09 | La IA queda apagada; se activa por escrito y con evaluación de impacto | Lo exige la norma ecuatoriana de IA de 2026 | Aprobada 2026-12-24 |
| D-10 | El modelo propone y el servidor ejecuta | Un mensaje malicioso no puede cambiar permisos ni datos | Aprobada 2026-12-24 |
| D-11 | Respaldo cifrado de 30 días fuera de Supabase | Las copias de Supabase no incluyen los archivos | Aprobada 2026-12-24 |
| D-12 | La gran escala se calcula antes de aceptar datos reales | Puede obligar a tener delegado y auditoría | Aprobada 2026-12-24 |
| D-13 | Si hay panel, el negocio es responsable y la empresa de Anthony, encargada | Cada parte sabe qué debe cumplir | Aprobada 2026-12-24 |
| D-14 | Vender por niveles: web, web con agente o sistema con panel | No todos los clientes necesitan el panel; el contrato y las obligaciones cambian con cada nivel | Aprobada 2026-12-24 |
| D-15 | Dos pasos (TOTP) obligatorios solo para `gerencia`; el resto entra con contraseña | El README pide dos pasos para los roles con acceso amplio. Es una sola función SQL (`rol_exige_dos_pasos`), así que ampliarlo es un cambio de una línea | **Propuesta** (S1) |
| D-16 | El bloqueo de 3 intentos vive en la base (Auth Hook `password_verification_attempt`) | La clave pública permite llamar a la API sin pasar por la pantalla; un bloqueo solo en la interfaz se salta | **Propuesta** (S1) |
| D-17 | Sin registro público: las cuentas nacen de una invitación de gerencia, y un disparador crea el perfil | Evita que el servidor escriba perfiles con la clave de servicio; la clave solo envía el correo | **Propuesta** (S1) |
| D-18 | Turno de 90 min, limpieza de 15, anticipación mínima de 60 y reserva hasta 60 días antes; la mesa se asigna sola (la más ajustada libre) | Son supuestos para poder mostrar el flujo; cada restaurante los cambia en `negocios`. Hay que confirmarlos con el primer cliente | **Propuesta** (S3) |
| D-19 | La cocina se actualiza por consultas cada 3 s en vez de Realtime | La sesión vive en cookies HttpOnly: darle el token al navegador para Realtime lo expondría a cualquier script. Las tablas ya están en la publicación de Realtime para cambiarlo después, con un canal propio o un token de vida corta | **Propuesta** (S4) |
| D-20 | Los precios de la carta no incluyen IVA: se suma el 15 % al cobrar (`negocios.iva_pct`), sin propina ni cargo por servicio; un solo cobro por mesa | Son supuestos para mostrar el flujo. La tasa, el servicio y los pagos divididos dependen del restaurante y del contador; no es facturación electrónica | **Propuesta** (S5) |
| D-21 | Los avisos de reserva se envían a mano con un enlace de WhatsApp desde una cola, sin la API de Meta | Evita un proveedor nuevo y sus obligaciones hasta que el restaurante tenga su cuenta y decida sobre la IA. La cola permite automatizarlo después sin cambiar la base | **Propuesta** (S6) |

## Preguntas para el primer cliente

Las respuestas pueden cambiar tablas o fases, así que conviene tenerlas antes de la S2.

- [ ] ¿Cuánto dura un turno por mesa y cuánto toma limpiarla?
- [ ] ¿Ya tienen punto de venta o impresora de cocina que deba mantenerse?
- [ ] ¿Qué tan estable es el internet del local?
- [ ] ¿Cobran servicio del 10 %? ¿Cómo lo muestran en la carta?
- [ ] ¿Quién emite hoy las facturas electrónicas?

## Pendientes generales

- [ ] Confirmar o reemplazar las fotos del prototipo sin licencia comprobada.
- [ ] Definir el nombre comercial y revisar que no esté registrado.
- [ ] Contrato y anticipo antes de cargar datos reales.
