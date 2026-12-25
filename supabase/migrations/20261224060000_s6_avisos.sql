-- S6 · Avisos de reserva (confirmación por WhatsApp).
-- Sin proveedor conectado: cada reserva con celular deja un aviso pendiente y el anfitrión lo envía con un enlace
-- de WhatsApp y lo marca. Un worker con la API de Meta podrá consumir esta misma cola (docs/ESTADO.md).
-- El texto NO se guarda: se arma al mostrarlo con los datos de la reserva, para no duplicar datos personales.

create table avisos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  reserva_id uuid not null,
  tipo text not null default 'confirmacion' check (tipo in ('confirmacion')),
  canal text not null default 'whatsapp' check (canal in ('whatsapp')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'descartado')),
  creado_en timestamptz not null default now(),
  gestionado_por uuid references auth.users(id),
  gestionado_en timestamptz,
  unique (id, negocio_id),
  foreign key (reserva_id, negocio_id) references reservas (id, negocio_id)
);
create index avisos_pendientes_idx on avisos (negocio_id, estado, creado_en);

alter table avisos enable row level security;
create policy avisos_lectura on avisos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('anfitrion', 'gerencia'));
revoke all on avisos from anon;
revoke insert, update, delete on avisos from authenticated;

-- Una reserva con celular deja su aviso; si la reserva termina, el aviso pendiente se descarta
create function reservas_encolar_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.celular is not null and new.estado in ('pendiente', 'confirmada') then
      insert into public.avisos (negocio_id, reserva_id) values (new.negocio_id, new.id);
    end if;
  elsif new.estado in ('cancelada', 'no_asistio', 'cerrada', 'sentada') and old.estado <> new.estado then
    update public.avisos set estado = 'descartado', gestionado_en = now()
    where reserva_id = new.id and estado = 'pendiente';
  end if;
  return null;
end;
$$;
revoke execute on function reservas_encolar_aviso() from public, anon, authenticated;
create trigger reservas_encolar_aviso after insert or update of estado on reservas
  for each row execute function reservas_encolar_aviso();

create function marcar_aviso(p_aviso uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('anfitrion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if p_estado not in ('enviado', 'descartado') then
    raise exception 'Estado no válido' using errcode = '22023';
  end if;
  update public.avisos
    set estado = p_estado, gestionado_por = (select auth.uid()), gestionado_en = now()
  where id = p_aviso and negocio_id = v_negocio and estado = 'pendiente';
  if not found then
    raise exception 'Aviso no encontrado' using errcode = 'P0002';
  end if;
  perform public.registrar_auditoria('aviso_' || p_estado, 'avisos', p_aviso, null);
end;
$$;
revoke execute on function marcar_aviso(uuid, text) from public, anon;
grant execute on function marcar_aviso(uuid, text) to authenticated;
