"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { NOMBRE_ROL, ROLES } from "@/lib/auth/roles";
import { invitarUsuario } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioInvitar() {
  const [estado, accion, pendiente] = useActionState(invitarUsuario, inicial);

  return (
    <form action={accion} className="flex max-w-xl flex-col gap-4" noValidate>
      <MensajeForm estado={estado} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" name="nombre" autoComplete="off" required maxLength={120} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="correo-invitado">Correo</Label>
        <Input
          id="correo-invitado"
          name="correo"
          type="email"
          autoComplete="off"
          inputMode="email"
          required
          maxLength={254}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rol-invitado">Rol</Label>
        <select
          id="rol-invitado"
          name="rol"
          defaultValue="mesero"
          className="h-8 border border-input bg-background px-2 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {NOMBRE_ROL[r]}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Enviando…" : "Enviar invitación"}
      </Button>
    </form>
  );
}
