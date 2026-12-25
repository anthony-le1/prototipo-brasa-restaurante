"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { EstadoForm } from "@/lib/auth/estado";
import { cambiarDisponibilidad } from "./acciones";

const inicial: EstadoForm = {};

// El estado se dice con glifo y texto, no solo con color
export function InterruptorAgotado({
  platoId,
  nombre,
  disponible,
}: {
  platoId: string;
  nombre: string;
  disponible: boolean;
}) {
  const [estado, accion, pendiente] = useActionState(cambiarDisponibilidad, inicial);

  return (
    <form action={accion} className="flex flex-col items-start gap-1">
      <input type="hidden" name="plato" value={platoId} />
      <input type="hidden" name="disponible" value={disponible ? "no" : "si"} />
      <span>{disponible ? "● Disponible" : "○ Agotado"}</span>
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pendiente}
        aria-label={`${disponible ? "Marcar agotado" : "Marcar disponible"}: ${nombre}`}
      >
        {disponible ? "Marcar agotado" : "Marcar disponible"}
      </Button>
      {estado.error ? (
        <span role="alert" className="text-sm text-marca-acento-2">
          {estado.error}
        </span>
      ) : null}
    </form>
  );
}
