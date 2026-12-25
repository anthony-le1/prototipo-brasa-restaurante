# Base de datos de Brasa

Diseño de PostgreSQL en Supabase. Hay migraciones hasta S1 (`supabase/migrations/`); lo que no está ahí sigue siendo propuesta. Vuelve al [README](../README.md).

## Convenciones

- Llave primaria `uuid default gen_random_uuid()`.
- `negocio_id uuid not null` en toda tabla de negocio. En las tablas de abajo no se repite.
- Dinero en `numeric(10,2)`; momentos en `timestamptz`; días en `date`. Zona horaria del negocio: `America/Guayaquil`.
- Nombres en español y `snake_case`.
- Los catálogos usan `activo`; los movimientos usan `anulado`, `motivo_anulacion`, `anulado_por` y `anulado_en`.
- El precio se copia al registrar la operación, para que un cambio de tarifa no altere el historial.

## Tablas comunes

| Tabla | Contenido |
|---|---|
| **whatsapp_numeros / ia_configuracion** | Un número por negocio e IA apagada; definición en Seguridad §2 e IA |
| **negocios** | nombre, slug, logo_url, colores, direccion, whatsapp, correo, razon_social, ruc, zona_horaria, activo |
| **modulos / negocio_modulos** | Módulos contratados por cada negocio |
| **perfiles** | id (= auth.users.id), negocio_id, nombre, rol, activo |
| **horario_atencion / excepciones_horario** | Horario semanal, feriados y cierres |
| **contactos** | nombre, celular, interes, mensaje, consentimiento_id, estado |
| **consentimientos** | titular, finalidad, version_politica, aceptado_en, retirado_en |
| **auditoria** | usuario_id, accion, tabla, registro_id, detalle jsonb, creado_en — **solo insert, desde funciones**; un disparador impide editarla o borrarla. En S1 no guarda IP (ver Seguridad §4) |
| **invitaciones** | correo, nombre, rol, invitado_por, vence_en, usada_en — la escribe `invitar_usuario()` y la consume un disparador de `auth.users` (S1) |
| **intentos_login / limites_peticiones** | Bloqueo de acceso y límites de uso |
| **avisos** | tipo, canal, destinatario, datos, clave_unica, estado, intentos, enviado_en |
| **conversaciones / mensajes** | Historial del agente y estado `bot` o `humano`; `wa_message_id` único |

## Tablas propias

| Tabla | Campos principales |
|---|---|
| **zonas** | nombre, orden |
| **mesas** | zona_id, codigo, puestos, pos_x, pos_y, activo |
| **reservas** | mesa_id, nombre, celular, personas, periodo tstzrange, estado (`pendiente` / `confirmada` / `sentada` / `cerrada` / `no_asistio` / `cancelada`), nota |
| **partidas** | nombre (Frío, Parrilla, Caliente, Pastelería) |
| **categorias_carta** | nombre, orden |
| **platos** | categoria_id, partida_id, nombre, descripcion, precio, alergenos text[], disponible, activo |
| **servicios_mesa** | mesa_id, reserva_id, abierto_por, abierto_en, cerrado_en, estado |
| **comandas** | servicio_id, numero, enviada_en, estado (`enviada` / `en_preparacion` / `lista` / `servida` / `anulada`) |
| **comanda_items** | comanda_id, plato_id, cantidad, precio_unitario, nota, listo_en, anulado |
| **pagos_mesa** | servicio_id, monto, metodo_pago, creado_por, anulado |
| **insumos** | nombre, unidad, costo, stock, stock_minimo |
| **recetas** | plato_id, insumo_id, cantidad |
| **movimientos_insumo** | insumo_id, comanda_item_id, tipo, cantidad |

## Relaciones

```mermaid
erDiagram
  negocios ||--o{ zonas : organiza
  zonas ||--|{ mesas : agrupa
  mesas ||--o{ reservas : recibe
  mesas ||--o{ servicios_mesa : abre
  reservas ||--o| servicios_mesa : ocupa
  servicios_mesa ||--o{ comandas : pide
  comandas ||--|{ comanda_items : detalla
  platos ||--o{ comanda_items : elige
  partidas ||--o{ platos : prepara
  categorias_carta ||--o{ platos : ordena
  servicios_mesa ||--o{ pagos_mesa : cobra
  platos ||--o{ recetas : usa
  insumos ||--o{ recetas : compone
  insumos ||--o{ movimientos_insumo : descuenta
```

## La regla principal, en la base

> Una mesa no se reserva dos veces en el mismo turno, y un plato agotado no se puede pedir.

Las restricciones de abajo necesitan la extensión `btree_gist`:

