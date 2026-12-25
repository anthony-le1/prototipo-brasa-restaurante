-- S5 · Cuenta, recetas e insumos y cierre de mesa.
-- Ver docs/BASE-DE-DATOS.md. La receta manda: de ella salen el costo, el descuento de insumos y el aviso de agotado.

alter table negocios add column iva_pct numeric(4,2) not null default 15 check (iva_pct between 0 and 30);
comment on column negocios.iva_pct is 'Supuesto D-20: los precios de la carta no incluyen IVA; se suma al cobrar.';
alter table servicios_mesa add column cuenta_pedida_en timestamptz;

-- ============================================================
-- Tablas
-- ============================================================
create table insumos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 80),
  unidad text not null check (unidad in ('g', 'ml', 'u')),
  costo_unitario numeric(12,6) not null check (costo_unitario >= 0),   -- por g, ml o unidad
  stock numeric(12,3) not null default 0,                              -- puede quedar negativo: la cocina real se adelanta al conteo
  stock_minimo numeric(12,3) not null default 0 check (stock_minimo >= 0),
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (negocio_id, nombre)
);

create table recetas (
  negocio_id uuid not null references negocios(id),
  plato_id uuid not null,
  insumo_id uuid not null,
  cantidad numeric(12,3) not null check (cantidad > 0),
  primary key (plato_id, insumo_id),
  foreign key (plato_id, negocio_id) references platos (id, negocio_id),
  foreign key (insumo_id, negocio_id) references insumos (id, negocio_id)
);

-- Libro de movimientos: no se edita ni se borra. `cantidad` lleva signo (consumo = negativo).
create table movimientos_insumo (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  insumo_id uuid not null,
  comanda_item_id uuid,
  tipo text not null check (tipo in ('compra', 'ajuste', 'consumo')),
  cantidad numeric(12,3) not null check (cantidad <> 0),
  nota text not null default '' check (length(nota) <= 120),
  creado_por uuid references auth.users(id),
  creado_en timestamptz not null default now(),
  foreign key (insumo_id, negocio_id) references insumos (id, negocio_id),
  foreign key (comanda_item_id, negocio_id) references comanda_items (id, negocio_id)
);
create index movimientos_insumo_idx on movimientos_insumo (insumo_id, creado_en desc);

create function movimientos_inmutables() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Los movimientos de insumos no se editan ni se borran' using errcode = '42501';
end;
$$;
revoke execute on function movimientos_inmutables() from public, anon, authenticated;
create trigger movimientos_sin_cambios before update or delete on movimientos_insumo
  for each row execute function movimientos_inmutables();
create trigger movimientos_sin_vaciar before truncate on movimientos_insumo
  for each statement execute function movimientos_inmutables();

create table pagos_mesa (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  servicio_id uuid not null,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  iva numeric(10,2) not null check (iva >= 0),
  monto numeric(10,2) not null check (monto > 0),
  metodo_pago text not null check (metodo_pago in ('efectivo', 'tarjeta', 'transferencia')),
  creado_por uuid not null references auth.users(id),
  creado_en timestamptz not null default now(),
  unique (servicio_id),
  foreign key (servicio_id, negocio_id) references servicios_mesa (id, negocio_id)
);

-- ============================================================
-- RLS: costos, insumos y cobros solo para gerencia (README, Roles)
-- ============================================================
alter table insumos enable row level security;
alter table recetas enable row level security;
alter table movimientos_insumo enable row level security;
alter table pagos_mesa enable row level security;
create policy insumos_lectura on insumos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
create policy recetas_lectura on recetas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
create policy movimientos_lectura on movimientos_insumo for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
create policy pagos_lectura on pagos_mesa for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');

revoke all on insumos, recetas, movimientos_insumo, pagos_mesa from anon;
revoke insert, update, delete on insumos, recetas, movimientos_insumo, pagos_mesa from authenticated;

