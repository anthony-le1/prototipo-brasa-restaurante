-- S3 · Reservas y salón: zonas, mesas, reservas y la regla que no se rompe:
-- una mesa no se reserva dos veces en el mismo turno (restricción en la base, no en la pantalla).

create extension if not exists btree_gist with schema extensions;

-- Duración del turno y limpieza: propuestas hasta responder las preguntas del primer cliente (DECISIONES.md)
alter table negocios
  add column duracion_turno_min int not null default 90 check (duracion_turno_min between 30 and 360),
  add column limpieza_min int not null default 15 check (limpieza_min between 0 and 120),
  add column reserva_anticipacion_min int not null default 60 check (reserva_anticipacion_min between 0 and 1440),
  add column reserva_dias_max int not null default 60 check (reserva_dias_max between 1 and 365);

-- ============================================================
-- Tablas
-- ============================================================
create table zonas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 60),
  orden int not null default 0,
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (negocio_id, nombre)
);

create table mesas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  zona_id uuid not null,
  codigo text not null check (length(btrim(codigo)) between 1 and 10),
  puestos int not null check (puestos between 1 and 30),
  forma text not null default 'redonda' check (forma in ('redonda', 'cuadrada')),
  pos_x numeric(5,2) not null check (pos_x between 0 and 100),
  pos_y numeric(5,2) not null check (pos_y between 0 and 100),
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (negocio_id, codigo),
  foreign key (zona_id, negocio_id) references zonas (id, negocio_id)
);

create table reservas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mesa_id uuid not null,
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  celular text check (celular ~ '^[0-9]{9,15}$'),
  personas int not null check (personas between 1 and 30),
  periodo tstzrange not null check (not isempty(periodo) and lower_inc(periodo) and not upper_inc(periodo)),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'sentada', 'cerrada', 'no_asistio', 'cancelada')),
  nota text check (length(nota) <= 200),
  origen text not null check (origen in ('web', 'panel', 'whatsapp')),
  token uuid not null unique default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (mesa_id, negocio_id) references mesas (id, negocio_id),
  -- La regla principal. Los periodos son [inicio, fin): una reserva puede empezar donde otra termina.
  constraint mesa_sin_cruce exclude using gist (mesa_id with =, periodo with &&)
    where (estado in ('pendiente', 'confirmada', 'sentada'))
);
create index reservas_negocio_inicio_idx on reservas (negocio_id, lower(periodo));
comment on column reservas.periodo is 'Incluye el tiempo de limpieza de la mesa. Al cerrar o cancelar, el espacio vuelve a quedar libre.';
comment on column reservas.nota is 'Puede contener una alergia (dato de salud): se borra al terminar el servicio.';

-- Una alergia escrita en la reserva se borra cuando la reserva termina (CUMPLIMIENTO.md §2)
create function reservas_borrar_nota() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.estado in ('cerrada', 'no_asistio', 'cancelada') then
    new.nota := null;
  end if;
  return new;
end;
$$;
revoke execute on function reservas_borrar_nota() from public, anon, authenticated;
create trigger reservas_borrar_nota before insert or update on reservas
  for each row execute function reservas_borrar_nota();

-- ============================================================
-- RLS
-- ============================================================
alter table zonas enable row level security;
create policy zonas_lectura on zonas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('anfitrion', 'mesero', 'gerencia'));

alter table mesas enable row level security;
create policy mesas_lectura on mesas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('anfitrion', 'mesero', 'gerencia'));

-- Nombre y celular de comensales: solo anfitrión y gerencia (README, Roles)
alter table reservas enable row level security;
create policy reservas_lectura on reservas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('anfitrion', 'gerencia'));

revoke insert, update on zonas, mesas, reservas from authenticated;

-- ============================================================
-- Ayudas internas (las llaman otras funciones; nadie las llama desde fuera)
-- ============================================================
create function periodo_reserva(p_negocio uuid, p_inicio timestamptz) returns tstzrange
language sql stable set search_path = '' as $$
  select tstzrange(p_inicio,
    p_inicio + make_interval(mins => n.duracion_turno_min + n.limpieza_min), '[)')
  from public.negocios n where n.id = p_negocio
$$;

-- Mesas libres para ese periodo y esas personas, de la más ajustada a la más grande
create function mesas_candidatas(p_negocio uuid, p_periodo tstzrange, p_personas int) returns setof uuid
language sql stable set search_path = '' as $$
  select m.id from public.mesas m
  where m.negocio_id = p_negocio and m.activo and m.puestos >= p_personas
    and not exists (
      select 1 from public.reservas r
      where r.mesa_id = m.id and r.estado in ('pendiente', 'confirmada', 'sentada') and r.periodo && p_periodo)
  order by m.puestos, m.codigo
