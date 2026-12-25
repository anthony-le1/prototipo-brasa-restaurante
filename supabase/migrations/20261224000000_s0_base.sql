-- S0 · Cimientos: migración base de Brasa (restaurante)
-- Tablas raíz, perfiles, permisos por rol, auditoría, consentimientos y límites de peticiones.
-- Adaptada de la migración base de GymOS (gimnasio_id -> negocio_id). Ver docs/BASE-DE-DATOS.md.

-- ============================================================
-- negocios (tabla raíz: no lleva negocio_id porque ES el negocio)
-- ============================================================
create table negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  razon_social text,
  ruc text check (ruc ~ '^[0-9]{13}$'),
  logo_url text,
  color_primario text check (color_primario ~ '^#[0-9A-Fa-f]{6}$'),
  color_secundario text check (color_secundario ~ '^#[0-9A-Fa-f]{6}$'),
  direccion text,
  whatsapp text check (whatsapp ~ '^[0-9]{9,15}$'),
  correo text,
  zona_horaria text not null default 'America/Guayaquil',
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
comment on table negocios is 'Tabla raíz: un registro por cliente. Toda tabla de negocio cuelga de negocio_id (D-03).';

-- ============================================================
-- modulos (catálogo global) y negocio_modulos (lo contratado)
-- ============================================================
create table modulos (
  codigo text primary key,
  nombre text not null,
  descripcion text,
  fase text
);
comment on table modulos is 'Catálogo de módulos vendibles. Se mantiene por migración, no desde el panel.';

create table negocio_modulos (
  negocio_id uuid not null references negocios(id),
  modulo_codigo text not null references modulos(codigo),
  activo boolean not null default true,
  activado_en timestamptz not null default now(),
  primary key (negocio_id, modulo_codigo)
);

-- ============================================================
-- perfiles (usuarios del panel; id = auth.users.id)
-- ============================================================
create table perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  rol text not null check (rol in ('anfitrion', 'mesero', 'cocina', 'gerencia')),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id)
);
create index perfiles_negocio_idx on perfiles (negocio_id);
comment on table perfiles is 'Usuarios del panel. Roles: anfitrion, mesero, cocina, gerencia. El rol solo cambia mediante funciones (S1).';

-- ============================================================
-- intentos_login (bloqueo tras 3 intentos; lo usa el Auth Hook en S1)
-- ============================================================
create table intentos_login (
  correo text primary key,
  intentos int not null default 0,
  bloqueado_hasta timestamptz,
  actualizado_en timestamptz not null default now()
);

-- ============================================================
-- auditoria (solo insert, desde funciones; nadie la edita ni la borra)
-- ============================================================
create table auditoria (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  usuario_id uuid,
  accion text not null,
  tabla text not null,
  registro_id uuid,
  detalle jsonb,
  creado_en timestamptz not null default now(),
  foreign key (usuario_id, negocio_id) references perfiles (id, negocio_id)
);
create index auditoria_negocio_fecha_idx on auditoria (negocio_id, creado_en desc);
comment on table auditoria is 'Bitácora de operaciones sensibles. Solo la escribe registrar_auditoria(); sin update ni delete. Guarda identificadores, no datos personales.';

-- ============================================================
-- limites_peticiones (límite propio por clave y ventana)
-- ============================================================
create table limites_peticiones (
  clave text not null,
  ventana_inicio timestamptz not null,
  conteo int not null default 0,
  primary key (clave, ventana_inicio)
);

-- ============================================================
-- consentimientos (LOPDP: uno por finalidad, nunca premarcado)
-- ============================================================
create table consentimientos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  titular_tipo text not null,
  titular_id uuid not null,
  finalidad text not null,
  version_politica text not null,
  canal text not null check (canal in ('web', 'panel', 'whatsapp', 'presencial')),
  aceptado_en timestamptz not null default now(),
  retirado_en timestamptz
);
create index consentimientos_negocio_titular_idx on consentimientos (negocio_id, titular_id);

-- ============================================================
-- Funciones de sesión: el negocio y el rol salen de la sesión, nunca del navegador
-- ============================================================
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

comment on function mi_negocio() is 'Negocio del usuario con sesión. Base de todas las políticas RLS. En S1 devolverá null si un rol con dos pasos no completó aal2.';

