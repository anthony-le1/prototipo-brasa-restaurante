-- Pruebas de reservas (S3): la regla principal, el sitio público, roles y aislamiento. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_anf uuid := gen_random_uuid();
  v_mes uuid := gen_random_uuid();
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_m1 uuid; v_m2 uuid; v_m8 uuid;
  v_t timestamptz := date_trunc('hour', now()) + interval '3 days';   -- futuro, lejos de las reservas de hoy
  v_r1 uuid; v_r2 uuid; v_r3 uuid;
  v_token uuid;
  v_n bigint;
  v_txt text;
  v_fecha date;
  v_dow int;
begin
  select id into v_m1 from mesas where codigo = 'M1';
  select id into v_m2 from mesas where codigo = 'M2';
  select id into v_m8 from mesas where codigo = 'M8';

  insert into auth.users (id, email) values (v_anf, 'anf@example.com'), (v_mes, 'mes@example.com'), (v_ger_b, 'gb@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_anf, v_neg, 'Anfitrión', 'anfitrion'), (v_mes, v_neg, 'Mesero', 'mesero');
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B', 'negocio-b');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');

  -- 1. LA REGLA: una mesa no se reserva dos veces en el mismo turno
  insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
  values (v_neg, v_m1, 'A', 2, tstzrange(v_t, v_t + interval '105 minutes'), 'confirmada', 'panel') returning id into v_r1;
  begin
    insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
    values (v_neg, v_m1, 'B', 2, tstzrange(v_t + interval '60 minutes', v_t + interval '165 minutes'), 'pendiente', 'panel');
    assert false, 'la misma mesa se reservó dos veces en el mismo turno';
  exception when exclusion_violation then null;
  end;
  -- Justo al terminar el primer periodo sí puede empezar otra (periodos [inicio, fin))
  insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
  values (v_neg, v_m1, 'C', 2, tstzrange(v_t + interval '105 minutes', v_t + interval '210 minutes'), 'pendiente', 'panel');
  -- Otra mesa, mismo horario: sí
  insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
  values (v_neg, v_m2, 'D', 2, tstzrange(v_t, v_t + interval '105 minutes'), 'pendiente', 'panel');
  -- Cancelada libera la mesa
  update reservas set estado = 'cancelada' where id = v_r1;
  insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
  values (v_neg, v_m1, 'E', 2, tstzrange(v_t, v_t + interval '105 minutes'), 'pendiente', 'panel');
  -- Una reserva con periodo vacío o al revés no existe
  begin
    insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
    values (v_neg, v_m8, 'F', 2, 'empty'::tstzrange, 'pendiente', 'panel');
    assert false, 'se acepta un periodo vacío';
  exception when check_violation then null;
  end;
  -- La llave compuesta impide usar una mesa de otro negocio
  begin
    insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, origen)
    values (v_neg_b, v_m8, 'G', 2, tstzrange(v_t, v_t + interval '1 hour'), 'pendiente', 'panel');
    assert false, 'una reserva de B usa una mesa de A';
  exception when foreign_key_violation then null;
  end;

  -- 2. Asignación automática: la mesa más ajustada, y sin cruzar aunque se pida muchas veces
  v_r2 := insertar_reserva(v_neg, null, v_t + interval '1 day', 2, 'Auto 1', null, null, 'pendiente', 'panel');
  v_r3 := insertar_reserva(v_neg, null, v_t + interval '1 day', 2, 'Auto 2', null, null, 'pendiente', 'panel');
  assert (select mesa_id from reservas where id = v_r2) <> (select mesa_id from reservas where id = v_r3),
    'dos reservas automáticas cayeron en la misma mesa';
  assert (select puestos from mesas where id = (select mesa_id from reservas where id = v_r2)) = 2,
    'la primera no usó la mesa más ajustada';
  -- Pedir más mesas de las que hay libres para 8 personas: solo hay una de 8
  perform insertar_reserva(v_neg, null, v_t + interval '2 days', 8, 'Grupo', null, null, 'pendiente', 'panel');
  begin
    perform insertar_reserva(v_neg, null, v_t + interval '2 days', 8, 'Otro grupo', null, null, 'pendiente', 'panel');
    assert false, 'se reservó una mesa de 8 que ya estaba ocupada';
  exception when no_data_found then null;
  end;

  -- 3. Una alergia escrita en la nota se borra cuando la reserva termina
  insert into reservas (negocio_id, mesa_id, nombre, personas, periodo, estado, nota, origen)
  values (v_neg, v_m8, 'H', 2, tstzrange(v_t + interval '5 days', v_t + interval '5 days 1 hour'), 'confirmada', 'Alergia al maní', 'panel')
  returning id into v_r1;
  assert (select nota from reservas where id = v_r1) = 'Alergia al maní', 'la nota no se guardó';
  update reservas set estado = 'cerrada' where id = v_r1;
  assert (select nota from reservas where id = v_r1) is null, 'la nota con la alergia sobrevive al servicio';

  -- 4. Sitio público: solo service_role, nunca anon ni authenticated
  assert not has_function_privilege('anon', 'reservar_mesa_web(text,date,time,int,text,text,text,text,text)', 'execute'), 'anon reserva directo';
  assert not has_function_privilege('authenticated', 'reservar_mesa_web(text,date,time,int,text,text,text,text,text)', 'execute'), 'authenticated reserva por la vía pública';
  assert not has_function_privilege('anon', 'horas_disponibles_web(text,date,int)', 'execute'), 'anon consulta horas';
  assert not has_function_privilege('anon', 'reserva_por_token(uuid)', 'execute'), 'anon consulta por token';
  assert not has_function_privilege('anon', 'cancelar_reserva_web(uuid)', 'execute'), 'anon cancela';
  assert not has_function_privilege('authenticated', 'insertar_reserva(uuid,uuid,timestamptz,int,text,text,text,text,text)', 'execute'), 'authenticated llama a insertar_reserva';
  assert has_function_privilege('service_role', 'reservar_mesa_web(text,date,time,int,text,text,text,text,text)', 'execute'), 'el servidor no puede reservar';

  -- Un día abierto (martes a domingo; hoy + 7 días siempre queda a más de 60 min)
  v_fecha := ((now() at time zone 'America/Guayaquil')::date) + 7;
  v_dow := extract(dow from v_fecha)::int;
  if v_dow = 1 then v_fecha := v_fecha + 1; end if;

  set local role service_role;
  select count(*) into v_n from horas_disponibles_web('brasa-demo', v_fecha, 2);
  assert v_n > 0, 'no hay horas disponibles un día abierto';
  select count(*) into v_n from horas_disponibles_web('brasa-demo', v_fecha, 20);
  assert v_n = 0, 'hay horas para 20 personas y la mesa más grande es de 8';
  select count(*) into v_n from horas_disponibles_web('negocio-b', v_fecha, 2);
  assert v_n = 0, 'otro negocio sin módulo ofrece horas';
  v_token := reservar_mesa_web('brasa-demo', v_fecha, '20:00', 2, 'Persona web', '593990001111', 'Sin lácteos', 'borrador-2026-12', 'clave-prueba');
  assert v_token is not null, 'la reserva web no devuelve token';
  begin
    perform reservar_mesa_web('brasa-demo', v_fecha, '03:00', 2, 'Madrugada', '593990001111', null, 'v', 'clave-prueba');
    assert false, 'se reserva fuera del horario';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform reservar_mesa_web('brasa-demo', v_fecha, '20:00', 2, 'Persona web', 'no-es-celular', null, 'v', 'clave-prueba');
    assert false, 'se acepta un celular inválido';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform reservar_mesa_web('brasa-demo', current_date - 1, '20:00', 2, 'Ayer', '593990001111', null, 'v', 'clave-prueba');
    assert false, 'se reserva en el pasado';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform reservar_mesa_web('inexistente', v_fecha, '20:00', 2, 'X', '593990001111', null, 'v', 'clave-prueba');
    assert false, 'se reserva en un negocio inexistente';
  exception when insufficient_privilege then null;
  end;
  -- Límite por persona: 5 por hora (ya van 1 exitosa y 3 fallidas que también cuentan hasta validar)
  declare v_i int; v_limite boolean := false;
  begin
    for v_i in 1..8 loop
      begin
        perform reservar_mesa_web('brasa-demo', v_fecha, '12:30', 1, 'Insistente', '593990002222', null, 'v', 'clave-insistente');
      exception when program_limit_exceeded then v_limite := true; exit;
      end;
    end loop;
    assert v_limite, 'no hay límite de reservas por persona';
  end;

  -- «Mi reserva» no muestra el celular ni la nota
  select to_jsonb(r)::text into v_txt from reserva_por_token(v_token) r;
  assert v_txt is not null, 'el token no encuentra la reserva';
  assert v_txt not like '%593990001111%' and v_txt not like '%lácteos%' and v_txt not like '%Persona web%',
    'la consulta por token revela datos personales';
  assert not exists (select 1 from reserva_por_token(gen_random_uuid())), 'un token inventado devuelve algo';
  assert cancelar_reserva_web(v_token), 'no se pudo cancelar con el token';
  assert not cancelar_reserva_web(v_token), 'se canceló dos veces';
  reset role;

  select count(*) into v_n from consentimientos where finalidad = 'atender_reserva' and canal = 'web';
  assert v_n >= 1, 'la reserva web no guarda el consentimiento';
  assert (select estado from reservas where token = v_token) = 'cancelada', 'la cancelación no libera la reserva';
  assert (select nota from reservas where token = v_token) is null, 'la nota sobrevive a la cancelación';

  -- 5. Panel: roles
  perform set_config('request.jwt.claims', json_build_object('sub', v_anf, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from reservas;
  assert v_n > 0, 'el anfitrión no ve las reservas';
  v_r1 := crear_reserva(v_m8, v_t + interval '9 days', 6, 'Por teléfono', '593990003333', null, true);
  begin
    perform crear_reserva(v_m8, v_t + interval '9 days', 6, 'Cruce', '593990003333', null, true);
    assert false, 'el panel permite cruzar una mesa';
  exception when exclusion_violation then null;
  end;
  begin
    perform crear_reserva(v_m8, v_t + interval '10 days', 6, 'Sin aviso', '593990003333', null, false);
    assert false, 'se crea sin informar la privacidad';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform crear_reserva(v_m1, v_t + interval '10 days', 6, 'Mesa chica', '593990003333', null, true);
    assert false, 'seis personas en una mesa de dos';
  exception when no_data_found then null;
  end;
  perform cambiar_estado_reserva(v_r1, 'sentada');
  begin
    perform cambiar_estado_reserva(v_r1, 'pendiente');
    assert false, 'una reserva sentada vuelve a pendiente';
  exception when invalid_parameter_value then null;
  end;
  perform cambiar_estado_reserva(v_r1, 'cerrada');
  begin
    update reservas set estado = 'confirmada';
    assert false, 'el anfitrión cambia estados directamente';
  exception when insufficient_privilege then null;
  end;
  select count(*) into v_n from plano_salon();
  assert v_n = 12, 'el plano no muestra las 12 mesas';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_mes, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from reservas;
  assert v_n = 0, 'el mesero ve datos de comensales';
  select count(*) into v_n from plano_salon();
  assert v_n = 12, 'el mesero no ve el plano';
  begin
    perform crear_reserva(v_m8, v_t + interval '11 days', 2, 'X', null, null, true);
    assert false, 'el mesero crea reservas';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 6. Aislamiento
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from reservas;
  assert v_n = 0, 'otro negocio ve reservas ajenas';
  select count(*) into v_n from plano_salon();
  assert v_n = 0, 'otro negocio ve el plano ajeno';
  begin
    perform cambiar_estado_reserva(v_r1, 'cancelada');
    assert false, 'otro negocio cambia una reserva ajena';
  exception when no_data_found then null;
  end;
  reset role;

  -- 7. Estado del plano (sin datos personales)
  assert not exists (
    select 1 from information_schema.columns where table_name = 'plano_salon' and column_name in ('nombre', 'celular')
  ), 'el plano expone datos personales';

  -- 8. Anonimizar conserva fecha y personas
  update reservas set periodo = tstzrange(now() - interval '14 months', now() - interval '14 months' + interval '1 hour')
    where nombre = 'Por teléfono';
  perform anonimizar_reservas_antiguas(12);
  assert (select nombre from reservas where id = v_r1) = 'Anonimizado' and (select celular from reservas where id = v_r1) is null,
    'no se anonimizó la reserva antigua';
  assert (select personas from reservas where id = v_r1) = 6, 'al anonimizar se perdió el número de personas';
end;
$$;

select 'ok: reservas';
rollback;
