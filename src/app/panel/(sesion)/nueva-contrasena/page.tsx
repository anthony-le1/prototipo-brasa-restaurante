import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { requerirSesion } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import { FormularioContrasena } from "./formulario-contrasena";

export const metadata: Metadata = { title: "Nueva contraseña · Brasa" };

export default async function PaginaNuevaContrasena() {
  await requerirSesion();

  // Quien ya tiene dos pasos debe completarlos antes de cambiar la contraseña
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    redirect("/panel/dos-pasos?siguiente=nueva-contrasena");
  }

  return (
    <TarjetaAcceso titulo="Elige tu contraseña" descripcion="Con ella entrarás al panel.">
      <FormularioContrasena />
    </TarjetaAcceso>
  );
}
