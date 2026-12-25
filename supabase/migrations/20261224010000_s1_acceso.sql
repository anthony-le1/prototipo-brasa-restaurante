-- S1 · Acceso: dos pasos, bloqueo por intentos, invitaciones, gestión de usuarios y auditoría intocable.
-- Ver docs/SEGURIDAD.md §4 y §6 y docs/BASE-DE-DATOS.md.

-- ============================================================
-- Auditoría intocable (CLAUDE.md, regla 4): ni el dueño de la tabla la edita ni la borra
-- ============================================================
create function auditoria_intocable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'La auditoría no se modifica ni se borra' using errcode = '42501';
end;
$$;
revoke execute on function auditoria_intocable() from public, anon, authenticated;

create trigger auditoria_sin_cambios before update or delete on auditoria
  for each row execute function auditoria_intocable();
create trigger auditoria_sin_vaciar before truncate on auditoria
  for each statement execute function auditoria_intocable();

-- ============================================================
-- Dos pasos: mi_negocio() y mi_rol() devuelven null si el rol lo exige y la sesión no es aal2
-- ============================================================
create function rol_exige_dos_pasos(p_rol text) returns boolean
language sql immutable set search_path = '' as $$
  select p_rol = 'gerencia'
$$;
revoke execute on function rol_exige_dos_pasos(text) from public, anon, authenticated;

