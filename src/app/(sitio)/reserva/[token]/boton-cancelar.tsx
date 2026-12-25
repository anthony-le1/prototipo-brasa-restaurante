"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { cancelarReserva } from "./acciones";

const inicial: EstadoForm = {};

export function BotonCancelar({ token }: { token: string }) {
  const [estado, accion, pendiente] = useActionState(cancelarReserva, inicial);
  return (
    <form action={accion} className="flex flex-col gap-3">
      <MensajeForm estado={estado} />
      <input type="hidden" name="token" value={token} />
      <Button type="submit" variant="outline" disabled={pendiente} className="self-start">
        {pendiente ? "Cancelando…" : "Cancelar mi reserva"}
      </Button>
    </form>
  );
}
