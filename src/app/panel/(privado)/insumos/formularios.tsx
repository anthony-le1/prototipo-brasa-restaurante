"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { guardarInsumo, moverStock } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioNuevoInsumo() {
  const [estado, accion, pendiente] = useActionState(guardarInsumo, inicial);
  return (
    <form action={accion} className="flex max-w-3xl flex-col gap-4" noValidate>
      <MensajeForm estado={estado} />
      <input type="hidden" name="id" value="" />
      <div className="grid gap-4 sm:grid-cols-5">
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="i-nombre">Nombre</Label>
          <Input id="i-nombre" name="nombre" required maxLength={80} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="i-unidad">Unidad</Label>
          <select
            id="i-unidad"
            name="unidad"
            defaultValue="g"
            className="h-8 border border-input bg-background px-2 text-sm"
          >
            <option value="g">gramos (g)</option>
            <option value="ml">mililitros (ml)</option>
            <option value="u">unidades (u)</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="i-costo">Costo por unidad</Label>
          <Input id="i-costo" name="costo" inputMode="decimal" required placeholder="0,022" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="i-minimo">Mínimo</Label>
          <Input id="i-minimo" name="minimo" inputMode="decimal" defaultValue="0" required />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:w-60">
        <Label htmlFor="i-inicial">Stock inicial (opcional)</Label>
        <Input id="i-inicial" name="inicial" inputMode="decimal" />
      </div>
      <Button type="submit" disabled={pendiente} className="self-start">
        {pendiente ? "Guardando…" : "Crear insumo"}
      </Button>
    </form>
  );
}

export function FilaInsumo({
  insumo,
}: {
  insumo: {
    id: string;
    nombre: string;
    unidad: string;
    costo_unitario: number;
    stock: number;
    stock_minimo: number;
  };
}) {
  const [resEditar, accionEditar, editando] = useActionState(guardarInsumo, inicial);
  const [resMover, accionMover, moviendo] = useActionState(moverStock, inicial);
  return (
    <div className="flex flex-col gap-3 py-3">
      <form action={accionEditar} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={insumo.id} />
        <input type="hidden" name="nombre" value={insumo.nombre} />
        <input type="hidden" name="unidad" value={insumo.unidad} />
        <div className="flex flex-col gap-1">
          <Label htmlFor={`c-${insumo.id}`} className="text-xs">
            Costo por {insumo.unidad}
          </Label>
          <Input
            id={`c-${insumo.id}`}
            name="costo"
            inputMode="decimal"
            defaultValue={String(insumo.costo_unitario).replace(".", ",")}
            className="w-28"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`m-${insumo.id}`} className="text-xs">
            Mínimo
          </Label>
          <Input
            id={`m-${insumo.id}`}
            name="minimo"
            inputMode="decimal"
            defaultValue={String(insumo.stock_minimo).replace(".", ",")}
            className="w-24"
          />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={editando}>
          Guardar
        </Button>
      </form>
      <form action={accionMover} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="insumo" value={insumo.id} />
        <select
          name="tipo"
          defaultValue="compra"
          aria-label={`Tipo de movimiento de ${insumo.nombre}`}
          className="h-8 border border-input bg-background px-2 text-sm"
        >
          <option value="compra">Compra (+)</option>
          <option value="ajuste">Ajuste (+ o −)</option>
        </select>
        <Input
          name="cantidad"
          inputMode="decimal"
          placeholder={`Cantidad en ${insumo.unidad}`}
          aria-label={`Cantidad de ${insumo.nombre}`}
          className="w-36"
        />
        <Input
          name="nota"
          maxLength={120}
          placeholder="Nota (opcional)"
          aria-label={`Nota del movimiento de ${insumo.nombre}`}
          className="w-44"
        />
        <Button type="submit" size="sm" disabled={moviendo}>
          Registrar
        </Button>
      </form>
      <MensajeForm estado={resEditar.error || resEditar.ok ? resEditar : resMover} />
    </div>
  );
}