create or replace function mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.negocio_id from public.perfiles p
  where p.id = (select auth.uid()) and p.activo
    and (not public.rol_exige_dos_pasos(p.rol)
         or coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2')
$$;

create or replace function mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select p.rol from public.perfiles p
  where p.id = (select auth.uid()) and p.activo
    and (not public.rol_exige_dos_pasos(p.rol)
         or coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2')
$$;

comment on function mi_negocio() is 'Negocio del usuario con sesión. Base de todas las políticas RLS. Devuelve null si el rol exige dos pasos y la sesión no es aal2.';

-- ============================================================
-- Bloqueo tras 3 intentos fallidos: Auth Hook password_verification_attempt
-- Vive en la base y no en la pantalla: la clave pública permite llamar a la API directamente.
-- ============================================================
create function hook_verificacion_contrasena(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_max constant int := 3;
  c_bloqueo constant interval := interval '15 minutes';
  c_rechazo constant jsonb := jsonb_build_object(
    'decision', 'reject',
    'message', 'Acceso no disponible. Revisa tus datos o intenta más tarde.'
  );
  v_usuario uuid := (event ->> 'user_id')::uuid;
  v_valida boolean := coalesce((event ->> 'valid')::boolean, false);
  v_correo text;
  v_perfil public.perfiles%rowtype;
  v_hay_perfil boolean;
  v_estado public.intentos_login%rowtype;
  v_intentos int;
begin
  select lower(u.email) into v_correo from auth.users u where u.id = v_usuario;
  if v_correo is null then
    return jsonb_build_object('decision', 'continue');
  end if;

  select * into v_perfil from public.perfiles where id = v_usuario;
  v_hay_perfil := found;

  insert into public.intentos_login (correo) values (v_correo) on conflict (correo) do nothing;
  select * into v_estado from public.intentos_login where correo = v_correo for update;

  -- Bloqueo vigente: se rechaza incluso con la contraseña correcta
  if v_estado.bloqueado_hasta is not null and v_estado.bloqueado_hasta > now() then
    return c_rechazo;
  end if;

  if v_valida then
    -- Un perfil desactivado no entra (SEGURIDAD.md §6: al salir alguien, se desactiva ese día)
    if v_hay_perfil and not v_perfil.activo then
      return c_rechazo;
    end if;
    update public.intentos_login
      set intentos = 0, bloqueado_hasta = null, actualizado_en = now()
      where correo = v_correo and (intentos <> 0 or bloqueado_hasta is not null);
    return jsonb_build_object('decision', 'continue');
  end if;

  -- Contraseña incorrecta. Si el bloqueo anterior ya venció, se cuenta desde uno.
  v_intentos := case when v_estado.bloqueado_hasta is not null then 1 else v_estado.intentos + 1 end;

  if v_intentos >= c_max then
    update public.intentos_login
      set intentos = 0, bloqueado_hasta = now() + c_bloqueo, actualizado_en = now()
      where correo = v_correo;
    if v_hay_perfil then
      insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
      values (v_perfil.negocio_id, v_perfil.id, 'acceso_bloqueado', 'perfiles', v_perfil.id,
              jsonb_build_object('minutos', 15));
    end if;
    return c_rechazo;
  end if;

  update public.intentos_login
    set intentos = v_intentos, bloqueado_hasta = null, actualizado_en = now()
    where correo = v_correo;
  return jsonb_build_object('decision', 'continue');
end;
$$;
revoke execute on function hook_verificacion_contrasena(jsonb) from public, anon, authenticated;
grant execute on function hook_verificacion_contrasena(jsonb) to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;

-- ============================================================
-- invitaciones: la gerencia invita; el perfil nace cuando Auth crea la cuenta
-- ============================================================
create table invitaciones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  correo text not null check (
    correo = lower(btrim(correo)) and length(correo) <= 254 and correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  rol text not null check (rol in ('anfitrion', 'mesero', 'cocina', 'gerencia')),
  invitado_por uuid not null,
  creado_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '7 days',
  usada_en timestamptz,
  foreign key (invitado_por, negocio_id) references perfiles (id, negocio_id)
);
-- Una sola invitación abierta por correo
create unique index invitaciones_correo_abierta_idx on invitaciones (correo) where usada_en is null;
create index invitaciones_negocio_idx on invitaciones (negocio_id, creado_en desc);
comment on table invitaciones is 'Invitaciones del personal. Solo las escriben invitar_usuario() y el disparador de auth.users. El correo se usa para crear la cuenta; ver CUMPLIMIENTO.md §2.';

alter table invitaciones enable row level security;
create policy invitaciones_gerencia on invitaciones for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
revoke insert, update on invitaciones from authenticated;

-- Con el registro público cerrado, solo se crean cuentas por invitación.
create function crear_perfil_desde_invitacion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitaciones%rowtype;
begin
  select * into v_inv from public.invitaciones
  where correo = lower(new.email) and usada_en is null and vence_en > now()
  for update;
  if not found then
    return new;
  end if;

  insert into public.perfiles (id, negocio_id, nombre, rol)
  values (new.id, v_inv.negocio_id, v_inv.nombre, v_inv.rol);
  update public.invitaciones set usada_en = now() where id = v_inv.id;
  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (v_inv.negocio_id, v_inv.invitado_por, 'perfil_creado', 'perfiles', new.id,
          jsonb_build_object('rol', v_inv.rol));
  return new;
end;
$$;
revoke execute on function crear_perfil_desde_invitacion() from public, anon, authenticated;
create trigger crear_perfil_desde_invitacion after insert on auth.users
  for each row execute function public.crear_perfil_desde_invitacion();

-- ============================================================
-- Funciones de gerencia: invitar, cambiar rol, activar o desactivar
-- ============================================================
create function invitar_usuario(p_correo text, p_nombre text, p_rol text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_correo text := lower(btrim(p_correo));
  v_inv public.invitaciones%rowtype;
  v_id uuid;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_rol is null or p_rol not in ('anfitrion', 'mesero', 'cocina', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  if not public.consumir_cuota('invitar:' || v_negocio::text, 20, 3600) then
    raise exception 'Demasiadas invitaciones. Intenta más tarde.' using errcode = '54000';
  end if;

  -- Mismo mensaje si el correo ya tiene cuenta o una invitación de otro negocio: no se revela cuál
  if exists (select 1 from auth.users u where lower(u.email) = v_correo) then
    raise exception 'No se pudo invitar a ese correo' using errcode = '23505';
  end if;

  select * into v_inv from public.invitaciones where correo = v_correo and usada_en is null for update;
  if found then
    if v_inv.negocio_id <> v_negocio then
      raise exception 'No se pudo invitar a ese correo' using errcode = '23505';
    end if;
    update public.invitaciones
      set nombre = btrim(p_nombre), rol = p_rol, invitado_por = (select auth.uid()),
          vence_en = now() + interval '7 days'
      where id = v_inv.id;
    v_id := v_inv.id;
  else
    insert into public.invitaciones (negocio_id, correo, nombre, rol, invitado_por)
    values (v_negocio, v_correo, btrim(p_nombre), p_rol, (select auth.uid()))
    returning id into v_id;
  end if;

  -- El detalle guarda el rol, no el correo ni el nombre
  perform public.registrar_auditoria('usuario_invitado', 'invitaciones', v_id,
    jsonb_build_object('rol', p_rol));
  return v_id;
end;
$$;

create function cambiar_rol(p_perfil uuid, p_rol text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_anterior text;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_rol is null or p_rol not in ('anfitrion', 'mesero', 'cocina', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  if p_perfil = (select auth.uid()) then
    raise exception 'No puedes cambiar tu propio rol' using errcode = '42501';
  end if;

  select rol into v_anterior from public.perfiles
  where id = p_perfil and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;

  update public.perfiles set rol = p_rol where id = p_perfil;
  perform public.registrar_auditoria('rol_cambiado', 'perfiles', p_perfil,
    jsonb_build_object('anterior', v_anterior, 'nuevo', p_rol));
end;
$$;

create function cambiar_estado_perfil(p_perfil uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_activo is null then
    raise exception 'Estado no válido' using errcode = '22023';
  end if;
  if p_perfil = (select auth.uid()) then
    raise exception 'No puedes desactivarte a ti mismo' using errcode = '42501';
  end if;

  perform 1 from public.perfiles where id = p_perfil and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;

  update public.perfiles set activo = p_activo where id = p_perfil;
  perform public.registrar_auditoria(
    case when p_activo then 'usuario_activado' else 'usuario_desactivado' end,
    'perfiles', p_perfil, '{}'::jsonb);
end;
$$;

revoke execute on function invitar_usuario(text, text, text) from public, anon;
revoke execute on function cambiar_rol(uuid, text) from public, anon;
revoke execute on function cambiar_estado_perfil(uuid, boolean) from public, anon;
grant execute on function invitar_usuario(text, text, text) to authenticated;
grant execute on function cambiar_rol(uuid, text) to authenticated;
grant execute on function cambiar_estado_perfil(uuid, boolean) to authenticated;

-- ============================================================
-- Auditoría de credenciales: la escribe la base al ocurrir el cambio, no el navegador
-- ============================================================
create function auditar_cambio_contrasena() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password is not null
     and new.encrypted_password is distinct from old.encrypted_password then
    insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id)
    select p.negocio_id, p.id, 'contrasena_cambiada', 'perfiles', p.id
    from public.perfiles p where p.id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function auditar_cambio_contrasena() from public, anon, authenticated;
create trigger auditar_cambio_contrasena after update of encrypted_password on auth.users
  for each row execute function public.auditar_cambio_contrasena();

create function auditar_cambio_dos_pasos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid;
  v_accion text;
begin
  if tg_op = 'DELETE' then
    if old.status = 'verified' then
      v_usuario := old.user_id;
      v_accion := 'dos_pasos_quitado';
    end if;
  elsif new.status = 'verified' and (tg_op = 'INSERT' or old.status is distinct from 'verified') then
    v_usuario := new.user_id;
    v_accion := 'dos_pasos_activado';
  end if;

  if v_accion is not null then
    insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id)
    select p.negocio_id, p.id, v_accion, 'perfiles', p.id
    from public.perfiles p where p.id = v_usuario;
  end if;
  return null;
end;
$$;
revoke execute on function auditar_cambio_dos_pasos() from public, anon, authenticated;
create trigger auditar_cambio_dos_pasos after insert or update or delete on auth.mfa_factors
  for each row execute function public.auditar_cambio_dos_pasos();
