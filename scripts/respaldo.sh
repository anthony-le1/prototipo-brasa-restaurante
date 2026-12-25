#!/usr/bin/env bash
# Respaldo y prueba de restauración de la base local (docs/SEGURIDAD.md: «un respaldo que no se ha restaurado no cuenta»).
#   bash scripts/respaldo.sh respaldar   -> guarda respaldos/brasa-FECHA.dump (contiene datos: no se sube a Git)
#   bash scripts/respaldo.sh probar      -> respalda, restaura en una base temporal y compara los conteos
# En producción: pg_dump diario, cifrado y guardado FUERA de Supabase, 30 días de retención.
set -euo pipefail
export MSYS_NO_PATHCONV=1   # Git Bash en Windows no debe reescribir las rutas /tmp de dentro del contenedor
cd "$(dirname "$0")/.."

command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"
contenedor="supabase_db_$(sed -n 's/^ *"project_id": "\(.*\)",*$/\1/p' supabase/config.jsonc)"
accion="${1:-probar}"
tablas="negocios perfiles auditoria consentimientos platos mesas reservas servicios_mesa comandas comanda_items comanda_precios pagos_mesa insumos recetas movimientos_insumo avisos"

respaldar() {
  mkdir -p respaldos
  local destino="respaldos/brasa-$(date +%Y%m%d-%H%M%S).dump"
  docker exec "$contenedor" pg_dump -U postgres -Fc --no-owner --no-privileges -f /tmp/brasa.dump postgres
  docker cp "$contenedor:/tmp/brasa.dump" "$destino" >/dev/null
  docker exec "$contenedor" rm -f /tmp/brasa.dump
  echo "$destino"
}

contar() { # contar BASE TABLA
  docker exec "$contenedor" psql -U postgres -d "$1" -qAt -c "select count(*) from public.$2"
}

case "$accion" in
  respaldar) respaldar ;;
  probar)
    archivo="$(respaldar)"
    docker cp "$archivo" "$contenedor:/tmp/restaurar.dump" >/dev/null
    docker exec "$contenedor" dropdb -U postgres --if-exists brasa_restauracion
    docker exec "$contenedor" createdb -U postgres brasa_restauracion
    # supabase_admin puede restaurar las funciones internas de Supabase; los avisos de extensiones ya instaladas son normales
    docker exec "$contenedor" pg_restore -U supabase_admin --no-owner --no-privileges -d brasa_restauracion /tmp/restaurar.dump >/dev/null 2>&1 || true
    fallos=0
    for t in $tablas; do
      a="$(contar postgres "$t")"; b="$(contar brasa_restauracion "$t")"
      if [ "$a" = "$b" ]; then echo "ok: $t ($a filas)"; else echo "FALLÓ: $t original=$a restaurada=$b" >&2; fallos=1; fi
    done
    docker exec "$contenedor" dropdb -U postgres brasa_restauracion
    docker exec "$contenedor" rm -f /tmp/restaurar.dump
    rm -f "$archivo"
    [ "$fallos" = 0 ] && echo "ok: el respaldo se restauró y coincide" || { echo "FALLÓ: la restauración no coincide" >&2; exit 1; }
    ;;
  *) echo "Uso: bash scripts/respaldo.sh respaldar|probar" >&2; exit 2 ;;
esac
