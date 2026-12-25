-- Pruebas de comandas (S4): mesa abierta, platos válidos, precios copiados, cocina sin precios y roles. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_mes uuid := gen_random_uuid();
  v_coc uuid := gen_random_uuid();
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_m1 uuid; v_m2 uuid;
  v_serv uuid; v_com uuid; v_com2 uuid;
  v_pl1 uuid; v_pl2 uuid; v_agotado uuid;
  v_precio numeric;
  v_item1 uuid; v_item2 uuid;
  v_n bigint;
  v_txt text;
  v_cod text;
begin
  -- Mesas sin servicio abierto, para no depender de lo que alguien haya probado a mano
  select id into v_m1 from mesas m where not exists (select 1 from servicios_mesa s where s.mesa_id = m.id and s.estado = 'abierto') order by codigo limit 1;
  select id into v_m2 from mesas m where id <> v_m1 and not exists (select 1 from servicios_mesa s where s.mesa_id = m.id and s.estado = 'abierto') order by codigo limit 1;
  select codigo into v_cod from mesas where id = v_m1;
  select id, precio into v_pl1, v_precio from platos where disponible and activo and partida_id is not null order by nombre limit 1;
  select id into v_pl2 from platos where disponible and activo and partida_id is not null and id <> v_pl1 order by nombre limit 1;
  select id into v_agotado from platos where not disponible limit 1;

  insert into auth.users (id, email) values (v_mes, 'mes2@example.com'), (v_coc, 'coc2@example.com'), (v_ger_b, 'gb2@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_mes, v_neg, 'Mesero', 'mesero'), (v_coc, v_neg, 'Cocina', 'cocina');
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B', 'negocio-b-s4');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');

  -- Mesero: abre la mesa y envía una comanda
  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_serv := abrir_mesa(v_m1);
  begin
    perform abrir_mesa(v_m1);
    assert false, 'una mesa se abre dos veces';
  exception when unique_violation then null;
  end;
  begin
    perform enviar_comanda(v_serv, jsonb_build_array(jsonb_build_object('plato_id', v_agotado, 'cantidad', 1)));
    assert false, 'se pidió un plato agotado';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform enviar_comanda(v_serv, '[]'::jsonb);
    assert false, 'comanda vacía aceptada';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform enviar_comanda(v_serv, jsonb_build_array(jsonb_build_object('plato_id', v_pl1, 'cantidad', 0)));
    assert false, 'cantidad cero aceptada';
  exception when invalid_parameter_value then null;
  end;
  v_com := enviar_comanda(v_serv, jsonb_build_array(
    jsonb_build_object('plato_id', v_pl1, 'cantidad', 2, 'nota', 'sin maní (prueba)'),
    jsonb_build_object('plato_id', v_pl2, 'cantidad', 1)));
  select count(*) into v_n from comanda_items where comanda_id = v_com;
  assert v_n = 2, 'la comanda no guardó sus platos';
  assert (select estado from comandas where id = v_com) = 'enviada', 'la comanda no nace enviada';
  assert (select precio_unitario from comanda_precios where item_id = (select id from comanda_items where comanda_id = v_com and plato_id = v_pl1)) = v_precio,
    'el precio no se copió de la carta';
  v_com2 := enviar_comanda(v_serv, jsonb_build_array(jsonb_build_object('plato_id', v_pl2, 'cantidad', 1)));
  assert (select numero from comandas where id = v_com2) = 2, 'el número de comanda no avanza';
  -- No se puede escribir directo en las tablas
  begin
    insert into comandas (negocio_id, servicio_id, numero, enviada_por) values (v_neg, v_serv, 9, v_mes);
    assert false, 'el mesero inserta comandas sin la función';
  exception when insufficient_privilege then null;
  end;
  begin
    perform marcar_listo((select id from comanda_items where comanda_id = v_com limit 1));
    assert false, 'el mesero marca platos listos';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- El precio ya no cambia si la carta cambia después
  update platos set precio = precio + 5 where id = v_pl1;
  assert (select precio_unitario from comanda_precios where item_id = (select id from comanda_items where comanda_id = v_com and plato_id = v_pl1)) = v_precio,
    'un cambio de la carta alteró una comanda ya enviada';

  -- Cocina: ve platos con su mesa, no ve precios ni reservas ni la carta
  perform set_config('request.jwt.claims', json_build_object('sub', v_coc, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from pantalla_cocina() where comanda_id = v_com;
  assert v_n = 2, 'cocina no ve los platos de la pantalla';
  assert (select mesa from pantalla_cocina() where comanda_id = v_com limit 1) = v_cod, 'la pantalla no muestra la mesa';
  select count(*) into v_n from comanda_precios;
  assert v_n = 0, 'cocina lee precios de comandas';
  select count(*) into v_n from platos;
  assert v_n = 0, 'cocina lee la carta';
  select count(*) into v_n from reservas;
  assert v_n = 0, 'cocina lee reservas';
  begin
    perform enviar_comanda(v_serv, jsonb_build_array(jsonb_build_object('plato_id', v_pl1, 'cantidad', 1)));
    assert false, 'cocina envía comandas';
  exception when insufficient_privilege then null;
  end;
  begin
    perform marcar_servida(v_com);
    assert false, 'cocina marca servida';
  exception when insufficient_privilege then null;
  end;
  select id into v_item1 from comanda_items where comanda_id = v_com and plato_id = v_pl1;
  select id into v_item2 from comanda_items where comanda_id = v_com and plato_id = v_pl2;
  assert marcar_listo(v_item1) = 'en_preparacion', 'un plato listo no deja la comanda en preparación';
  assert marcar_listo(v_item1) = 'en_preparacion', 'marcar dos veces cambia el estado';
  assert marcar_listo(v_item2) = 'lista', 'la comanda no queda lista con todos sus platos';
  reset role;

  -- Mesero: sirve; gerencia: solo anula lo recién enviado
  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  perform marcar_servida(v_com);
  begin
    perform marcar_servida(v_com);
    assert false, 'se sirve dos veces';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform anular_comanda(v_com2, 'No la quiere');
    assert false, 'un mesero anula comandas';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  begin
    perform anular_comanda(v_com, 'Ya servida');
    assert false, 'se anula una comanda servida';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform anular_comanda(v_com2, '');
    assert false, 'se anula sin motivo';
  exception when invalid_parameter_value then null;
  end;
  perform anular_comanda(v_com2, 'Cliente cambió de idea');
  assert (select count(*) from pantalla_cocina() where comanda_id = v_com2) = 0, 'una comanda anulada sigue en cocina';
  reset role;
  assert (select detalle->>'motivo' from auditoria where accion = 'comanda_anulada' order by creado_en desc limit 1) = 'Cliente cambió de idea',
    'la anulación no queda auditada con su motivo';

  -- El plano marca la mesa abierta como ocupada, sin datos personales
  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select estado from plano_salon() where mesa_id = v_m1) = 'ocupada', 'la mesa abierta no sale ocupada';
  reset role;

  -- Aislamiento: otro negocio no ve ni toca nada
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from comandas;
  assert v_n = 0, 'otro negocio ve comandas';
  select count(*) into v_n from servicios_mesa;
  assert v_n = 0, 'otro negocio ve servicios';
  begin
    perform enviar_comanda(v_serv, jsonb_build_array(jsonb_build_object('plato_id', v_pl1, 'cantidad', 1)));
    assert false, 'otro negocio envía comandas a una mesa ajena';
  exception when no_data_found then null;
  end;
  begin
    perform abrir_mesa(v_m2);
    assert false, 'otro negocio abre una mesa ajena';
  exception when no_data_found then null;
  end;
  reset role;

  -- Al cerrar el servicio se borran las notas (pueden ser alergias)
  update servicios_mesa set estado = 'cerrado', cerrado_en = now() where id = v_serv;
  select count(*) into v_n from comanda_items where nota <> '' and comanda_id in (select id from comandas where servicio_id = v_serv);
  assert v_n = 0, 'las notas sobreviven al cierre de la mesa';
end $$;

select 'ok: comandas';
rollback;