$$;

-- Crea la reserva en la mesa pedida o, si no se indica, en la más ajustada que esté libre.
-- Si dos personas piden a la vez, la restricción de la base decide; aquí se prueba con la siguiente mesa.
create function insertar_reserva(
  p_negocio uuid, p_mesa uuid, p_inicio timestamptz, p_personas int, p_nombre text,
  p_celular text, p_nota text, p_estado text, p_origen text
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_periodo tstzrange := public.periodo_reserva(p_negocio, p_inicio);
  v_mesa uuid;
  v_id uuid;
begin
  if p_mesa is not null then
    perform 1 from public.mesas where id = p_mesa and negocio_id = p_negocio and activo and puestos >= p_personas;
    if not found then
      raise exception 'Mesa no disponible para esa cantidad de personas' using errcode = 'P0002';
    end if;
    insert into public.reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, nota, origen)
    values (p_negocio, p_mesa, btrim(p_nombre), p_celular, p_personas, v_periodo, p_estado, nullif(btrim(p_nota), ''), p_origen)
    returning id into v_id;
    return v_id;
  end if;

  for v_mesa in select public.mesas_candidatas(p_negocio, v_periodo, p_personas) loop
    begin
      insert into public.reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, nota, origen)
      values (p_negocio, v_mesa, btrim(p_nombre), p_celular, p_personas, v_periodo, p_estado, nullif(btrim(p_nota), ''), p_origen)
      returning id into v_id;
      return v_id;
    exception when exclusion_violation then
      null;  -- otra reserva ganó esa mesa un instante antes: se prueba la siguiente
    end;
  end loop;

  raise exception 'No hay mesa libre en ese horario' using errcode = 'P0002';
end;
$$;

