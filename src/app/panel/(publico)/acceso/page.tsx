import type { Metadata } from "next";
import { TarjetaAcceso } from "@/components/panel/tarjeta-acceso";
import { FormularioAcceso } from "./formulario-acceso";

export const metadata: Metadata = { title: "Entrar · Brasa" };

const AVISOS: Record<string, string> = {
  "sin-acceso": "Tu cuenta no tiene acceso al panel. Pide ayuda a tu gerencia.",
  salio: "Cerraste la sesión.",
};

export default async function PaginaAcceso({ searchParams }: PageProps<"/panel/acceso">) {
  const { motivo } = await searchParams;
  const aviso = typeof motivo === "string" ? AVISOS[motivo] : undefined;

  return (
    <TarjetaAcceso titulo="Entrar al panel" descripcion="Solo para el equipo del restaurante.">
      {aviso ? (
        <p role="status" className="border border-border px-3 py-2 text-sm">
          {aviso}
        </p>
      ) : null}
      <FormularioAcceso />
    </TarjetaAcceso>
  );
}
