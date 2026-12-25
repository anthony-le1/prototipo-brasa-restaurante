import type { Metadata } from "next";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { FormularioRecuperar } from "./formulario-recuperar";

export const metadata: Metadata = { title: "Recuperar contraseña · Brasa" };

export default function PaginaRecuperar() {
  return (
    <TarjetaAcceso
      titulo="Recuperar contraseña"
      descripcion="Escribe tu correo y te enviamos un enlace para crear una nueva."
    >
      <FormularioRecuperar />
    </TarjetaAcceso>
  );
}
