import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { requerirSesion } from "@/lib/auth/sesion";
import { destinoSeguro } from "@/lib/auth/validaciones";
import { createClient } from "@/lib/supabase/server";
import { FormularioCodigo } from "./formulario-codigo";
import { SalirDeSesion } from "@/components/panel/salir-de-sesion";

export const metadata: Metadata = { title: "Verificación en dos pasos · Brasa" };

export default async function PaginaDosPasos({ searchParams }: PageProps<"/panel/dos-pasos">) {
  const sesion = await requerirSesion();
  const { siguiente } = await searchParams;
  const destino = destinoSeguro(siguiente);

  if (sesion.aal === "aal2") redirect(destino);

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.nextLevel !== "aal2") redirect("/panel/dos-pasos/activar");

  return (
    <TarjetaAcceso
      titulo="Verificación en dos pasos"
      descripcion="Abre tu aplicación de autenticación y escribe el código de Brasa."
    >
      <FormularioCodigo siguiente={typeof siguiente === "string" ? siguiente : "panel"} />
      <SalirDeSesion />
    </TarjetaAcceso>
  );
}
