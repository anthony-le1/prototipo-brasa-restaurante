"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { SIGUIENTES } from "@/lib/reservas";
import { cambiarEstado, moverReserva } from "./acciones";

const inicial: EstadoForm = {};

export function AccionesReserva({
  reservaId,
  estado,
  mesaId,
  mesas,
}: {
  reservaId: string;
  estado: string;
  mesaId: string;
  mesas: { id: string; codigo: string; puestos: number }[];
}) {
  const [resultadoEstado, accionEstado, cambiando] = useActionState(cambiarEstado, inicial);
  const [resultadoMesa, accionMesa, moviendo] = useActionState(moverReserva, inicial);
  const botones = SIGUIENTES[estado] ?? [];
  const puedeMover = estado === "pendiente" || estado === "confirmada";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {botones.map((b) => (
          <form key={b.estado} action={accionEstado}>
            <input type="hidden" name="reserva" value={reservaId} />
            <input type="hidden" name="estado" value={b.estado} />
            <input type="hidden" name="mesa" value={mesaId} />
            <Button
              type="submit"
              size="sm"
              variant={
                b.estado === "cancelada" || b.estado === "no_asistio" ? "outline" : "default"
              }
              disabled={cambiando}
            >
              {b.texto}
            </Button>
          </form>
        ))}
        {puedeMover ? (
          <form action={accionMesa} className="flex items-center gap-1">
            <input type="hidden" name="reserva" value={reservaId} />
            <select
              name="mesa"
              defaultValue={mesaId}
              aria-label="Mesa"
              className="h-7 border border-input bg-background px-2 text-sm"
            >
              {mesas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.codigo} ({m.puestos})
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" variant="outline" disabled={moviendo}>
              Mover
            </Button>
          </form>
        ) : null}
      </div>
      <MensajeForm
        estado={resultadoEstado.error || resultadoEstado.ok ? resultadoEstado : resultadoMesa}
      />
    </div>
  );
}