revoke execute on function periodo_reserva(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function mesas_candidatas(uuid, tstzrange, int) from public, anon, authenticated;
revoke execute on function insertar_reserva(uuid, uuid, timestamptz, int, text, text, text, text, text)
  from public, anon, authenticated;

-- ¿Cae ese inicio dentro del horario de atención del negocio? (hora local del negocio)
create function dentro_de_horario(p_negocio uuid, p_inicio timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from public.negocios n
    join public.horario_atencion h on h.negocio_id = n.id
    where n.id = p_negocio
      and h.dia_semana = extract(dow from (p_inicio at time zone n.zona_horaria))::int
      and (p_inicio at time zone n.zona_horaria)::time >= h.abre
      and (p_inicio at time zone n.zona_horaria)::time + make_interval(mins => n.duracion_turno_min) <= h.cierra
  )
$$;
revoke execute on function dentro_de_horario(uuid, timestamptz) from public, anon, authenticated;

-- ============================================================
-- Sitio público: solo las llama el servidor con la clave de servicio (nunca el navegador)
-- ============================================================
create function negocio_publico(p_slug text) returns uuid
language sql stable set search_path = '' as $$
  select n.id from public.negocios n
  where n.slug = p_slug and n.activo
    and exists (select 1 from public.negocio_modulos m
                where m.negocio_id = n.id and m.modulo_codigo = 'reservas' and m.activo)
$$;
revoke execute on function negocio_publico(text) from public, anon, authenticated;

-- Horas en que hay mesa para esa fecha y esas personas
create function horas_disponibles_web(p_slug text, p_fecha date, p_personas int) returns table (hora time)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.negocio_publico(p_slug);
  n public.negocios%rowtype;
  v_inicio timestamptz;
  v_hora time;
begin
  if v_negocio is null or p_personas not between 1 and 30 then
    return;
  end if;
  select * into n from public.negocios where id = v_negocio;
  if p_fecha < (now() at time zone n.zona_horaria)::date
     or p_fecha > (now() at time zone n.zona_horaria)::date + n.reserva_dias_max then
    return;
  end if;

  for v_hora in
    select distinct gs::time
    from public.horario_atencion h,
         lateral generate_series(
           p_fecha + h.abre,
           p_fecha + h.cierra - make_interval(mins => n.duracion_turno_min),
           interval '30 minutes') gs
    where h.negocio_id = v_negocio and h.dia_semana = extract(dow from p_fecha)::int
    order by 1
  loop
    v_inicio := (p_fecha + v_hora) at time zone n.zona_horaria;
    if v_inicio >= now() + make_interval(mins => n.reserva_anticipacion_min)
       and exists (select 1 from public.mesas_candidatas(v_negocio, public.periodo_reserva(v_negocio, v_inicio), p_personas)) then
      hora := v_hora;
      return next;
    end if;
  end loop;
end;
$$;

create function reservar_mesa_web(
  p_slug text, p_fecha date, p_hora time, p_personas int, p_nombre text, p_celular text,
  p_nota text, p_version_politica text, p_clave_limite text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.negocio_publico(p_slug);
  n public.negocios%rowtype;
  v_inicio timestamptz;
  v_id uuid;
  v_token uuid;
begin
  if v_negocio is null then
    raise exception 'Reservas no disponibles' using errcode = '42501';
  end if;
  if p_personas is null or p_personas not between 1 and 30
     or p_nombre is null or length(btrim(p_nombre)) not between 1 and 120
     or p_celular is null or p_celular !~ '^[0-9]{9,15}$'
     or length(coalesce(p_nota, '')) > 200
     or p_version_politica is null then
    raise exception 'Datos de la reserva no válidos' using errcode = '22023';
  end if;
  -- Límites: por persona (clave ya anonimizada) y total por negocio
  if not public.consumir_cuota('reserva:' || coalesce(p_clave_limite, 'sin-clave'), 5, 3600)
     or not public.consumir_cuota('reserva-negocio:' || v_negocio::text, 60, 3600) then
    raise exception 'Demasiadas solicitudes' using errcode = '54000';
  end if;

  select * into n from public.negocios where id = v_negocio;
  v_inicio := (p_fecha + p_hora) at time zone n.zona_horaria;
  if v_inicio < now() + make_interval(mins => n.reserva_anticipacion_min)
     or v_inicio > now() + make_interval(days => n.reserva_dias_max)
     or not public.dentro_de_horario(v_negocio, v_inicio) then
    raise exception 'Horario no disponible' using errcode = '22023';
  end if;

  v_id := public.insertar_reserva(v_negocio, null, v_inicio, p_personas, p_nombre, p_celular, p_nota, 'pendiente', 'web');

  -- El consentimiento se guarda con fecha, finalidad, versión del texto y canal (CUMPLIMIENTO.md §4)
  insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
  values (v_negocio, 'reserva', v_id, 'atender_reserva', p_version_politica, 'web');
  insert into public.auditoria (negocio_id, accion, tabla, registro_id, detalle)
  values (v_negocio, 'reserva_web_creada', 'reservas', v_id, jsonb_build_object('personas', p_personas));

  select token into v_token from public.reservas where id = v_id;
  return v_token;
end;
$$;

-- «Mi reserva»: devuelve lo mínimo, sin celular ni nota. El token vence un día después del turno.
create function reserva_por_token(p_token uuid) returns table (
  estado text, inicio timestamptz, personas int, negocio text, zona_horaria text, cancelable boolean
)
language sql stable security definer set search_path = '' as $$
  select r.estado, lower(r.periodo), r.personas, n.nombre, n.zona_horaria,
         (r.estado in ('pendiente', 'confirmada') and lower(r.periodo) > now())
  from public.reservas r join public.negocios n on n.id = r.negocio_id
  where r.token = p_token and upper(r.periodo) > now() - interval '1 day'
$$;

create function cancelar_reserva_web(p_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_r public.reservas%rowtype;
begin
  select * into v_r from public.reservas
  where token = p_token and estado in ('pendiente', 'confirmada') and lower(periodo) > now()
  for update;
  if not found then
    return false;
  end if;
  update public.reservas set estado = 'cancelada' where id = v_r.id;
  insert into public.auditoria (negocio_id, accion, tabla, registro_id)
  values (v_r.negocio_id, 'reserva_cancelada_web', 'reservas', v_r.id);
  return true;
end;
$$;

revoke execute on function horas_disponibles_web(text, date, int) from public, anon, authenticated;
revoke execute on function reservar_mesa_web(text, date, time, int, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function reserva_por_token(uuid) from public, anon, authenticated;
revoke execute on function cancelar_reserva_web(uuid) from public, anon, authenticated;
grant execute on function horas_disponibles_web(text, date, int) to service_role;
grant execute on function reservar_mesa_web(text, date, time, int, text, text, text, text, text) to service_role;
grant execute on function reserva_por_token(uuid) to service_role;
grant execute on function cancelar_reserva_web(uuid) to service_role;

-- ============================================================
-- Panel: anfitrión y gerencia
-- ============================================================
create function crear_reserva(
  p_mesa uuid, p_inicio timestamptz, p_personas int, p_nombre text, p_celular text,
  p_nota text, p_informo_privacidad boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid;
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_personas is null or p_personas not between 1 and 30
     or p_nombre is null or length(btrim(p_nombre)) not between 1 and 120
     or (p_celular is not null and p_celular !~ '^[0-9]{9,15}$')
     or length(coalesce(p_nota, '')) > 200
     or p_inicio is null or p_inicio < now() - interval '30 minutes'
     or coalesce(p_informo_privacidad, false) is not true then
    raise exception 'Datos de la reserva no válidos' using errcode = '22023';
  end if;

  v_id := public.insertar_reserva(v_negocio, p_mesa, p_inicio, p_personas, p_nombre, p_celular, p_nota, 'confirmada', 'panel');
  insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
  values (v_negocio, 'reserva', v_id, 'atender_reserva', 'borrador-2026-12', 'presencial');
  perform public.registrar_auditoria('reserva_creada', 'reservas', v_id, jsonb_build_object('personas', p_personas));
  return v_id;
end;
$$;

create function cambiar_estado_reserva(p_reserva uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_actual text;
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select estado into v_actual from public.reservas where id = p_reserva and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Reserva no encontrada' using errcode = 'P0002';
  end if;
  -- Recorridos permitidos; cualquier otro se rechaza
  if not (
    (v_actual = 'pendiente'  and p_estado in ('confirmada', 'cancelada')) or
    (v_actual = 'confirmada' and p_estado in ('sentada', 'no_asistio', 'cancelada')) or
    (v_actual = 'sentada'    and p_estado = 'cerrada')
  ) then
    raise exception 'Ese cambio de estado no está permitido' using errcode = '22023';
  end if;

  update public.reservas set estado = p_estado where id = p_reserva;
  perform public.registrar_auditoria('reserva_' || p_estado, 'reservas', p_reserva,
    jsonb_build_object('anterior', v_actual));
end;
$$;

create function mover_reserva(p_reserva uuid, p_mesa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_r public.reservas%rowtype;
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select * into v_r from public.reservas
  where id = p_reserva and negocio_id = v_negocio and estado in ('pendiente', 'confirmada') for update;
  if not found then
    raise exception 'Reserva no encontrada' using errcode = 'P0002';
  end if;
  perform 1 from public.mesas where id = p_mesa and negocio_id = v_negocio and activo and puestos >= v_r.personas;
  if not found then
    raise exception 'Mesa no disponible para esa cantidad de personas' using errcode = 'P0002';
  end if;

  update public.reservas set mesa_id = p_mesa where id = p_reserva;  -- la restricción rechaza un cruce
  perform public.registrar_auditoria('reserva_movida', 'reservas', p_reserva, '{}'::jsonb);
end;
$$;

-- Estado de cada mesa ahora, sin datos personales: libre, reservada (en la próxima hora) u ocupada
create function plano_salon() returns table (
  mesa_id uuid, codigo text, zona text, puestos int, forma text, pos_x numeric, pos_y numeric,
  estado text, proxima timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
  select m.id, m.codigo, z.nombre, m.puestos, m.forma, m.pos_x, m.pos_y,
    case
      when exists (select 1 from public.reservas r where r.mesa_id = m.id and r.estado = 'sentada'
                   and r.periodo @> now()) then 'ocupada'
      when exists (select 1 from public.reservas r where r.mesa_id = m.id and r.estado in ('pendiente', 'confirmada')
                   and r.periodo && tstzrange(now(), now() + interval '1 hour')) then 'reservada'
      else 'libre'
    end,
    (select min(lower(r.periodo)) from public.reservas r
     where r.mesa_id = m.id and r.estado in ('pendiente', 'confirmada') and upper(r.periodo) > now())
  from public.mesas m join public.zonas z on z.id = m.zona_id and z.negocio_id = m.negocio_id
  where m.negocio_id = v_negocio and m.activo
  order by z.orden, m.codigo;
end;
$$;

revoke execute on function crear_reserva(uuid, timestamptz, int, text, text, text, boolean) from public, anon;
revoke execute on function cambiar_estado_reserva(uuid, text) from public, anon;
revoke execute on function mover_reserva(uuid, uuid) from public, anon;
revoke execute on function plano_salon() from public, anon;
grant execute on function crear_reserva(uuid, timestamptz, int, text, text, text, boolean) to authenticated;
grant execute on function cambiar_estado_reserva(uuid, text) to authenticated;
grant execute on function mover_reserva(uuid, uuid) to authenticated;
grant execute on function plano_salon() to authenticated;

-- ============================================================
-- Retención: anonimiza reservas antiguas (CUMPLIMIENTO.md §6). Se programa con pg_cron en S7.
-- Nada se borra: quedan fecha, personas y estado, sin datos de la persona.
-- ============================================================
create function anonimizar_reservas_antiguas(p_meses int default 12) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_n int;
begin
  update public.reservas
    set nombre = 'Anonimizado', celular = null, nota = null
    where upper(periodo) < now() - make_interval(months => p_meses) and nombre <> 'Anonimizado';
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke execute on function anonimizar_reservas_antiguas(int) from public, anon, authenticated;
grant execute on function anonimizar_reservas_antiguas(int) to service_role;
