"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { NOMBRE_ROL, ROLES, type Rol } from "@/lib/auth/roles";
import { cambiarEstadoUsuario, cambiarRolUsuario } from "./acciones";

const inicial: EstadoForm = {};

export function AccionesUsuario({
  perfilId,
  nombre,
  rol,
  activo,
}: {
  perfilId: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}) {
  const [estadoRol, accionRol, cambiandoRol] = useActionState(cambiarRolUsuario, inicial);
  const [estadoActivo, accionActivo, cambiandoActivo] = useActionState(
    cambiarEstadoUsuario,
    inicial,
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <form action={accionRol} className="flex items-center gap-2">
          <input type="hidden" name="perfil" value={perfilId} />
          <select
            name="rol"
            defaultValue={rol}
            aria-label={`Rol de ${nombre}`}
            className="h-7 border border-input bg-background px-2 text-sm"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {NOMBRE_ROL[r]}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="outline" disabled={cambiandoRol}>
            Cambiar rol
          </Button>
        </form>
        <form action={accionActivo}>
          <input type="hidden" name="perfil" value={perfilId} />
          <input type="hidden" name="activo" value={activo ? "no" : "si"} />
          <Button type="submit" size="sm" variant="outline" disabled={cambiandoActivo}>
            {activo ? "Desactivar" : "Activar"}
          </Button>
        </form>
      </div>
      <MensajeForm estado={estadoRol.error || estadoRol.ok ? estadoRol : estadoActivo} />
    </div>
  );
}
