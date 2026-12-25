-- S2 · Sitio y carta: partidas, categorías, platos, horario y vistas web_* para el sitio público.
-- Ver docs/BASE-DE-DATOS.md. Un plato agotado desaparece del sitio (regla principal).

-- ============================================================
-- Tablas
-- ============================================================
create table partidas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 60),
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (negocio_id, nombre)
);

create table categorias_carta (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 60),
  orden int not null default 0,
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (negocio_id, nombre)
);

-- Los 14 alérgenos de declaración obligatoria; una lista cerrada evita texto libre
create table platos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  categoria_id uuid not null,
  partida_id uuid,
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  descripcion text not null default '' check (length(descripcion) <= 300),
  precio numeric(10,2) not null check (precio >= 0 and precio < 10000),
  alergenos text[] not null default '{}' check (alergenos <@ array[
    'gluten','crustaceos','huevo','pescado','cacahuate','soja','lacteos','frutos_secos',
    'apio','mostaza','sesamo','sulfitos','altramuces','moluscos']::text[]),
  imagen text check (imagen ~ '^/img/[a-z0-9/_-]+\.(webp|jpg)$'),
  orden int not null default 0,
  disponible boolean not null default true,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (categoria_id, negocio_id) references categorias_carta (id, negocio_id),
  foreign key (partida_id, negocio_id) references partidas (id, negocio_id)
);
create index platos_negocio_idx on platos (negocio_id, categoria_id, orden);
comment on column platos.disponible is 'false = agotado: el plato sale de la web y no se puede pedir.';
comment on column platos.activo is 'false = retirado de la carta (nada se borra).';

create table horario_atencion (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  dia_semana int not null check (dia_semana between 0 and 6),  -- 0 = domingo
  abre time not null,
  cierra time not null,
  check (cierra > abre),
  unique (negocio_id, dia_semana, abre)
);

-- ============================================================
-- RLS: lectura por negocio; la escritura va por funciones
-- ============================================================
alter table partidas enable row level security;
create policy partidas_lectura on partidas for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table categorias_carta enable row level security;
create policy categorias_lectura on categorias_carta for select to authenticated
  using (negocio_id = (select mi_negocio()));

-- Cocina no ve precios (README, Roles): no lee platos
alter table platos enable row level security;
create policy platos_lectura on platos for select to authenticated
  using (negocio_id = (select mi_negocio())
         and (select mi_rol()) in ('anfitrion', 'mesero', 'gerencia'));

alter table horario_atencion enable row level security;
create policy horario_lectura on horario_atencion for select to authenticated
  using (negocio_id = (select mi_negocio()));

revoke insert, update on partidas, categorias_carta, platos, horario_atencion from authenticated;

