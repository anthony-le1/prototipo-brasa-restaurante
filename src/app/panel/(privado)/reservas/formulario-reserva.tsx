"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { crearReserva } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioNuevaReserva({
  fecha,
  mesas,
}: {
  fecha: string;
  mesas: { id: string; codigo: string; puestos: number }[];
}) {
  const [estado, accion, pendiente] = useActionState(crearReserva, inicial);

  return (
    <form action={accion} className="flex max-w-2xl flex-col gap-4" noValidate>
      <MensajeForm estado={estado} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-fecha">Día</Label>
          <Input id="n-fecha" name="fecha" type="date" defaultValue={fecha} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-hora">Hora</Label>
          <Input id="n-hora" name="hora" type="time" step={900} defaultValue="20:00" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-personas">Personas</Label>
          <Input
            id="n-personas"
            name="personas"
            type="number"
            min={1}
            max={30}
            defaultValue={2}
            required
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-nombre">Nombre</Label>
          <Input id="n-nombre" name="nombre" required maxLength={120} autoComplete="off" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-celular">Celular (opcional)</Label>
          <Input id="n-celular" name="celular" type="tel" maxLength={20} autoComplete="off" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-nota">Nota (alergia o pedido)</Label>
          <Input id="n-nota" name="nota" maxLength={200} autoComplete="off" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-mesa">Mesa</Label>
          <select
            id="n-mesa"
            name="mesa"
            defaultValue=""
            className="h-8 border border-input bg-background px-2 text-sm"
          >
            <option value="">La más ajustada que esté libre</option>
            {mesas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.codigo} ({m.puestos} puestos)
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="informo" className="mt-1 accent-primary" />
        Le informé a la persona cómo usaremos su nombre y celular (aviso de privacidad).
      </label>
      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Creando…" : "Crear reserva"}
      </Button>
    </form>
  );
}
