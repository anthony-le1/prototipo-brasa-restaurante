-- Pruebas de permisos y RLS de Brasa (S0). No dejan datos: terminan en rollback.
-- Ejecutar con: npm run test:bd
begin;

do $$
declare
  v_lista text;
  t record;
  v_filas bigint;
  v_neg_a uuid;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_rol_a uuid := gen_random_uuid();
begin
  -- 1. RLS en todas las tablas (SEGURIDAD.md §1)
  select string_agg(relname, ', ') into v_lista from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity;
  assert v_lista is null, 'Tablas sin RLS: ' || v_lista;

  -- 2. Nada se borra desde la API
  select string_agg(distinct table_name, ', ') into v_lista
  from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
    and privilege_type in ('DELETE', 'TRUNCATE');
  assert v_lista is null, 'Permiso de borrado en: ' || v_lista;

  -- 3. anon solo podrá leer vistas web_*
  select string_agg(distinct table_name || ' (' || privilege_type || ')', ', ') into v_lista
  from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon', 'PUBLIC')
    and not (privilege_type = 'SELECT' and table_name like 'web\_%');
  assert v_lista is null, 'Permisos de más para anon: ' || v_lista;

  -- 4. Ninguna función se puede llamar sin sesión (lista cerrada, vacía en S0)
  select string_agg(p.proname, ', ') into v_lista from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype
    and has_function_privilege('anon', p.oid, 'execute');
  assert v_lista is null, 'Funciones abiertas a anon: ' || v_lista;

  -- 5. Toda función con permisos elevados fija su search_path
  select string_agg(proname, ', ') into v_lista from pg_proc
  where pronamespace = 'public'::regnamespace and prosecdef
    and not coalesce(array_to_string(proconfig, ',') like '%search_path%', false);
  assert v_lista is null, 'Funciones sin search_path: ' || v_lista;

  -- 6. Funciones internas: el cliente con sesión no las llama
  assert not has_function_privilege('authenticated', 'registrar_auditoria(text,text,uuid,jsonb)', 'execute'),
    'authenticated puede escribir auditoría a mano';
  assert not has_function_privilege('authenticated', 'consumir_cuota(text,int,int)', 'execute'),
    'authenticated puede gastar cuotas a mano';

  -- 7. Una cuenta sin perfil no ve ninguna fila
  perform set_config('request.jwt.claims',
    json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  for t in
    select tablename from pg_tables where schemaname = 'public' and tablename <> 'modulos'
  loop
    set local role authenticated;
    begin
      execute format('select count(*) from public.%I', t.tablename) into v_filas;
    exception when insufficient_privilege then
      v_filas := 0;
    end;
    reset role;
    assert v_filas = 0, format('Una cuenta sin perfil ve %s filas de %s', v_filas, t.tablename);
  end loop;

  -- 8. Aislamiento entre negocios: la gerencia de B no ve nada de A
  select id into v_neg_a from negocios where slug = 'brasa-demo';
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-prueba');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia');
  insert into auditoria (negocio_id, accion, tabla) values (v_neg_a, 'prueba', 'negocios');

  -- La gerencia exige dos pasos (S1): la sesión de prueba ya los completó
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_filas from negocios;
  assert v_filas = 1, 'La gerencia de B ve otros negocios';
  select count(*) into v_filas from perfiles where negocio_id = v_neg_a;
  assert v_filas = 0, 'La gerencia de B ve perfiles de A';
  select count(*) into v_filas from auditoria;
  assert v_filas = 0, 'La gerencia de B ve la auditoría de A';
  update negocios set nombre = 'tomado' where id = v_neg_a;
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'La gerencia de B cambia el negocio A';
  begin
    insert into perfiles (id, negocio_id, nombre, rol) values (v_ger_b, v_neg_a, 'x', 'gerencia');
    assert false, 'La gerencia de B se crea un perfil en A';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 9. Un rol que no es gerencia: ve solo su perfil, no la auditoría, no cambia el negocio
  insert into auth.users (id, email) values (v_rol_a, 'rol-a@example.com');
  insert into perfiles (id, negocio_id, nombre, rol) values (v_rol_a, v_neg_a, 'Rol A', 'anfitrion');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rol_a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into v_filas from perfiles;
  assert v_filas = 1, 'anfitrion ve otros perfiles';
  select count(*) into v_filas from auditoria;
  assert v_filas = 0, 'anfitrion ve la auditoría';
  update negocios set nombre = 'cambiado' where id = v_neg_a;
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'anfitrion cambia los datos del negocio';
  begin
    update perfiles set rol = 'gerencia' where id = v_rol_a;
    assert false, 'anfitrion se sube el rol';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into auditoria (negocio_id, accion, tabla) values (v_neg_a, 'falsa', 'x');
    assert false, 'El cliente escribe auditoría directamente';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 10. anon no lee tablas
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform 1 from negocios;
    assert false, 'anon lee negocios';
  exception when insufficient_privilege then null;
  end;
  reset role;
end;
$$;

select 'ok: seguridad';
rollback;
