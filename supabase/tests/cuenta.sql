-- Pruebas de cuenta, recetas e insumos (S5): el costo sale de la receta, el cierre cobra y descuenta. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_mes uuid := gen_random_uuid();
  v_coc uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_neg_b uuid := gen_random_uuid();
  v_mesa uuid; v_serv uuid; v_com uuid;
  v_lomo uuid; v_choc uuid; v_ins_lomo uuid; v_ins_choc uuid;
  v_precio_lomo numeric; v_precio_choc numeric;
  v_item uuid;
  v_stock_antes numeric;
  v_c record;
  v_n bigint;
  v_total numeric;
begin
  select id, precio into v_lomo, v_precio_lomo from platos where nombre like 'Lomo%';
  select id, precio into v_choc, v_precio_choc from platos where nombre like 'Chocolate%';
  select id into v_ins_lomo from insumos where nombre = 'Lomo de res';
  select id into v_ins_choc from insumos where nombre = 'Chocolate de Vinces';
  select id into v_mesa from mesas m where not exists (select 1 from servicios_mesa s where s.mesa_id = m.id and s.estado = 'abierto') order by codigo desc limit 1;

  insert into auth.users (id, email) values (v_mes, 'mes3@example.com'), (v_coc, 'coc3@example.com'), (v_ger_b, 'gb3@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_mes, v_neg, 'Mesero', 'mesero'), (v_coc, v_neg, 'Cocina', 'cocina');
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B', 'negocio-b-s5');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');

  -- 1. LA REGLA: el costo del plato sale de la receta (y cambia si cambia el insumo)
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select * into v_c from costeo_platos() where plato_id = v_lomo;
  assert v_c.costo = 4.84, format('costo del lomo = %s, esperado 4.84 (220 g × 0,022)', v_c.costo);
  assert v_c.ingredientes = 1, 'el lomo no cuenta su ingrediente';
  perform guardar_insumo(v_ins_lomo, 'Lomo de res', 'g', 0.030, 1000);
  select * into v_c from costeo_platos() where plato_id = v_lomo;
  assert v_c.costo = 6.60, 'el costo no sigue al costo del insumo';
  perform guardar_receta(v_lomo, v_ins_lomo, 100);
  select * into v_c from costeo_platos() where plato_id = v_lomo;
  assert v_c.costo = 3.00, 'el costo no sigue a la receta';
  perform guardar_receta(v_lomo, v_ins_lomo, 220);
  perform guardar_insumo(v_ins_lomo, 'Lomo de res', 'g', 0.022, 1000);

  -- Validaciones de gerencia
  begin
    perform ajustar_stock(v_ins_lomo, -5, 'compra');
    assert false, 'una compra con cantidad negativa';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform guardar_insumo(null, 'Lomo de res', 'g', 1, 1);
    assert false, 'insumo repetido';
  exception when unique_violation then null;
  end;
  begin
    perform guardar_insumo(null, 'Algo', 'kg', 1, 1);
    assert false, 'unidad inventada';
  exception when invalid_parameter_value then null;
  end;
  perform ajustar_stock(v_ins_choc, 10, 'ajuste', 'conteo');
  perform ajustar_stock(v_ins_choc, -10, 'ajuste', 'conteo');
  reset role;
  select count(*) into v_n from movimientos_insumo where insumo_id = v_ins_choc and tipo = 'ajuste';
  assert v_n = 2, 'los ajustes no dejan movimientos';
  begin
    update movimientos_insumo set cantidad = 1 where insumo_id = v_ins_choc;
    assert false, 'un movimiento se edita';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from movimientos_insumo;
    assert false, 'los movimientos se borran';
  exception when insufficient_privilege then null;
  end;

  -- 2. Mesero y cocina no ven costos, insumos ni cobros, ni administran
  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from insumos;
  assert v_n = 0, 'el mesero ve insumos';
  select count(*) into v_n from recetas;
  assert v_n = 0, 'el mesero ve recetas';
  begin
    perform costeo_platos();
    assert false, 'el mesero ve costos';
  exception when insufficient_privilege then null;
  end;
  begin
    perform ajustar_stock(v_ins_lomo, 10, 'compra');
    assert false, 'el mesero ajusta stock';
  exception when insufficient_privilege then null;
  end;

  -- 3. Cuenta y cierre
  v_serv := abrir_mesa(v_mesa);
  v_com := enviar_comanda(v_serv, jsonb_build_array(
    jsonb_build_object('plato_id', v_lomo, 'cantidad', 2),
    jsonb_build_object('plato_id', v_choc, 'cantidad', 1, 'nota', 'sin nueces (prueba)')));
  select * into v_c from cuenta_servicio(v_serv);
  assert v_c.subtotal = 2 * v_precio_lomo + v_precio_choc, 'el subtotal no suma los platos';
  assert v_c.iva = round(v_c.subtotal * 0.15, 2), 'el IVA no es el 15 %';
  assert v_c.total = v_c.subtotal + v_c.iva, 'el total no suma subtotal e IVA';
  v_total := v_c.total;
  begin
    perform cerrar_mesa(v_serv, 'efectivo');
    assert false, 'se cierra con comandas sin servir';
  exception when invalid_parameter_value then null;
  end;
  perform pedir_cuenta(v_serv);
  assert (select estado from plano_salon() where mesa_id = v_mesa) = 'cuenta', 'el plano no marca la cuenta pedida';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_coc, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform cerrar_mesa(v_serv, 'efectivo');
    assert false, 'cocina cobra';
  exception when insufficient_privilege then null;
  end;
  for v_item in select id from comanda_items where comanda_id = v_com loop
    perform marcar_listo(v_item);
  end loop;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  perform marcar_servida(v_com);
  begin
    perform cerrar_mesa(v_serv, 'cheque');
    assert false, 'forma de pago inventada';
  exception when invalid_parameter_value then null;
  end;
  reset role;

  select stock into v_stock_antes from insumos where id = v_ins_lomo;
  -- El lomo queda justo por debajo de una porción para probar el aviso de agotado
  update insumos set stock = 440 + 100 where id = v_ins_lomo;
  v_stock_antes := 540;

  set local role authenticated;
  assert cerrar_mesa(v_serv, 'tarjeta') = v_total, 'cerrar_mesa no devuelve el total cobrado';
  begin
    perform cerrar_mesa(v_serv, 'efectivo');
    assert false, 'se cierra dos veces';
  exception when no_data_found then null;
  end;
  reset role;

  assert (select monto from pagos_mesa where servicio_id = v_serv) = v_total, 'el pago no guarda el total';
  assert (select estado from servicios_mesa where id = v_serv) = 'cerrado', 'el servicio no se cierra';
  assert (select stock from insumos where id = v_ins_lomo) = v_stock_antes - 440, 'el stock no baja según la receta';
  select count(*) into v_n from movimientos_insumo where tipo = 'consumo' and comanda_item_id in (select id from comanda_items where comanda_id = v_com);
  assert v_n = 2, 'el cierre no deja un movimiento por insumo';
  assert (select disponible from platos where id = v_lomo) = false, 'el plato que ya no alcanza no se marca agotado';
  assert (select disponible from platos where id = v_choc) = true, 'se agotó un plato que sí alcanza';
  assert exists (select 1 from auditoria where accion = 'plato_agotado_auto' and registro_id = v_lomo), 'el agotado automático no se audita';
  select count(*) into v_n from comanda_items where nota <> '' and comanda_id = v_com;
  assert v_n = 0, 'las notas sobreviven al cierre';

  -- 4. Aislamiento
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from insumos;
  assert v_n = 0, 'otro negocio ve insumos';
  select count(*) into v_n from pagos_mesa;
  assert v_n = 0, 'otro negocio ve cobros';
  begin
    perform ajustar_stock(v_ins_lomo, 10, 'compra');
    assert false, 'otro negocio ajusta stock ajeno';
  exception when no_data_found then null;
  end;
  begin
    perform guardar_receta(v_lomo, v_ins_lomo, 5);
    assert false, 'otro negocio cambia recetas ajenas';
  exception when no_data_found then null;
  end;
  reset role;
end $$;

select 'ok: cuenta';
rollback;
