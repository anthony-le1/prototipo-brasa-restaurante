"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { reservarMesa } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioReserva({
  fecha,
  personas,
  horas,
}: {
  fecha: string;
  personas: number;
  horas: string[];
}) {
  const [estado, accion, pendiente] = useActionState(reservarMesa, inicial);

  return (
    <form action={accion} className="flex max-w-xl flex-col gap-6" noValidate>
      <MensajeForm estado={estado} />
      <input type="hidden" name="fecha" value={fecha} />
      <input type="hidden" name="personas" value={personas} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm">Hora</legend>
        <div className="flex flex-wrap gap-2">
          {horas.map((h, i) => (
            <label
              key={h}
              className="cursor-pointer border border-input px-4 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring"
            >
              <input
                type="radio"
                name="hora"
                value={h}
                defaultChecked={estado.valores?.hora ? h === estado.valores.hora : i === 0}
                className="sr-only"
              />
              {h}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          name="nombre"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={estado.valores?.nombre}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="celular">Celular</Label>
        <Input
          id="celular"
          name="celular"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          maxLength={20}
          defaultValue={estado.valores?.celular}
        />
        <p className="text-sm text-muted-foreground">Lo usamos solo para confirmar tu reserva.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nota">¿Algo que debamos saber? (opcional)</Label>
        <Input
          id="nota"
          name="nota"
          maxLength={200}
          aria-describedby="ayuda-nota"
          defaultValue={estado.valores?.nota}
        />
        <p id="ayuda-nota" className="text-sm text-muted-foreground">
          Si escribes una alergia, la usamos solo para avisar a cocina y la borramos al terminar tu
          visita.
        </p>
      </div>

      {/* Campo trampa para robots: fuera de la vista y del teclado */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Sitio web
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="acepto" className="mt-1 accent-primary" required />
        <span>
          Acepto que el restaurante use mi nombre y celular para atender esta reserva, como explica
          el{" "}
          <Link href="/privacidad" target="_blank" className="underline">
            aviso de privacidad
          </Link>
          .
        </span>
      </label>

      <Button type="submit" size="lg" disabled={pendiente} className="self-start">
        {pendiente ? "Reservando…" : "Confirmar reserva"}
      </Button>
    </form>
  );
}
