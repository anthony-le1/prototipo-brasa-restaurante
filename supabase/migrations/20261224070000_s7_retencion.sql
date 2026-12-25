-- S7 · Retención automática (docs/CUMPLIMIENTO.md §6). Nada se borra de lo que es negocio: se anonimiza o se purga lo temporal.

create extension if not exists pg_cron;

-- Datos temporales: contadores de límite de peticiones (7 días) y bloqueos de acceso viejos (30 días)
create function purgar_datos_temporales() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_limites int;
  v_intentos int;
begin
  delete from public.limites_peticiones where ventana_inicio < now() - interval '7 days';
  get diagnostics v_limites = row_count;
  delete from public.intentos_login
  where actualizado_en < now() - interval '30 days' and (bloqueado_hasta is null or bloqueado_hasta < now());
  get diagnostics v_intentos = row_count;
  return jsonb_build_object('limites', v_limites, 'intentos', v_intentos);
end;
$$;
revoke execute on function purgar_datos_temporales() from public, anon, authenticated;

-- Cada día de madrugada en Quito (08:00 UTC): anonimiza reservas de más de 12 meses y purga lo temporal
select cron.schedule('brasa-anonimizar-reservas', '0 8 * * *', $$select public.anonimizar_reservas_antiguas(12)$$);
select cron.schedule('brasa-purgar-temporales', '15 8 * * *', $$select public.purgar_datos_temporales()$$);
