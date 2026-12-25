import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { SalirDeSesion } from "@/components/panel/salir-de-sesion";
import { requerirSesion } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import { FormularioActivar } from "./formulario-activar";

export const metadata: Metadata = { title: "Activar dos pasos · Brasa" };

export default async function PaginaActivar() {
  await requerirSesion();

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.nextLevel === "aal2") redirect("/panel/dos-pasos");

  return (
    <TarjetaAcceso
      titulo="Activa los dos pasos"
      descripcion="Tu rol los exige: además de la contraseña, pedimos un código de tu celular."
    >
      <FormularioActivar />
      <SalirDeSesion />
    </TarjetaAcceso>
  );
}
