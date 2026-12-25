"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { confirmarEnlace } from "./acciones";

const inicial: EstadoForm = {};

export function FormularioConfirmar({
  tokenHash,
  tipo,
}: {
  tokenHash: string;
  tipo: "invite" | "recovery";
}) {
  const [estado, accion, pendiente] = useActionState(confirmarEnlace, inicial);

  return (
    <form action={accion} className="flex flex-col gap-5">
      <MensajeForm estado={estado} />
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={tipo} />
      <Button type="submit" size="lg" disabled={pendiente}>
        {pendiente ? "Verificando…" : "Continuar"}
      </Button>
    </form>
  );
}