```sql
create extension if not exists btree_gist;

create table reservas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mesa_id uuid not null,
  nombre text not null,
  personas int not null check (personas > 0),
  periodo tstzrange not null check (not isempty(periodo)),
  estado text not null default 'pendiente'
    check (estado in ('pendiente','confirmada','sentada','cerrada','no_asistio','cancelada')),
  constraint mesa_sin_cruce exclude using gist
    (mesa_id with =, periodo with &&)
    where (estado in ('pendiente','confirmada','sentada'))
);
```

El periodo incluye el tiempo de limpieza de la mesa. Al cerrar o cancelar, el espacio vuelve a quedar libre.

## Funciones

El dinero, el stock y los cupos solo cambian mediante funciones. Cada una valida el rol, aplica la regla y escribe en `auditoria`.

| Función | Qué hace |
|---|---|
| `invitar_usuario(correo, nombre, rol)` · `cambiar_rol(perfil, rol)` · `cambiar_estado_perfil(perfil, activo)` | Solo gerencia con dos pasos; no se puede cambiar el propio rol ni desactivarse; dejan auditoría (S1) |
| `guardar_plato(...)` · `cambiar_disponibilidad_plato(plato, disponible)` | Solo gerencia; auditan el cambio de precio y agotar o reponer un plato (S2) |
| `mesas_disponibles(fecha, hora, personas, zona)` | Busca la mesa más ajustada que esté libre |
| `reservar_mesa(datos)` | Registra la reserva y encola la confirmación (S3 y S6: `avisos`) |
| `marcar_aviso(aviso, estado)` | Anfitrión o gerencia marca un aviso como enviado o descartado (S6) |
| `abrir_mesa(mesa, reserva)` | Abre el servicio de una mesa y, si hay reserva confirmada, la sienta (S4) |
| `enviar_comanda(servicio, items)` | Valida disponibilidad, copia precios y avisa a cada partida (S4) |
| `marcar_servida(comanda)` · `anular_comanda(comanda, motivo)` · `pantalla_cocina()` | Servir, anular (gerencia, con motivo) y la lista de platos de cocina sin precios (S4) |
| `marcar_listo(item)` | La comanda queda lista cuando todos sus platos lo están |
| `cerrar_mesa(servicio, metodo)` | Cobra, libera la mesa, descuenta insumos según la receta y marca agotados (S5) |
| `cuenta_servicio(servicio)` · `pedir_cuenta(servicio)` | Subtotal, IVA y total con los precios congelados de la comanda (S5) |
| `guardar_insumo(...)` · `ajustar_stock(insumo, cantidad, tipo, nota)` · `guardar_receta(plato, insumo, cantidad)` · `costeo_platos()` | Solo gerencia; el costo del plato sale de la receta (S5) |

## Permisos (RLS)

RLS va activado en todas las tablas desde su creación. Ejemplo del patrón:

```sql
create function mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select negocio_id from public.perfiles
  where id = (select auth.uid()) and activo
$$;

create function mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles
  where id = (select auth.uid()) and activo
$$;

alter table reservas enable row level security;

create policy reservas_lectura on reservas for select
  using (negocio_id = (select mi_negocio())
         and (select mi_rol()) in ('anfitrion','gerencia'));

-- Sin políticas de insert, update ni delete: solo cambian mediante funciones
```

Para los roles con dos pasos (hoy `gerencia`), `mi_negocio()` y `mi_rol()` devuelven `null` si la sesión no completó el segundo factor (`aal2`). Está implementado en S1 con `rol_exige_dos_pasos()`.

- Las vistas públicas `web_*` exponen solo columnas elegidas, sin costos ni datos personales. Hechas en S2: `web_negocio`, `web_carta` (solo platos activos y disponibles, y solo si el negocio tiene el módulo `carta`) y `web_horario`. Se les quita todo permiso salvo `select`, porque una vista simple es modificable.
- El usuario `anon` no lee ninguna tabla directamente.
- Toda función `security definer` fija su `search_path` y revoca `execute` a `public`.

## Tareas programadas

| Cuándo | Qué hace |
|---|---|
| Cada minuto | `enviar-avisos` toma los avisos pendientes; `clave_unica` evita duplicados |
| Cada día, 03:00 | Respaldo cifrado con `pg_dump` fuera de Supabase |
| Cada día, 04:00 | Limpieza: vencimientos, direcciones IP y datos que ya cumplieron su plazo |

## Pruebas mínimas

- Dos operaciones simultáneas no rompen la regla principal.
- Un usuario de otro negocio no lee ni modifica nada.
- Cada rol accede solo a lo que indica la tabla de roles del README.
- Una función pública con token vencido o usado no devuelve datos.
