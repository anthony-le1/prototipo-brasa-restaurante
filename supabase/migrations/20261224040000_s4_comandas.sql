-- S4 · Comandas y cocina: servicio de mesa, comandas por partida y pantalla de cocina.
-- Ver docs/BASE-DE-DATOS.md. Cocina ve los platos de su pantalla, nunca precios ni reservas.

-- ============================================================
-- Tablas
-- ============================================================
create table servicios_mesa (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mesa_id uuid not null,
  reserva_id uuid,
  abierto_por uuid not null references auth.users(id),
  abierto_en timestamptz not null default now(),
  cerrado_en timestamptz,
  estado text not null default 'abierto' check (estado in ('abierto', 'cerrado')),
  unique (id, negocio_id),
  check ((estado = 'cerrado') = (cerrado_en is not null)),
  foreign key (mesa_id, negocio_id) references mesas (id, negocio_id),
  foreign key (reserva_id, negocio_id) references reservas (id, negocio_id)
);
-- Una mesa solo puede tener un servicio abierto
create unique index servicio_abierto_por_mesa on servicios_mesa (mesa_id) where estado = 'abierto';
create index servicios_negocio_idx on servicios_mesa (negocio_id, estado);

create table comandas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  servicio_id uuid not null,
  numero int not null check (numero > 0),
  enviada_en timestamptz not null default now(),
  enviada_por uuid not null references auth.users(id),
  estado text not null default 'enviada'
    check (estado in ('enviada', 'en_preparacion', 'lista', 'servida', 'anulada')),
  motivo_anulacion text check (length(motivo_anulacion) <= 200),
  unique (id, negocio_id),
  unique (servicio_id, numero),
  foreign key (servicio_id, negocio_id) references servicios_mesa (id, negocio_id)
);
create index comandas_estado_idx on comandas (negocio_id, estado);

create table comanda_items (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  comanda_id uuid not null,
  plato_id uuid not null,
  partida_id uuid not null,
  -- El nombre se copia: cocina lee la comanda sin tocar la carta ni los precios
  nombre_plato text not null,
  cantidad int not null check (cantidad between 1 and 20),
  -- Puede decir una alergia (dato de salud): se borra al cerrar la mesa
  nota text not null default '' check (length(nota) <= 120),
  listo_en timestamptz,
  anulado boolean not null default false,
  unique (id, negocio_id),
  foreign key (comanda_id, negocio_id) references comandas (id, negocio_id),
  foreign key (plato_id, negocio_id) references platos (id, negocio_id),
  foreign key (partida_id, negocio_id) references partidas (id, negocio_id)
);
create index comanda_items_comanda_idx on comanda_items (comanda_id);

-- El precio vive aparte para que la cocina no lo pueda leer
create table comanda_precios (
  item_id uuid primary key,
  negocio_id uuid not null references negocios(id),
  precio_unitario numeric(10,2) not null check (precio_unitario >= 0),
  foreign key (item_id, negocio_id) references comanda_items (id, negocio_id)
);

-- ============================================================
-- RLS: solo lectura para el panel; todo cambio pasa por funciones
-- ============================================================
alter table servicios_mesa enable row level security;
create policy servicios_lectura on servicios_mesa for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('anfitrion', 'mesero', 'gerencia'));

alter table comandas enable row level security;
create policy comandas_lectura on comandas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('mesero', 'cocina', 'gerencia'));

alter table comanda_items enable row level security;
create policy comanda_items_lectura on comanda_items for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('mesero', 'cocina', 'gerencia'));

alter table comanda_precios enable row level security;
create policy comanda_precios_lectura on comanda_precios for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('mesero', 'gerencia'));

revoke all on servicios_mesa, comandas, comanda_items, comanda_precios from anon;
revoke insert, update, delete on servicios_mesa, comandas, comanda_items, comanda_precios from authenticated;

-- Realtime queda preparado para cuando el navegador pueda llevar la sesión (D-19)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table comandas, comanda_items;
  end if;
end $$;

