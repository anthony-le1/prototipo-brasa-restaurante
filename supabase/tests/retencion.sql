-- Pruebas de retención (S7): lo viejo se anonimiza o purga, lo reciente se conserva y los trabajos están programados. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_mesa uuid;
  v_viejo uuid; v_nuevo uuid;
  v_t timestamptz := date_trunc('hour', now());
  v_res jsonb;
begin
  select id into v_mesa from mesas where codigo = 'T3';

  -- Reserva de hace 14 meses (con nota y celular) y una reciente
  insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, origen, nota)
  values (v_neg, v_mesa, 'Antigua', '593990006666', 2,
          tstzrange(v_t - interval '14 months', v_t - interval '14 months' + interval '105 minutes'), 'confirmada', 'panel', 'sin lácteos')
  returning id into v_viejo;
  insert into reservas (negocio_id, mesa_id, nombre, celular, personas, periodo, estado, origen)
  values (v_neg, v_mesa, 'Reciente', '593990007777', 2,
          tstzrange(v_t + interval '20 days', v_t + interval '20 days' + interval '105 minutes'), 'confirmada', 'panel')
  returning id into v_nuevo;

  assert anonimizar_reservas_antiguas(12) >= 1, 'no anonimizó la reserva antigua';
  assert (select nombre from reservas where id = v_viejo) = 'Anonimizado', 'la reserva antigua conserva el nombre';
  assert (select celular from reservas where id = v_viejo) is null, 'la reserva antigua conserva el celular';
  assert (select nota from reservas where id = v_viejo) is null, 'la reserva antigua conserva la nota';
  assert (select nombre from reservas where id = v_nuevo) = 'Reciente', 'se anonimizó una reserva reciente';
  assert (select personas from reservas where id = v_viejo) = 2, 'se perdió el dato estadístico (personas)';

  -- Datos temporales
  insert into limites_peticiones (clave, ventana_inicio, conteo) values ('prueba-vieja', now() - interval '8 days', 1), ('prueba-nueva', now(), 1);
  insert into intentos_login (correo, intentos, actualizado_en) values ('viejo@example.com', 1, now() - interval '40 days'), ('nuevo@example.com', 1, now());
  insert into intentos_login (correo, intentos, bloqueado_hasta, actualizado_en)
  values ('bloqueado@example.com', 3, now() + interval '10 minutes', now() - interval '40 days');
  v_res := purgar_datos_temporales();
  assert (select count(*) from limites_peticiones where clave = 'prueba-vieja') = 0, 'no purgó el límite viejo';
  assert (select count(*) from limites_peticiones where clave = 'prueba-nueva') = 1, 'purgó un límite reciente';
  assert (select count(*) from intentos_login where correo = 'viejo@example.com') = 0, 'no purgó el intento viejo';
  assert (select count(*) from intentos_login where correo = 'nuevo@example.com') = 1, 'purgó un intento reciente';
  assert (select count(*) from intentos_login where correo = 'bloqueado@example.com') = 1, 'purgó un bloqueo vigente';

  -- Los trabajos están programados y nadie más puede ejecutar la purga
  assert (select count(*) from cron.job where jobname in ('brasa-anonimizar-reservas', 'brasa-purgar-temporales')) = 2, 'los trabajos de retención no están programados';
  set local role authenticated;
  begin
    perform purgar_datos_temporales();
    assert false, 'un usuario ejecuta la purga';
  exception when insufficient_privilege then null;
  end;
  reset role;
end $$;

select 'ok: retencion';
rollback;