revoke execute on function mi_negocio() from public, anon;
revoke execute on function mi_rol() from public, anon;
grant execute on function mi_negocio() to authenticated;
grant execute on function mi_rol() to authenticated;

-- Auditoría: la llaman otras funciones; el cliente no la invoca
create function registrar_auditoria(
  p_accion text, p_tabla text, p_registro_id uuid, p_detalle jsonb default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null then
    raise exception 'Sin sesión válida' using errcode = '42501';
  end if;
  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (v_negocio, (select auth.uid()), p_accion, p_tabla, p_registro_id, p_detalle);
end;
$$;
revoke execute on function registrar_auditoria(text, text, uuid, jsonb) from public, anon, authenticated;

-- Límite de peticiones: cada caso de uso tendrá su función con parámetros fijos
create function consumir_cuota(p_clave text, p_limite int, p_ventana_segundos int)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_inicio timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_ventana_segundos) * p_ventana_segundos
  );
  v_conteo int;
begin
  insert into public.limites_peticiones (clave, ventana_inicio, conteo)
  values (p_clave, v_inicio, 1)
  on conflict (clave, ventana_inicio)
    do update set conteo = public.limites_peticiones.conteo + 1
  returning conteo into v_conteo;
  return v_conteo <= p_limite;
end;
$$;
revoke execute on function consumir_cuota(text, int, int) from public, anon, authenticated;

-- ============================================================
-- Row Level Security: activado en todas las tablas
-- ============================================================
alter table negocios enable row level security;
create policy negocios_lectura on negocios for select to authenticated
  using (id = (select mi_negocio()));
create policy negocios_gerencia on negocios for update to authenticated
  using (id = (select mi_negocio()) and (select mi_rol()) = 'gerencia')
  with check (id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');

alter table modulos enable row level security;
create policy modulos_lectura on modulos for select to authenticated using (true);

alter table negocio_modulos enable row level security;
create policy negocio_modulos_lectura on negocio_modulos for select to authenticated
  using (negocio_id = (select mi_negocio()));

-- Cada quien ve su perfil; gerencia ve los de su negocio. Sin políticas de escritura:
-- invitar, cambiar rol y desactivar se hacen con funciones en S1.
alter table perfiles enable row level security;
create policy perfiles_lectura on perfiles for select to authenticated
  using (
    id = (select auth.uid())
    or (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia')
  );

-- Sin políticas: solo las tocan funciones con permisos elevados
alter table intentos_login enable row level security;
alter table limites_peticiones enable row level security;

alter table auditoria enable row level security;
create policy auditoria_gerencia on auditoria for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');

alter table consentimientos enable row level security;
create policy consentimientos_lectura on consentimientos for select to authenticated
  using (negocio_id = (select mi_negocio()));

-- ============================================================
-- Permisos: segunda barrera además de RLS (como GymOS)
-- ============================================================
-- anon no toca ninguna tabla: la web pública leerá solo vistas web_* (S2)
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

-- Nada se borra desde la API, y quien tiene sesión no crea llaves ni disparadores
revoke delete, truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public
  revoke delete, truncate, references, trigger on tables from authenticated;

-- La auditoría y los consentimientos se escriben solo desde funciones
revoke insert, update on auditoria, consentimientos, perfiles, negocio_modulos, modulos
  from authenticated;

-- ============================================================
-- Catálogo de módulos (README, sección Módulos)
-- ============================================================
insert into modulos (codigo, nombre, descripcion, fase) values
  ('reservas', 'Reservas', 'Mesas, turnos, zonas y confirmación', 'MVP'),
  ('plano_del_salon', 'Plano del salón', 'Libre, reservada, ocupada o cuenta pedida', 'MVP'),
  ('comandas_y_cocina', 'Comandas y cocina', 'Pantalla por partida con cronómetro', 'MVP'),
  ('carta', 'Carta', 'Precios, alérgenos y platos agotados', 'MVP'),
  ('cuenta_de_la_mesa', 'Cuenta de la mesa', 'Total, forma de pago y cierre', 'MVP'),
  ('recetas_e_insumos', 'Recetas e insumos', 'Costeo y descuento de stock', 'Fase 2'),
  ('pedido_con_qr', 'Pedido con QR', 'La carta en la mesa', 'Fase 2'),
  ('salon_3d', 'Salón 3D', 'Elegir mesa viendo la vista', 'Futuro');