-- ============================================================
-- La nota de un plato se borra al cerrar el servicio de la mesa
-- ============================================================
create function servicio_borrar_notas() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'cerrado' and old.estado <> 'cerrado' then
    update public.comanda_items i set nota = ''
    from public.comandas c
    where c.id = i.comanda_id and c.servicio_id = new.id and i.nota <> '';
  end if;
  return new;
end;
$$;
revoke execute on function servicio_borrar_notas() from public, anon, authenticated;
create trigger servicio_borrar_notas after update on servicios_mesa
  for each row execute function servicio_borrar_notas();

-- ============================================================
-- Funciones del servicio
-- ============================================================
create function abrir_mesa(p_mesa uuid, p_reserva uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid;
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  perform 1 from public.mesas where id = p_mesa and negocio_id = v_negocio and activo;
  if not found then
    raise exception 'Mesa no encontrada' using errcode = 'P0002';
  end if;

  if p_reserva is not null then
    -- Sentar a quien reservó: la reserva debe estar confirmada y ser de esa mesa
    update public.reservas set estado = 'sentada'
    where id = p_reserva and negocio_id = v_negocio and mesa_id = p_mesa and estado = 'confirmada';
    if not found then
      raise exception 'La reserva no se puede sentar en esa mesa' using errcode = '22023';
    end if;
  end if;

  begin
    insert into public.servicios_mesa (negocio_id, mesa_id, reserva_id, abierto_por)
    values (v_negocio, p_mesa, p_reserva, (select auth.uid()))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'La mesa ya está abierta' using errcode = '23505';
  end;

  perform public.registrar_auditoria('mesa_abierta', 'servicios_mesa', v_id, null);
  return v_id;
end;
$$;

create function enviar_comanda(p_servicio uuid, p_items jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_comanda uuid;
  v_numero int;
  v_item uuid;
  v_x record;
  v_p record;
  v_n int := 0;
begin
  if v_negocio is null or public.mi_rol() not in ('mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'La comanda necesita entre 1 y 30 platos' using errcode = '22023';
  end if;

  perform 1 from public.servicios_mesa
  where id = p_servicio and negocio_id = v_negocio and estado = 'abierto' for update;
  if not found then
    raise exception 'La mesa no está abierta' using errcode = 'P0002';
  end if;

  select coalesce(max(numero), 0) + 1 into v_numero from public.comandas where servicio_id = p_servicio;
  insert into public.comandas (negocio_id, servicio_id, numero, enviada_por)
  values (v_negocio, p_servicio, v_numero, (select auth.uid()))
  returning id into v_comanda;

  for v_x in select * from jsonb_to_recordset(p_items) as x(plato_id uuid, cantidad int, nota text) loop
    if v_x.cantidad is null or v_x.cantidad not between 1 and 20 or length(coalesce(v_x.nota, '')) > 120 then
      raise exception 'Cantidad o nota no válida' using errcode = '22023';
    end if;
    -- El plato se valida aquí: agotado, retirado o ajeno no se puede pedir; el precio sale de la carta
    select id, nombre, precio, partida_id into v_p from public.platos
    where id = v_x.plato_id and negocio_id = v_negocio and activo and disponible and partida_id is not null;
    if not found then
      raise exception 'Un plato ya no está disponible' using errcode = '22023';
    end if;
    insert into public.comanda_items (negocio_id, comanda_id, plato_id, partida_id, nombre_plato, cantidad, nota)
    values (v_negocio, v_comanda, v_p.id, v_p.partida_id, v_p.nombre, v_x.cantidad, btrim(coalesce(v_x.nota, '')))
    returning id into v_item;
    insert into public.comanda_precios (item_id, negocio_id, precio_unitario) values (v_item, v_negocio, v_p.precio);
    v_n := v_n + 1;
  end loop;

  perform public.registrar_auditoria('comanda_enviada', 'comandas', v_comanda,
    jsonb_build_object('numero', v_numero, 'platos', v_n));
  return v_comanda;
end;
$$;

create function marcar_listo(p_item uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_comanda uuid;
  v_estado text;
  v_pendientes int;
begin
  if v_negocio is null or public.mi_rol() not in ('cocina', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select c.id, c.estado into v_comanda, v_estado
  from public.comanda_items i join public.comandas c on c.id = i.comanda_id and c.negocio_id = i.negocio_id
  where i.id = p_item and i.negocio_id = v_negocio and not i.anulado
  for update of c;
  if not found or v_estado not in ('enviada', 'en_preparacion', 'lista') then
    raise exception 'Plato no encontrado' using errcode = 'P0002';
  end if;

  update public.comanda_items set listo_en = coalesce(listo_en, now()) where id = p_item;
  select count(*) into v_pendientes from public.comanda_items
  where comanda_id = v_comanda and not anulado and listo_en is null;

  -- La comanda queda lista cuando todos sus platos lo están
  v_estado := case when v_pendientes = 0 then 'lista' else 'en_preparacion' end;
  update public.comandas set estado = v_estado where id = v_comanda;
  return v_estado;
end;
$$;

create function marcar_servida(p_comanda uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  update public.comandas set estado = 'servida'
  where id = p_comanda and negocio_id = v_negocio and estado = 'lista';
  if not found then
    raise exception 'La comanda no está lista' using errcode = '22023';
  end if;
end;
$$;

create function anular_comanda(p_comanda uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if v_negocio is null or public.mi_rol() <> 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if length(v_motivo) not between 3 and 200 then
    raise exception 'Escribe el motivo' using errcode = '22023';
  end if;
  -- Solo se anula una comanda que cocina todavía no empezó (README, estados de comandas)
  update public.comandas set estado = 'anulada', motivo_anulacion = v_motivo
  where id = p_comanda and negocio_id = v_negocio and estado = 'enviada';
  if not found then
    raise exception 'Solo se anula una comanda recién enviada' using errcode = '22023';
  end if;
  update public.comanda_items set anulado = true where comanda_id = p_comanda;
  perform public.registrar_auditoria('comanda_anulada', 'comandas', p_comanda,
    jsonb_build_object('motivo', v_motivo));
end;
$$;

-- Lo que ve la pantalla de cocina: platos por preparar con su mesa, sin precios ni reservas
create function pantalla_cocina() returns table (
  item_id uuid, comanda_id uuid, numero int, mesa text, enviada_en timestamptz, partida text,
  plato text, cantidad int, nota text, listo_en timestamptz, comanda_estado text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('cocina', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
  select i.id, c.id, c.numero, m.codigo, c.enviada_en, p.nombre, i.nombre_plato, i.cantidad, i.nota,
         i.listo_en, c.estado
  from public.comanda_items i
  join public.comandas c on c.id = i.comanda_id and c.negocio_id = i.negocio_id
  join public.servicios_mesa s on s.id = c.servicio_id and s.negocio_id = c.negocio_id
  join public.mesas m on m.id = s.mesa_id and m.negocio_id = s.negocio_id
  join public.partidas p on p.id = i.partida_id and p.negocio_id = i.negocio_id
  where i.negocio_id = v_negocio and not i.anulado and c.estado in ('enviada', 'en_preparacion', 'lista')
  order by c.enviada_en, c.numero, i.id;
end;
$$;

-- El plano también marca ocupada una mesa con servicio abierto
create or replace function plano_salon() returns table (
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
      when exists (select 1 from public.servicios_mesa s where s.mesa_id = m.id and s.estado = 'abierto') then 'ocupada'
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

revoke execute on function abrir_mesa(uuid, uuid) from public, anon;
revoke execute on function enviar_comanda(uuid, jsonb) from public, anon;
revoke execute on function marcar_listo(uuid) from public, anon;
revoke execute on function marcar_servida(uuid) from public, anon;
revoke execute on function anular_comanda(uuid, text) from public, anon;
revoke execute on function pantalla_cocina() from public, anon;
revoke execute on function plano_salon() from public, anon;
grant execute on function abrir_mesa(uuid, uuid) to authenticated;
grant execute on function enviar_comanda(uuid, jsonb) to authenticated;
grant execute on function marcar_listo(uuid) to authenticated;
grant execute on function marcar_servida(uuid) to authenticated;
grant execute on function anular_comanda(uuid, text) to authenticated;
grant execute on function pantalla_cocina() to authenticated;
grant execute on function plano_salon() to authenticated;