-- ============================================================
-- Gerencia: insumos, stock y recetas
-- ============================================================
create function guardar_insumo(
  p_id uuid, p_nombre text, p_unidad text, p_costo numeric, p_stock_minimo numeric, p_activo boolean default true
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid := p_id;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_nombre is null or length(btrim(p_nombre)) not between 1 and 80 or p_unidad not in ('g', 'ml', 'u')
     or p_costo is null or p_costo < 0 or p_costo >= 100000 or p_stock_minimo is null or p_stock_minimo < 0 then
    raise exception 'Datos del insumo no válidos' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.insumos (negocio_id, nombre, unidad, costo_unitario, stock_minimo, activo)
    values (v_negocio, btrim(p_nombre), p_unidad, p_costo, p_stock_minimo, coalesce(p_activo, true))
    returning id into v_id;
    perform public.registrar_auditoria('insumo_creado', 'insumos', v_id, null);
  else
    update public.insumos
      set nombre = btrim(p_nombre), unidad = p_unidad, costo_unitario = p_costo,
          stock_minimo = p_stock_minimo, activo = coalesce(p_activo, true)
      where id = p_id and negocio_id = v_negocio;
    if not found then
      raise exception 'Insumo no encontrado' using errcode = 'P0002';
    end if;
    perform public.registrar_auditoria('insumo_editado', 'insumos', v_id, null);
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Ya existe un insumo con ese nombre' using errcode = '23505';
end;
$$;

create function ajustar_stock(p_insumo uuid, p_cantidad numeric, p_tipo text, p_nota text default '') returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_stock numeric;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_tipo not in ('compra', 'ajuste') or p_cantidad is null or p_cantidad = 0
     or (p_tipo = 'compra' and p_cantidad < 0) or abs(p_cantidad) >= 1000000
     or length(coalesce(p_nota, '')) > 120 then
    raise exception 'Cantidad o tipo no válidos' using errcode = '22023';
  end if;
  update public.insumos set stock = stock + p_cantidad
  where id = p_insumo and negocio_id = v_negocio returning stock into v_stock;
  if not found then
    raise exception 'Insumo no encontrado' using errcode = 'P0002';
  end if;
  insert into public.movimientos_insumo (negocio_id, insumo_id, tipo, cantidad, nota, creado_por)
  values (v_negocio, p_insumo, p_tipo, p_cantidad, btrim(coalesce(p_nota, '')), (select auth.uid()));
  perform public.registrar_auditoria('stock_ajustado', 'insumos', p_insumo,
    jsonb_build_object('tipo', p_tipo, 'cantidad', p_cantidad));
  return v_stock;
end;
$$;

-- Cantidad 0 quita el ingrediente de la receta
create function guardar_receta(p_plato uuid, p_insumo uuid, p_cantidad numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_cantidad is null or p_cantidad < 0 or p_cantidad >= 1000000 then
    raise exception 'Cantidad no válida' using errcode = '22023';
  end if;
  perform 1 from public.platos where id = p_plato and negocio_id = v_negocio;
  if not found then raise exception 'Plato no encontrado' using errcode = 'P0002'; end if;
  perform 1 from public.insumos where id = p_insumo and negocio_id = v_negocio;
  if not found then raise exception 'Insumo no encontrado' using errcode = 'P0002'; end if;

  if p_cantidad = 0 then
    delete from public.recetas where plato_id = p_plato and insumo_id = p_insumo and negocio_id = v_negocio;
  else
    insert into public.recetas (negocio_id, plato_id, insumo_id, cantidad)
    values (v_negocio, p_plato, p_insumo, p_cantidad)
    on conflict (plato_id, insumo_id) do update set cantidad = excluded.cantidad;
  end if;
  perform public.registrar_auditoria('receta_cambiada', 'platos', p_plato, null);
end;
$$;

-- El costo de cada plato sale de su receta
create function costeo_platos() returns table (
  plato_id uuid, nombre text, precio numeric, costo numeric, ingredientes int, porciones int
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
  select p.id, p.nombre, p.precio,
         coalesce(sum(r.cantidad * i.costo_unitario), 0)::numeric(10,2),
         count(r.insumo_id)::int,
         case when count(r.insumo_id) = 0 then null
              else greatest(0, floor(min(i.stock / r.cantidad)))::int end
  from public.platos p
  left join public.recetas r on r.plato_id = p.id and r.negocio_id = p.negocio_id
  left join public.insumos i on i.id = r.insumo_id and i.negocio_id = r.negocio_id
  where p.negocio_id = v_negocio and p.activo
  group by p.id, p.nombre, p.precio, p.orden, p.categoria_id
  order by p.categoria_id, p.orden;
end;
$$;

-- ============================================================
-- Cuenta y cierre de mesa
-- ============================================================
create function cuenta_servicio(p_servicio uuid) returns table (subtotal numeric, iva numeric, total numeric)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_pct numeric;
  v_sub numeric;
begin
  if v_negocio is null or public.mi_rol() not in ('mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  perform 1 from public.servicios_mesa where id = p_servicio and negocio_id = v_negocio;
  if not found then raise exception 'Mesa no encontrada' using errcode = 'P0002'; end if;
  select iva_pct into v_pct from public.negocios where id = v_negocio;
  select coalesce(sum(i.cantidad * pr.precio_unitario), 0) into v_sub
  from public.comandas c
  join public.comanda_items i on i.comanda_id = c.id and i.negocio_id = c.negocio_id and not i.anulado
  join public.comanda_precios pr on pr.item_id = i.id
  where c.servicio_id = p_servicio and c.negocio_id = v_negocio and c.estado <> 'anulada';
  subtotal := round(v_sub, 2);
  iva := round(v_sub * v_pct / 100, 2);
  total := subtotal + iva;
  return next;
end;
$$;

create function pedir_cuenta(p_servicio uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  update public.servicios_mesa set cuenta_pedida_en = coalesce(cuenta_pedida_en, now())
  where id = p_servicio and negocio_id = v_negocio and estado = 'abierto';
  if not found then raise exception 'La mesa no está abierta' using errcode = 'P0002'; end if;
end;
$$;

-- Cobra, libera la mesa, descuenta insumos y avisa de agotados
create function cerrar_mesa(p_servicio uuid, p_metodo text) returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_serv public.servicios_mesa%rowtype;
  v_c record;
  v_x record;
  v_afectados uuid[] := '{}';
  v_agotado record;
  v_n_agotados int := 0;
begin
  if v_negocio is null or public.mi_rol() not in ('mesero', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_metodo not in ('efectivo', 'tarjeta', 'transferencia') then
    raise exception 'Forma de pago no válida' using errcode = '22023';
  end if;
  select * into v_serv from public.servicios_mesa
  where id = p_servicio and negocio_id = v_negocio and estado = 'abierto' for update;
  if not found then
    raise exception 'La mesa no está abierta' using errcode = 'P0002';
  end if;
  -- No se cierra con platos todavía en camino
  perform 1 from public.comandas where servicio_id = p_servicio and estado not in ('servida', 'anulada');
  if found then
    raise exception 'Hay comandas sin servir' using errcode = '22023';
  end if;

  select * into v_c from public.cuenta_servicio(p_servicio);
  if v_c.total > 0 then
    insert into public.pagos_mesa (negocio_id, servicio_id, subtotal, iva, monto, metodo_pago, creado_por)
    values (v_negocio, p_servicio, v_c.subtotal, v_c.iva, v_c.total, p_metodo, (select auth.uid()));
  end if;

  -- Descuento de insumos según la receta de cada plato servido
  for v_x in
    select i.id as item_id, r.insumo_id, r.cantidad * i.cantidad as gasto
    from public.comandas c
    join public.comanda_items i on i.comanda_id = c.id and i.negocio_id = c.negocio_id and not i.anulado
    join public.recetas r on r.plato_id = i.plato_id and r.negocio_id = i.negocio_id
    where c.servicio_id = p_servicio and c.negocio_id = v_negocio and c.estado = 'servida'
  loop
    update public.insumos set stock = stock - v_x.gasto where id = v_x.insumo_id;
    insert into public.movimientos_insumo (negocio_id, insumo_id, comanda_item_id, tipo, cantidad, creado_por)
    values (v_negocio, v_x.insumo_id, v_x.item_id, 'consumo', -v_x.gasto, (select auth.uid()));
    v_afectados := array_append(v_afectados, v_x.insumo_id);
  end loop;

  -- Aviso de agotado: un plato que ya no alcanza para una porción sale de la carta
  for v_agotado in
    update public.platos p set disponible = false
    where p.negocio_id = v_negocio and p.activo and p.disponible
      and exists (select 1 from public.recetas r join public.insumos i on i.id = r.insumo_id and i.negocio_id = r.negocio_id
                  where r.plato_id = p.id and r.insumo_id = any(v_afectados) and i.stock < r.cantidad)
    returning p.id
  loop
    perform public.registrar_auditoria('plato_agotado_auto', 'platos', v_agotado.id, null);
    v_n_agotados := v_n_agotados + 1;
  end loop;

  update public.servicios_mesa set estado = 'cerrado', cerrado_en = now() where id = p_servicio;
  if v_serv.reserva_id is not null then
    update public.reservas set estado = 'cerrada' where id = v_serv.reserva_id and estado = 'sentada';
  end if;

  perform public.registrar_auditoria('mesa_cerrada', 'servicios_mesa', p_servicio,
    jsonb_build_object('total', v_c.total, 'metodo', p_metodo, 'agotados', v_n_agotados));
  return v_c.total;
end;
$$;

-- El plano distingue «cuenta pedida»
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
      when exists (select 1 from public.servicios_mesa s where s.mesa_id = m.id and s.estado = 'abierto'
                   and s.cuenta_pedida_en is not null) then 'cuenta'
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

revoke execute on function guardar_insumo(uuid, text, text, numeric, numeric, boolean) from public, anon;
revoke execute on function ajustar_stock(uuid, numeric, text, text) from public, anon;
revoke execute on function guardar_receta(uuid, uuid, numeric) from public, anon;
revoke execute on function costeo_platos() from public, anon;
revoke execute on function cuenta_servicio(uuid) from public, anon;
revoke execute on function pedir_cuenta(uuid) from public, anon;
revoke execute on function cerrar_mesa(uuid, text) from public, anon;
revoke execute on function plano_salon() from public, anon;
grant execute on function guardar_insumo(uuid, text, text, numeric, numeric, boolean) to authenticated;
grant execute on function ajustar_stock(uuid, numeric, text, text) to authenticated;
grant execute on function guardar_receta(uuid, uuid, numeric) to authenticated;
grant execute on function costeo_platos() to authenticated;
grant execute on function cuenta_servicio(uuid) to authenticated;
grant execute on function pedir_cuenta(uuid) to authenticated;
grant execute on function cerrar_mesa(uuid, text) to authenticated;
grant execute on function plano_salon() to authenticated;
