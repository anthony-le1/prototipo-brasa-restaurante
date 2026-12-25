"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { solicitarRecuperacion } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioRecuperar() {
  const [estado, accion, pendiente] = useActionState(solicitarRecuperacion, inicial);

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      <MensajeForm estado={estado} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          name="correo"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          maxLength={254}
        />
      </div>
      <Button type="submit" size="lg" disabled={pendiente}>
        {pendiente ? "Enviando…" : "Enviar enlace"}
      </Button>
      <Link href="/panel/acceso" className="text-sm text-muted-foreground underline">
        Volver a entrar
      </Link>
    </form>
  );
}
