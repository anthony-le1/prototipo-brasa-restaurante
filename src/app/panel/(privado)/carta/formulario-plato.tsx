"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { ALERGENOS, CODIGOS_ALERGENOS } from "@/lib/alergenos";
import { guardarPlato } from "./acciones";

export type PlatoEditable = {
  id: string;
  categoria_id: string;
  partida_id: string | null;
  nombre: string;
  descripcion: string;
  precio: number;
  alergenos: string[];
  activo: boolean;
};

type Opcion = { id: string; nombre: string };
const inicial: EstadoForm = {};

// Sirve para crear (sin `plato`) y para editar
export function FormularioPlato({
  plato,
  categorias,
  partidas,
}: {
  plato?: PlatoEditable;
  categorias: Opcion[];
  partidas: Opcion[];
}) {
  const [estado, accion, pendiente] = useActionState(guardarPlato, inicial);
  const id = plato?.id ?? "nuevo";
  const selectClase = "h-8 border border-input bg-background px-2 text-sm";

  return (
    <form action={accion} className="flex max-w-2xl flex-col gap-4" noValidate>
      <MensajeForm estado={estado} />
      {plato ? <input type="hidden" name="id" value={plato.id} /> : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor={`nombre-${id}`}>Nombre</Label>
        <Input
          id={`nombre-${id}`}
          name="nombre"
          defaultValue={plato?.nombre}
          required
          maxLength={120}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`desc-${id}`}>Descripción</Label>
        <Input
          id={`desc-${id}`}
          name="descripcion"
          defaultValue={plato?.descripcion}
          maxLength={300}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`precio-${id}`}>Precio (USD)</Label>
          <Input
            id={`precio-${id}`}
            name="precio"
            inputMode="decimal"
            defaultValue={plato ? String(plato.precio) : ""}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`cat-${id}`}>Categoría</Label>
          <select
            id={`cat-${id}`}
            name="categoria"
            defaultValue={plato?.categoria_id}
            className={selectClase}
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`part-${id}`}>Partida de cocina</Label>
          <select
            id={`part-${id}`}
            name="partida"
            defaultValue={plato?.partida_id ?? ""}
            className={selectClase}
          >
            <option value="">Sin partida</option>
            {partidas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm">Alérgenos que contiene</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
          {CODIGOS_ALERGENOS.map((c) => (
            <label key={c} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="alergenos"
                value={c}
                defaultChecked={plato?.alergenos.includes(c)}
                className="accent-primary"
              />
              {ALERGENOS[c]}
            </label>
          ))}
        </div>
      </fieldset>

      {plato ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="hidden" name="activo" value="no" />
          <input
            type="checkbox"
            name="activo"
            value="si"
            defaultChecked={plato.activo}
            className="accent-primary"
          />
          En la carta (si lo quitas, se retira sin borrarse)
        </label>
      ) : null}

      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Guardando…" : plato ? "Guardar cambios" : "Crear plato"}
      </Button>
    </form>
  );
}
