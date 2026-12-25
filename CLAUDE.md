# CLAUDE.md — Brasa

Instrucciones para cualquier IA o persona que trabaje en este repositorio. Léelas antes de empezar.

## Estado

**S0 a S5 hechas; S6 y S7 parciales** (2026-12-24 y 25), por pedido de Anthony. Lee primero `docs/ESTADO.md`: dice qué existe y qué falta. Falta el agente de WhatsApp (necesita cuenta de Meta y decisión sobre IA, ver `docs/IA.md`), y las decisiones D-15 a D-21 esperan su aprobación. El alcance comercial asumido es el nivel 3, sistema con panel (ver `docs/CUMPLIMIENTO.md`). No cargues datos reales de personas en este repositorio. El prototipo visual está en `docs/prototipo/` y es la referencia de diseño; `docs/MANUAL.md` explica el uso por rol.

## Qué leer

| Si la tarea toca… | Lee antes |
|---|---|
| Diseño, colores o animaciones | `README.md`, sección Diseño |
| Base de datos | `docs/BASE-DE-DATOS.md` y `docs/SEGURIDAD.md` |
| Datos de personas, formularios o avisos | `docs/CUMPLIMIENTO.md` |
| El agente de WhatsApp o un modelo de IA | `docs/IA.md` |
| Una decisión ya tomada | `docs/DECISIONES.md` |

## Reglas que no se rompen

1. **Cada negocio ve solo lo suyo.** `negocio_id` y RLS en toda tabla. El valor sale de la sesión con `mi_negocio()`, nunca de un dato enviado por el navegador, el chat o un modelo.
2. **Secretos fuera del código, del navegador y de las tablas.** Se guardan en los secretos del servidor o en Supabase Vault.
3. **Nada de datos personales en `console.log`,** errores, analítica ni mensajes de commit. Se registran identificadores.
4. **La auditoría no se edita ni se borra.**
5. **No se agrega un dato personal nuevo** sin anotarlo en `docs/CUMPLIMIENTO.md` con su motivo y su plazo.
6. **No se agrega un proveedor, SDK o modelo** sin anotarlo en la tabla de proveedores.
7. **La IA está apagada por defecto.** No decide, no escribe SQL y no elige de qué negocio son los datos.
8. **No se afirma que el sistema «cumple la ley»** en textos comerciales. Eso lo confirma un abogado.

## Comandos

```bash
npm run dev                          # Next.js en http://localhost:3003
npx supabase start                   # Supabase local (Docker); API en :55221
npx supabase migration new <nombre>  # migración nueva; nunca edites una ya aplicada
npx supabase db reset                # recrea la base con migraciones y seed
npm run tipos:bd                     # regenera src/types/database.ts (no se edita a mano)
npm run test:bd                      # pruebas de permisos y RLS
npm run lint && npm run format:check && npm run build
```

## Al terminar

- Actualiza `docs/ESTADO.md`: qué quedó hecho, archivos o tablas nuevas y qué sigue.
- Cambio visual: actualiza la captura y el registro de cambios de diseño del README.
- Decisión nueva: anótala en `docs/DECISIONES.md`.
- Tabla nueva: agrega su política RLS y su prueba en el mismo cambio.
