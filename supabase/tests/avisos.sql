-- Pruebas de avisos (S6): se encolan con celular, se descartan al cancelar, roles y aislamiento. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_anf uuid := gen_random_uuid();
  v_mes uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_neg_b uuid := gen_random_uuid();
  v_mesa uuid;
  v_t timestamptz := date_trunc('hour', now()) + interval '14 days';
  v_r1 uuid; v_r2 uuid; v_a uuid;
  v_n bigint;
begin
  select id into v_mesa from mesas where codigo = 'T4';
  insert into auth.users (id, email) values (v_anf, 'anf4@example.com'), (v_mes, 'mes4@example.com'), (v_ger_b, 'gb4@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_anf, v_neg, 'Anfitrión', 'anfitrion'), (v_mes, v_neg, 'Mesero', 'mesero');
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B', 'negocio-b-s6');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');

  -- Con celular se encola; sin celular, no
  insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, origen)
  values (v_neg, v_mesa, 'Con celular', '593990004444', 2, tstzrange(v_t, v_t + interval '105 minutes'), 'confirmada', 'panel') returning id into v_r1;
  insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, origen)
  values (v_neg, v_mesa, 'Sin celular', null, 2, tstzrange(v_t + interval '3 hours', v_t + interval '285 minutes'), 'confirmada', 'panel') returning id into v_r2;
  select count(*) into v_n from avisos where reserva_id = v_r1 and estado = 'pendiente';
  assert v_n = 1, 'la reserva con celular no deja aviso';
  select count(*) into v_n from avisos where reserva_id = v_r2;
  assert v_n = 0, 'una reserva sin celular deja aviso';

  -- Roles
  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from avisos;
  assert v_n = 0, 'el mesero ve avisos';
  select id into v_a from (select 1) x, lateral (select null::uuid as id) y;
  begin
    perform marcar_aviso(gen_random_uuid(), 'enviado');
    assert false, 'el mesero marca avisos';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_anf, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select id into v_a from avisos where reserva_id = v_r1;
  assert v_a is not null, 'el anfitrión no ve el aviso';
  begin
    perform marcar_aviso(v_a, 'otro');
    assert false, 'estado inventado';
  exception when invalid_parameter_value then null;
  end;
  perform marcar_aviso(v_a, 'enviado');
  begin
    perform marcar_aviso(v_a, 'enviado');
    assert false, 'se marca dos veces';
  exception when no_data_found then null;
  end;
  reset role;
  assert (select estado from avisos where id = v_a) = 'enviado', 'el aviso no queda enviado';
  assert exists (select 1 from auditoria where accion = 'aviso_enviado' and registro_id = v_a), 'no se audita el envío';

  -- Cancelar una reserva descarta su aviso pendiente
  insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, origen)
  values (v_neg, v_mesa, 'A cancelar', '593990005555', 2, tstzrange(v_t + interval '5 hours', v_t + interval '405 minutes'), 'pendiente', 'panel') returning id into v_r2;
  assert (select estado from avisos where reserva_id = v_r2) = 'pendiente', 'no se encola la pendiente';
  update reservas set estado = 'cancelada' where id = v_r2;
  assert (select estado from avisos where reserva_id = v_r2) = 'descartado', 'cancelar no descarta el aviso';

  -- Aislamiento
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from avisos;
  assert v_n = 0, 'otro negocio ve avisos';
  begin
    perform marcar_aviso(v_a, 'descartado');
    assert false, 'otro negocio marca avisos ajenos';
  exception when no_data_found then null;
  end;
  reset role;
end $$;

select 'ok: avisos';
rollback;
