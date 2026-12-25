#!/usr/bin/env bash
# Pruebas de la base de datos local (permisos y RLS). No dejan datos.
set -euo pipefail
cd "$(dirname "$0")/.."

# En Windows, docker puede no estar en el PATH de Git Bash
command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"
contenedor="supabase_db_$(sed -n 's/^ *"project_id": "\(.*\)",*$/\1/p' supabase/config.jsonc)"

fallos=0
for archivo in supabase/tests/*.sql; do
  if docker exec -i "$contenedor" psql -U postgres -qAt -v ON_ERROR_STOP=1 < "$archivo" | grep -v '^$'; then
    :
  else
    echo "FALLÓ: $archivo" >&2
    fallos=1
  fi
done
exit "$fallos"