-- ============================================================
-- Funciones de gerencia
-- ============================================================
create function guardar_plato(
  p_id uuid, p_categoria_id uuid, p_partida_id uuid, p_nombre text,
  p_descripcion text, p_precio numeric, p_alergenos text[], p_activo boolean default true
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid := p_id;
  v_anterior public.platos%rowtype;
  v_cambios text[] := '{}';
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_nombre is null or length(btrim(p_nombre)) not between 1 and 120
     or p_precio is null or p_precio < 0 or p_precio >= 10000 then
    raise exception 'Datos del plato no válidos' using errcode = '22023';
  end if;
  perform 1 from public.categorias_carta where id = p_categoria_id and negocio_id = v_negocio and activo;
  if not found then
    raise exception 'Categoría no encontrada' using errcode = 'P0002';
  end if;
  if p_partida_id is not null then
    perform 1 from public.partidas where id = p_partida_id and negocio_id = v_negocio;
    if not found then
      raise exception 'Partida no encontrada' using errcode = 'P0002';
    end if;
  end if;

  if p_id is null then
    insert into public.platos (negocio_id, categoria_id, partida_id, nombre, descripcion, precio,
                               alergenos, activo)
    values (v_negocio, p_categoria_id, p_partida_id, btrim(p_nombre), coalesce(p_descripcion, ''),
            p_precio, coalesce(p_alergenos, '{}'), coalesce(p_activo, true))
    returning id into v_id;
    perform public.registrar_auditoria('plato_creado', 'platos', v_id,
      jsonb_build_object('precio', p_precio));
  else
    select * into v_anterior from public.platos where id = p_id and negocio_id = v_negocio for update;
    if not found then
      raise exception 'Plato no encontrado' using errcode = 'P0002';
    end if;
    if v_anterior.precio <> p_precio then v_cambios := array_append(v_cambios, 'precio'::text); end if;
    if v_anterior.nombre <> btrim(p_nombre) then v_cambios := array_append(v_cambios, 'nombre'::text); end if;
    if not (v_anterior.alergenos @> coalesce(p_alergenos, '{}') and coalesce(p_alergenos, '{}') @> v_anterior.alergenos) then v_cambios := array_append(v_cambios, 'alergenos'::text); end if;
    if v_anterior.activo <> coalesce(p_activo, true) then v_cambios := array_append(v_cambios, 'activo'::text); end if;

    update public.platos
      set categoria_id = p_categoria_id, partida_id = p_partida_id, nombre = btrim(p_nombre),
          descripcion = coalesce(p_descripcion, ''), precio = p_precio,
          alergenos = coalesce(p_alergenos, '{}'), activo = coalesce(p_activo, true)
      where id = p_id;
    perform public.registrar_auditoria('plato_editado', 'platos', p_id,
      jsonb_build_object('campos', v_cambios, 'precio_anterior', v_anterior.precio, 'precio_nuevo', p_precio));
  end if;
  return v_id;
end;
$$;

-- Marcar agotado o disponible
create function cambiar_disponibilidad_plato(p_plato uuid, p_disponible boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_disponible is null then
    raise exception 'Estado no válido' using errcode = '22023';
  end if;
  update public.platos set disponible = p_disponible where id = p_plato and negocio_id = v_negocio;
  if not found then
    raise exception 'Plato no encontrado' using errcode = 'P0002';
  end if;
  perform public.registrar_auditoria(
    case when p_disponible then 'plato_disponible' else 'plato_agotado' end,
    'platos', p_plato, '{}'::jsonb);
end;
$$;

revoke execute on function guardar_plato(uuid, uuid, uuid, text, text, numeric, text[], boolean) from public, anon;
revoke execute on function cambiar_disponibilidad_plato(uuid, boolean) from public, anon;
grant execute on function guardar_plato(uuid, uuid, uuid, text, text, numeric, text[], boolean) to authenticated;
grant execute on function cambiar_disponibilidad_plato(uuid, boolean) to authenticated;

-- ============================================================
-- Vistas públicas: el sitio lee solo esto (sin costos ni datos personales)
-- Corren con los permisos de su dueño; por eso cada una filtra lo publicable por sí misma.
-- ============================================================
create view web_negocio with (security_invoker = false) as
select n.slug, n.nombre, n.direccion, n.whatsapp, n.correo
from negocios n
where n.activo;

create view web_carta with (security_invoker = false) as
select n.slug as negocio, c.nombre as categoria, c.orden as categoria_orden,
       p.id, p.nombre, p.descripcion, p.precio, p.alergenos, p.imagen, p.orden
from platos p
join categorias_carta c on c.id = p.categoria_id and c.negocio_id = p.negocio_id
join negocios n on n.id = p.negocio_id
where p.activo and p.disponible and c.activo and n.activo
  and exists (select 1 from negocio_modulos m
              where m.negocio_id = n.id and m.modulo_codigo = 'carta' and m.activo);

create view web_horario with (security_invoker = false) as
select n.slug as negocio, h.dia_semana, h.abre, h.cierra
from horario_atencion h
join negocios n on n.id = h.negocio_id
where n.activo;

-- Solo lectura, y solo estas vistas para anon. Las vistas simples son modificables: se cierra aquí.
revoke all on web_negocio, web_carta, web_horario from public, anon, authenticated;
grant select on web_negocio, web_carta, web_horario to anon, authenticated;
