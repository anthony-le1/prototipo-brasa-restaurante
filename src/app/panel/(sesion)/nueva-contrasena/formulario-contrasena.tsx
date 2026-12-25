"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { definirContrasena } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioContrasena() {
  const [estado, accion, pendiente] = useActionState(definirContrasena, inicial);

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      <MensajeForm estado={estado} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="contrasena">Contraseña nueva</Label>
        <Input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={72}
          aria-describedby="ayuda-contrasena"
        />
        <p id="ayuda-contrasena" className="text-sm text-muted-foreground">
          Al menos 10 caracteres, con letras y números.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmacion">Repite la contraseña</Label>
        <Input
          id="confirmacion"
          name="confirmacion"
          type="password"
          autoComplete="new-password"
          required
          maxLength={72}
        />
      </div>
      <Button type="submit" size="lg" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
