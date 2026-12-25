import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { FormularioConfirmar } from "./formulario-confirmar";

export const metadata: Metadata = { title: "Confirmar enlace · Brasa", robots: { index: false } };

export default async function PaginaConfirmar({ searchParams }: PageProps<"/panel/confirmar">) {
  const { token_hash: tokenHash, type } = await searchParams;
  const valido =
    typeof tokenHash === "string" &&
    /^[A-Za-z0-9_-]{10,200}$/.test(tokenHash) &&
    (type === "invite" || type === "recovery");

  if (!valido) {
    return (
      <TarjetaAcceso titulo="Enlace no válido">
        <p className="text-muted-foreground">El enlace está incompleto o ya no sirve.</p>
        <Link href="/panel/recuperar" className="text-sm underline">
          Pedir un enlace nuevo
        </Link>
      </TarjetaAcceso>
    );
  }

  const invitacion = type === "invite";
  return (
    <TarjetaAcceso
      titulo={invitacion ? "Te invitaron al panel" : "Cambiar tu contraseña"}
      descripcion={
        invitacion
          ? "Continúa para crear tu contraseña y entrar."
          : "Continúa para elegir una contraseña nueva."
      }
    >
      <FormularioConfirmar tokenHash={tokenHash} tipo={type} />
    </TarjetaAcceso>
  );
}
