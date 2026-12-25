"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { formatoDinero } from "@/lib/dinero";
import {
  abrirMesa,
  anularComanda,
  cobrarYCerrar,
  enviarComanda,
  marcarServida,
  pedirCuenta,
} from "./acciones";

const inicial: EstadoForm = {};

export function BotonAbrirMesa({ mesaId }: { mesaId: string }) {
  const [estado, accion, pendiente] = useActionState(abrirMesa, inicial);
  return (
    <form action={accion} className="flex flex-col gap-3">
      <MensajeForm estado={estado} />
      <input type="hidden" name="mesa" value={mesaId} />
      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Abriendo…" : "Abrir mesa"}
      </Button>
    </form>
  );
}

export function FormularioPedido({
  servicioId,
  platos,
}: {
  servicioId: string;
  platos: { id: string; nombre: string; precio: number }[];
}) {
  const [estado, accion, pendiente] = useActionState(enviarComanda, inicial);
  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      <MensajeForm estado={estado} />
      <input type="hidden" name="servicio" value={servicioId} />
      <ul className="divide-y divide-border border-y border-border">
        {platos.map((p) => (
          <li
            key={p.id}
            className="grid grid-cols-[1fr_5rem] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_5rem_16rem]"
          >
            <label htmlFor={`cant_${p.id}`}>
              {p.nombre} <span className="text-muted-foreground">· {formatoDinero(p.precio)}</span>
            </label>
            <Input
              id={`cant_${p.id}`}
              name={`cant_${p.id}`}
              type="number"
              min={0}
              max={20}
              defaultValue={0}
              aria-label={`Cantidad de ${p.nombre}`}
            />
            <Input
              name={`nota_${p.id}`}
              maxLength={120}
              placeholder="Nota (opcional)"
              aria-label={`Nota para ${p.nombre}`}
              className="col-span-2 sm:col-span-1"
            />
          </li>
        ))}
      </ul>
      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Enviando…" : "Enviar a cocina"}
      </Button>
    </form>
  );
}

export function AccionesComanda({
  comandaId,
  estado,
  esGerencia,
}: {
  comandaId: string;
  estado: string;
  esGerencia: boolean;
}) {
  const [resServida, accionServida, sirviendo] = useActionState(marcarServida, inicial);
  const [resAnular, accionAnular, anulando] = useActionState(anularComanda, inicial);
  return (
    <div className="flex flex-col gap-2">
      {estado === "lista" ? (
        <form action={accionServida}>
          <input type="hidden" name="comanda" value={comandaId} />
          <Button type="submit" size="sm" disabled={sirviendo}>
            Marcar servida
          </Button>
        </form>
      ) : null}
      {esGerencia && estado === "enviada" ? (
        <form action={accionAnular} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="comanda" value={comandaId} />
          <Input
            name="motivo"
            maxLength={200}
            placeholder="Motivo de la anulación"
            aria-label="Motivo de la anulación"
            className="w-64"
          />
          <Button type="submit" size="sm" variant="outline" disabled={anulando}>
            Anular
          </Button>
        </form>
      ) : null}
      <MensajeForm estado={resServida.error || resServida.ok ? resServida : resAnular} />
    </div>
  );
}

export function AccionesCuenta({
  servicioId,
  cuentaPedida,
}: {
  servicioId: string;
  cuentaPedida: boolean;
}) {
  const [resPedir, accionPedir, pidiendo] = useActionState(pedirCuenta, inicial);
  const [resCobrar, accionCobrar, cobrando] = useActionState(cobrarYCerrar, inicial);
  return (
    <div className="flex flex-col gap-3">
      <MensajeForm estado={resPedir.error || resPedir.ok ? resPedir : resCobrar} />
      <div className="flex flex-wrap items-end gap-3">
        {!cuentaPedida ? (
          <form action={accionPedir}>
            <input type="hidden" name="servicio" value={servicioId} />
            <Button type="submit" variant="outline" disabled={pidiendo}>
              Pedir la cuenta
            </Button>
          </form>
        ) : null}
        <form action={accionCobrar} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="servicio" value={servicioId} />
          <select
            name="metodo"
            defaultValue="efectivo"
            aria-label="Forma de pago"
            className="h-8 border border-input bg-background px-2 text-sm"
          >
            <option value="efectivo">Efectivo</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="transferencia">Transferencia</option>
          </select>
          <Button type="submit" disabled={cobrando}>
            {cobrando ? "Cobrando…" : "Cobrar y cerrar la mesa"}
          </Button>
        </form>
      </div>
    </div>
  );
}
