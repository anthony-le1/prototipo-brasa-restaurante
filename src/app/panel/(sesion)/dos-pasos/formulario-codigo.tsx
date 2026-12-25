"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { verificarDosPasos } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioCodigo({ siguiente }: { siguiente: string }) {
  const [estado, accion, pendiente] = useActionState(verificarDosPasos, inicial);

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      <MensajeForm estado={estado} />
      <input type="hidden" name="siguiente" value={siguiente} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="codigo">Código de 6 números</Label>
        <Input
          id="codigo"
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
        />
      </div>
      <Button type="submit" size="lg" disabled={pendiente}>
        {pendiente ? "Verificando…" : "Verificar"}
      </Button>
    </form>
  );
}
