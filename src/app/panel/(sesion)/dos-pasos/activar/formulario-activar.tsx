"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MensajeForm } from "@/components/panel/mensaje-form";
import { confirmarActivacion, iniciarActivacion, type EstadoActivacion } from "./acciones";

export function FormularioActivar() {
  const [preparado, setPreparado] = useState<EstadoActivacion>({});
  const [preparando, iniciarTransicion] = useTransition();
  const [estado, accion, pendiente] = useActionState(confirmarActivacion, preparado);

  function comenzar() {
    iniciarTransicion(async () => setPreparado(await iniciarActivacion()));
  }

  if (!preparado.qr) {
    return (
      <div className="flex flex-col gap-5">
        <MensajeForm estado={{ error: preparado.error }} />
        <p className="text-muted-foreground">
          Necesitas una aplicación de autenticación en tu celular, como Google Authenticator,
          Microsoft Authenticator o Aegis.
        </p>
        <Button type="button" size="lg" onClick={comenzar} disabled={preparando}>
          {preparando ? "Preparando…" : "Empezar"}
        </Button>
      </div>
    );
  }

  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      <MensajeForm estado={{ error: estado.error }} />
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-muted-foreground">
        <li>Escanea este código con tu aplicación.</li>
        <li>Escribe el código de 6 números que te muestra.</li>
      </ol>
      {/* Imagen de Supabase Auth; un <img> no ejecuta scripts */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={preparado.qr}
        alt="Código QR para activar los dos pasos"
        width={192}
        height={192}
        className="size-48 self-center bg-white p-2"
      />
      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer">No puedo escanear</summary>
        <p className="mt-2">Escribe esta clave en tu aplicación:</p>
        <code className="mt-1 block break-all text-foreground">{preparado.secreto}</code>
      </details>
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
        />
      </div>
      <Button type="submit" size="lg" disabled={pendiente}>
        {pendiente ? "Verificando…" : "Activar"}
      </Button>
    </form>
  );
}
