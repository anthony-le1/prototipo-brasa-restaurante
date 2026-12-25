"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { guardarIngrediente } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioIngrediente({
  platoId,
  nombrePlato,
  insumos,
  lineas,
}: {
  platoId: string;
  nombrePlato: string;
  insumos: { id: string; nombre: string; unidad: string }[];
  lineas: { insumo_id: string; nombre: string; unidad: string; cantidad: number }[];
}) {
  const [estado, accion, pendiente] = useActionState(guardarIngrediente, inicial);
  return (
    <div className="flex flex-col gap-3 pb-4">
      <MensajeForm estado={estado} />
      {lineas.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sin receta: el costo es $0,00 y el stock no baja.
        </p>
      ) : (
        <ul className="text-sm">
          {lineas.map((l) => (
            <li
              key={l.insumo_id}
              className="flex items-center justify-between gap-3 border-b border-border py-1"
            >
              <span>
                {l.nombre}:{" "}
                {new Intl.NumberFormat("es-EC", { maximumFractionDigits: 3 }).format(l.cantidad)}{" "}
                {l.unidad}
              </span>
              <form action={accion}>
                <input type="hidden" name="plato" value={platoId} />
                <input type="hidden" name="insumo" value={l.insumo_id} />
                <input type="hidden" name="cantidad" value="0" />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={pendiente}
                  aria-label={`Quitar ${l.nombre} de ${nombrePlato}`}
                >
                  Quitar
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={accion} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="plato" value={platoId} />
        <select
          name="insumo"
          aria-label={`Insumo para ${nombrePlato}`}
          defaultValue=""
          className="h-8 border border-input bg-background px-2 text-sm"
        >
          <option value="" disabled>
            Elige un insumo
          </option>
          {insumos.map((i) => (
            <option key={i.id} value={i.id}>
              {i.nombre} ({i.unidad})
            </option>
          ))}
        </select>
        <Input
          name="cantidad"
          inputMode="decimal"
          placeholder="Cantidad por porción"
          aria-label={`Cantidad por porción de ${nombrePlato}`}
          className="w-48"
        />
        <Button type="submit" size="sm" disabled={pendiente}>
          Guardar ingrediente
        </Button>
      </form>
    </div>
  );
}
