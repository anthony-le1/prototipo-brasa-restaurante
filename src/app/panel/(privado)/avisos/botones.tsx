"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeForm } from "@/components/panel/mensaje-form";
import type { EstadoForm } from "@/lib/auth/estado";
import { gestionarAviso } from "./acciones";

const inicial: EstadoForm = {};

export function BotonesAviso({ avisoId, enlace }: { avisoId: string; enlace: string }) {
  const [estado, accion, pendiente] = useActionState(gestionarAviso, inicial);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={enlace}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-7 items-center border border-primary bg-primary px-3 text-sm text-primary-foreground"
        >
          Abrir WhatsApp
        </a>
        <form action={accion}>
          <input type="hidden" name="aviso" value={avisoId} />
          <input type="hidden" name="estado" value="enviado" />
          <Button type="submit" size="sm" variant="outline" disabled={pendiente}>
            Ya lo envié
          </Button>
        </form>
        <form action={accion}>
          <input type="hidden" name="aviso" value={avisoId} />
          <input type="hidden" name="estado" value="descartado" />
          <Button type="submit" size="sm" variant="outline" disabled={pendiente}>
            Descartar
          </Button>
        </form>
      </div>
      <MensajeForm estado={estado} />
    </div>
  );
}
