-- Pruebas de acceso de Brasa (S1): dos pasos, bloqueo, invitaciones, gestión de usuarios y auditoría.
-- No dejan datos: terminan en rollback. Ejecutar con: npm run test:bd
begin;

do $$
declare
  v_neg_a uuid := '11111111-1111-1111-1111-111111111111';  -- Brasa Demo (seed)
  v_ger_a uuid := '22222222-2222-2222-2222-222222222222';  -- gerencia del seed
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_mes_a uuid := gen_random_uuid();
  v_nuevo uuid := gen_random_uuid();
  v_inv uuid;
  v_texto text;
  v_res jsonb;
  v_n bigint;
  v_estado_ok boolean;
begin
  -- Cuentas de prueba
  insert into auth.users (id, email) values (v_mes_a, 'mesero-a@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_mes_a, v_neg_a, 'Mesero A', 'mesero');
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-prueba');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');

  -- ============================================================
  -- 1. Dos pasos: gerencia sin aal2 no tiene negocio ni rol
  -- ============================================================
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) is null, 'gerencia con aal1 recibe negocio';
  assert (select mi_rol()) is null, 'gerencia con aal1 recibe rol';
  -- Pero sí puede leer su propio perfil, para saber a qué pantalla de dos pasos ir
  select count(*) into v_n from perfiles;
  assert v_n = 1, 'gerencia con aal1 no ve solo su perfil';
  select count(*) into v_n from negocios;
  assert v_n = 0, 'gerencia con aal1 ve negocios';
  select count(*) into v_n from auditoria;
  assert v_n = 0, 'gerencia con aal1 ve la auditoría';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) = v_neg_a, 'gerencia con aal2 no recibe su negocio';
  assert (select mi_rol()) = 'gerencia', 'gerencia con aal2 no recibe su rol';
  reset role;

  -- Un rol sin exigencia de dos pasos entra con aal1
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_mes_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) = v_neg_a, 'mesero con aal1 no recibe su negocio';
  assert (select mi_rol()) = 'mesero', 'mesero con aal1 no recibe su rol';
  reset role;

  -- Un perfil desactivado pierde todo al instante
  update perfiles set activo = false where id = v_mes_a;
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_mes_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) is null, 'un perfil desactivado conserva el negocio';
  reset role;
  update perfiles set activo = true where id = v_mes_a;

  -- ============================================================
  -- 2. Bloqueo tras 3 intentos (hook de verificación de contraseña)
  -- ============================================================
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  assert v_res ->> 'decision' = 'continue', 'el intento 1 ya rechaza';
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  assert v_res ->> 'decision' = 'continue', 'el intento 2 ya rechaza';
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  assert v_res ->> 'decision' = 'reject', 'el intento 3 no bloquea';

  select count(*) into v_n from auditoria where accion = 'acceso_bloqueado' and usuario_id = v_mes_a;
  assert v_n = 1, 'el bloqueo no queda en la auditoría';

  -- Bloqueado: ni con la contraseña correcta
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', true));
  assert v_res ->> 'decision' = 'reject', 'un usuario bloqueado entra con la contraseña correcta';

  -- Vencido el bloqueo, la contraseña correcta entra y borra el conteo
  update intentos_login set bloqueado_hasta = now() - interval '1 minute' where correo = 'mesero-a@example.com';
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', true));
  assert v_res ->> 'decision' = 'continue', 'el bloqueo vencido sigue rechazando';
  select (intentos = 0 and bloqueado_hasta is null) into v_estado_ok
    from intentos_login where correo = 'mesero-a@example.com';
  assert v_estado_ok, 'un acceso correcto no reinicia el conteo';

  -- Dos fallos y un acierto: el conteo vuelve a cero
  perform hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  perform hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  perform hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', true));
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', false));
  assert v_res ->> 'decision' = 'continue', 'los fallos no se reinician tras un acierto';

  -- Un perfil desactivado no entra aunque la contraseña sea correcta
  update perfiles set activo = false where id = v_mes_a;
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', v_mes_a, 'valid', true));
  assert v_res ->> 'decision' = 'reject', 'un perfil desactivado inicia sesión';
  update perfiles set activo = true where id = v_mes_a;

  -- Un usuario que no existe no deja rastro
  v_res := hook_verificacion_contrasena(jsonb_build_object('user_id', gen_random_uuid(), 'valid', false));
  assert v_res ->> 'decision' = 'continue', 'un usuario inexistente rompe el hook';

  -- Solo el servicio de Auth puede llamar al hook
  assert has_function_privilege('supabase_auth_admin', 'hook_verificacion_contrasena(jsonb)', 'execute'),
    'Auth no puede llamar al hook';
  assert not has_function_privilege('authenticated', 'hook_verificacion_contrasena(jsonb)', 'execute'),
    'authenticated puede llamar al hook';
  assert not has_function_privilege('anon', 'hook_verificacion_contrasena(jsonb)', 'execute'),
    'anon puede llamar al hook';

  -- ============================================================
  -- 3. Invitaciones: quién puede y qué queda
  -- ============================================================
  -- Un mesero no invita
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_mes_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform invitar_usuario('nuevo@example.com', 'Nuevo', 'cocina');
    assert false, 'un mesero invita';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- Gerencia sin dos pasos tampoco
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform invitar_usuario('nuevo@example.com', 'Nuevo', 'cocina');
    assert false, 'gerencia con aal1 invita';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- Gerencia con dos pasos invita
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  v_inv := invitar_usuario('  Nuevo@Example.com ', 'Nuevo Cocinero', 'cocina');
  assert v_inv is not null, 'la invitación no devuelve id';
  begin
    perform invitar_usuario('otro@example.com', 'Otro', 'dueño');
    assert false, 'se acepta un rol inventado';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform invitar_usuario('mesero-a@example.com', 'Repetido', 'mesero');
    assert false, 'se invita a un correo que ya tiene cuenta';
  exception when unique_violation then null;
  end;
  -- Reinvitar el mismo correo actualiza la invitación abierta, no crea otra
  assert invitar_usuario('nuevo@example.com', 'Nuevo Cocinero', 'mesero') = v_inv, 'reinvitar crea otra fila';
  select count(*) into v_n from invitaciones;
  assert v_n = 1, 'hay invitaciones duplicadas';
  reset role;

  select detalle::text into v_texto from auditoria where accion = 'usuario_invitado' and registro_id = v_inv
    order by creado_en desc limit 1;
  assert v_texto is not null, 'la invitación no queda en la auditoría';
  assert v_texto not ilike '%example.com%' and v_texto not ilike '%Nuevo%',
    'la auditoría guarda datos personales de la invitación';

  -- La gerencia de otro negocio no ve la invitación ni puede reclamar ese correo
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from invitaciones;
  assert v_n = 0, 'otro negocio ve invitaciones ajenas';
  begin
    perform invitar_usuario('nuevo@example.com', 'Robado', 'gerencia');
    assert false, 'otro negocio pisa una invitación ajena';
  exception when unique_violation then null;
  end;
  begin
    insert into invitaciones (negocio_id, correo, nombre, rol, invitado_por)
    values (v_neg_b, 'directo@example.com', 'Directo', 'cocina', v_ger_b);
    assert false, 'el cliente escribe invitaciones directamente';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- ============================================================
  -- 4. La cuenta creada por Auth recibe su perfil desde la invitación
  -- ============================================================
  insert into auth.users (id, email) values (v_nuevo, 'nuevo@example.com');
  select (negocio_id = v_neg_a and rol = 'mesero' and nombre = 'Nuevo Cocinero' and activo) into v_estado_ok
    from perfiles where id = v_nuevo;
  assert v_estado_ok, 'la cuenta invitada no recibe el perfil de la invitación';
  assert (select usada_en from invitaciones where id = v_inv) is not null, 'la invitación sigue abierta';

  -- Una cuenta sin invitación no obtiene perfil (el registro público está cerrado)
  insert into auth.users (id, email) values (gen_random_uuid(), 'sin-invitacion@example.com');
  select count(*) into v_n from perfiles where id not in (select id from auth.users);
  assert v_n = 0, 'hay perfiles sin cuenta';
  select count(*) into v_n from perfiles p join auth.users u on u.id = p.id where u.email = 'sin-invitacion@example.com';
  assert v_n = 0, 'una cuenta sin invitación recibe perfil';

  -- Una invitación vencida no sirve
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  v_inv := invitar_usuario('vencida@example.com', 'Vencida', 'cocina');
  reset role;
  update invitaciones set vence_en = now() - interval '1 minute' where id = v_inv;
  insert into auth.users (id, email) values (gen_random_uuid(), 'vencida@example.com');
  select count(*) into v_n from perfiles p join auth.users u on u.id = p.id where u.email = 'vencida@example.com';
  assert v_n = 0, 'una invitación vencida crea perfil';

  -- ============================================================
  -- 5. Cambiar rol y activar o desactivar
  -- ============================================================
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_a, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform cambiar_rol(v_mes_a, 'anfitrion');
  assert (select rol from perfiles where id = v_mes_a) = 'anfitrion', 'el rol no cambia';
  begin
    perform cambiar_rol(v_ger_a, 'mesero');
    assert false, 'gerencia se cambia su propio rol';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_rol(v_ger_b, 'mesero');
    assert false, 'gerencia cambia el rol de otro negocio';
  exception when no_data_found then null;
  end;
  begin
    perform cambiar_rol(v_mes_a, 'dueño');
    assert false, 'se acepta un rol inventado al cambiar';
  exception when invalid_parameter_value then null;
  end;
  perform cambiar_estado_perfil(v_mes_a, false);
  assert not (select activo from perfiles where id = v_mes_a), 'el perfil no se desactiva';
  begin
    perform cambiar_estado_perfil(v_ger_a, false);
    assert false, 'gerencia se desactiva a sí misma';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_estado_perfil(v_ger_b, false);
    assert false, 'gerencia desactiva a alguien de otro negocio';
  exception when no_data_found then null;
  end;
  perform cambiar_estado_perfil(v_mes_a, true);
  reset role;

  select count(*) into v_n from auditoria
    where usuario_id = v_ger_a and accion in ('rol_cambiado', 'usuario_desactivado', 'usuario_activado');
  assert v_n = 3, 'cambiar rol y estado no deja tres registros de auditoría';

  -- Un mesero no cambia roles ni estados
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_mes_a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform cambiar_rol(v_mes_a, 'gerencia');
    assert false, 'un mesero se sube el rol';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_estado_perfil(v_ger_a, false);
    assert false, 'un mesero desactiva a gerencia';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- ============================================================
  -- 6. La auditoría no se modifica ni se borra, ni siquiera quien administra la base
  -- ============================================================
  begin
    update auditoria set accion = 'otra';
    assert false, 'la auditoría se modifica';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from auditoria;
    assert false, 'la auditoría se borra';
  exception when insufficient_privilege then null;
  end;
  begin
    truncate auditoria;
    assert false, 'la auditoría se vacía';
  exception when insufficient_privilege then null;
  end;

  -- ============================================================
  -- 7. Credenciales: la base audita el cambio de contraseña y de dos pasos
  -- ============================================================
  update auth.users set encrypted_password = crypt('Otra12345!', gen_salt('bf')) where id = v_mes_a;
  select count(*) into v_n from auditoria where usuario_id = v_mes_a and accion = 'contrasena_cambiada';
  assert v_n = 1, 'el cambio de contraseña no queda en la auditoría';

  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at)
    values (gen_random_uuid(), v_mes_a, 'prueba', 'totp', 'verified', now(), now());
  select count(*) into v_n from auditoria where usuario_id = v_mes_a and accion = 'dos_pasos_activado';
  assert v_n = 1, 'activar dos pasos no queda en la auditoría';

  -- ============================================================
  -- 8. Funciones internas cerradas al cliente
  -- ============================================================
  assert not has_function_privilege('authenticated', 'rol_exige_dos_pasos(text)', 'execute'),
    'authenticated llama a rol_exige_dos_pasos';
  assert not has_function_privilege('anon', 'invitar_usuario(text,text,text)', 'execute'),
    'anon puede invitar';
  assert not has_function_privilege('anon', 'cambiar_rol(uuid,text)', 'execute'), 'anon cambia roles';
  assert not has_function_privilege('anon', 'cambiar_estado_perfil(uuid,boolean)', 'execute'),
    'anon cambia estados';
end;
$$;

select 'ok: acceso';
rollback;
