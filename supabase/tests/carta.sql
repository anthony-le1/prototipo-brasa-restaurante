-- Pruebas de la carta (S2): sitio público, permisos por rol y aislamiento. Terminan en rollback.
begin;

do $$
declare
  v_neg_a uuid := '11111111-1111-1111-1111-111111111111';
  v_ger_a uuid := '22222222-2222-2222-2222-222222222222';
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_mes uuid := gen_random_uuid();
  v_coc uuid := gen_random_uuid();
  v_cat_a uuid;
  v_cat_b uuid := gen_random_uuid();
  v_plato uuid;
  v_n bigint;
  v_txt text;
  v_ok boolean;
begin
  select id into v_cat_a from categorias_carta where negocio_id = v_neg_a and nombre = 'Principales';
  select id into v_plato from platos where nombre = 'Pulpo al carbón';

  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-prueba');
  insert into auth.users (id, email) values (v_ger_b, 'ger-b@example.com'), (v_mes, 'mes@example.com'), (v_coc, 'coc@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values
    (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia'),
    (v_mes, v_neg_a, 'Mesero', 'mesero'),
    (v_coc, v_neg_a, 'Cocina', 'cocina');
  insert into categorias_carta (id, negocio_id, nombre) values (v_cat_b, v_neg_b, 'Categoría B');

  -- 1. Sitio público: anon lee la carta, solo lo disponible, y nada más
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) into v_n from web_carta where negocio = 'brasa-demo';
  assert v_n = 7, format('anon ve %s platos y debían ser 7 (uno agotado)', v_n);
  select count(*) into v_n from web_carta where nombre = 'Ceviche de corvina';
  assert v_n = 0, 'un plato agotado aparece en la web';
  select count(*) into v_n from web_horario where negocio = 'brasa-demo';
  assert v_n = 6, 'el horario público no tiene 6 días';
  select count(*) into v_n from web_negocio;
  assert v_n >= 1, 'anon no ve el negocio';
  begin
    perform 1 from platos;
    assert false, 'anon lee la tabla platos';
  exception when insufficient_privilege then null;
  end;
  begin
    update web_negocio set nombre = 'x';
    assert false, 'anon modifica una vista';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- Las vistas no exponen lo interno
  select string_agg(column_name, ',') into v_txt from information_schema.columns
    where table_name in ('web_carta', 'web_negocio', 'web_horario') and column_name in ('negocio_id', 'costo', 'activo', 'disponible');
  assert v_txt is null, 'las vistas web exponen columnas internas: ' || v_txt;

  -- 2. Un negocio sin el módulo «carta» no publica carta
  update negocio_modulos set activo = false where negocio_id = v_neg_a and modulo_codigo = 'carta';
  select count(*) into v_n from web_carta where negocio = 'brasa-demo';
  assert v_n = 0, 'la carta se publica sin el módulo contratado';
  update negocio_modulos set activo = true where negocio_id = v_neg_a and modulo_codigo = 'carta';

  -- 3. Agotar y volver a disponer: la web cambia al instante
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform cambiar_disponibilidad_plato(v_plato, false);
  reset role;
  select count(*) into v_n from web_carta where id = v_plato;
  assert v_n = 0, 'el plato agotado sigue en la web';
  set local role authenticated;
  perform cambiar_disponibilidad_plato(v_plato, true);
  reset role;
  select count(*) into v_n from web_carta where id = v_plato;
  assert v_n = 1, 'el plato disponible no vuelve a la web';

  -- 4. Crear y editar, con el precio en la auditoría
  set local role authenticated;
  v_plato := guardar_plato(null, v_cat_a, null, 'Plato nuevo', 'Prueba', 12.50, array['gluten'], true);
  perform guardar_plato(v_plato, v_cat_a, null, 'Plato nuevo', 'Prueba', 13.00, array['gluten'], true);
  begin
    perform guardar_plato(null, v_cat_a, null, 'Malo', '', -1, '{}', true);
    assert false, 'se acepta un precio negativo';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform guardar_plato(null, v_cat_a, null, 'Malo', '', 5, array['inventado'], true);
    assert false, 'se acepta un alérgeno inventado';
  exception when check_violation then null;
  end;
  begin
    perform guardar_plato(null, v_cat_b, null, 'Cruzado', '', 5, '{}', true);
    assert false, 'se usa una categoría de otro negocio';
  exception when no_data_found then null;
  end;
  reset role;
  select detalle::text into v_txt from auditoria where accion = 'plato_editado' and registro_id = v_plato;
  assert v_txt like '%precio%' and v_txt like '%13.00%', 'el cambio de precio no queda en la auditoría';

  -- 5. Roles: mesero lee platos pero no escribe; cocina no ve precios
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from platos;
  assert v_n > 0, 'el mesero no lee la carta';
  begin
    perform cambiar_disponibilidad_plato(v_plato, false);
    assert false, 'un mesero cambia la disponibilidad';
  exception when insufficient_privilege then null;
  end;
  begin
    update platos set precio = 1;
    assert false, 'un mesero cambia precios directamente';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_coc, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from platos;
  assert v_n = 0, 'cocina ve los precios';
  reset role;

  -- 6. Aislamiento: la gerencia de B no ve ni toca la carta de A
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from platos where negocio_id = v_neg_a;
  assert v_n = 0, 'otro negocio ve platos ajenos';
  begin
    perform cambiar_disponibilidad_plato(v_plato, false);
    assert false, 'otro negocio cambia un plato ajeno';
  exception when no_data_found then null;
  end;
  begin
    perform guardar_plato(v_plato, v_cat_b, null, 'Robado', '', 1, '{}', true);
    assert false, 'otro negocio edita un plato ajeno';
  exception when no_data_found then null;
  end;
  reset role;

  -- 7. La llave compuesta impide cruzar categorías entre negocios, incluso desde la base
  begin
    insert into platos (negocio_id, categoria_id, nombre, precio) values (v_neg_b, v_cat_a, 'Cruce', 1);
    assert false, 'un plato de B apunta a una categoría de A';
  exception when foreign_key_violation then null;
  end;

  -- 8. Funciones cerradas a anon
  assert not has_function_privilege('anon', 'guardar_plato(uuid,uuid,uuid,text,text,numeric,text[],boolean)', 'execute'),
    'anon puede guardar platos';
  assert not has_function_privilege('anon', 'cambiar_disponibilidad_plato(uuid,boolean)', 'execute'),
    'anon puede cambiar disponibilidad';
end;
$$;

select 'ok: carta';
rollback;
