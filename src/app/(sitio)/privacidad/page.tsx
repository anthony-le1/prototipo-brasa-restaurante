import type { Metadata } from "next";
import Link from "next/link";
import { VERSION_POLITICA } from "@/lib/privacidad";

export const metadata: Metadata = { title: "Aviso de privacidad · Brasa" };

export default function PaginaPrivacidad() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 pt-32 pb-24">
      <p className="border border-marca-acento-2 px-3 py-2 text-sm">
        <strong className="text-marca-acento-2">Borrador. </strong>
        Este texto debe revisarlo un abogado antes de usar datos reales. Versión {VERSION_POLITICA}.
      </p>
      <h1 className="font-titulos text-4xl leading-tight">Aviso de privacidad</h1>

      <h2 className="font-titulos text-2xl">Quién usa tus datos</h2>
      <p className="text-muted-foreground">
        El restaurante es el responsable. Su proveedor tecnológico solo trata los datos siguiendo
        sus instrucciones.
      </p>

      <h2 className="font-titulos text-2xl">Qué datos pedimos y para qué</h2>
      <ul className="list-disc pl-5 text-muted-foreground">
        <li>Tu nombre y celular: para atender y confirmar tu reserva.</li>
        <li>
          Una nota, solo si tú la escribes (por ejemplo, una alergia): para avisar a cocina. Es un
          dato de salud, así que no la pidas si no hace falta.
        </li>
      </ul>
      <p className="text-muted-foreground">
        No guardamos tu historial de consumo ni datos de tarjetas. No usamos tus datos para
        promociones: eso requeriría otro permiso aparte.
      </p>

      <h2 className="font-titulos text-2xl">Cuánto tiempo los guardamos</h2>
      <p className="text-muted-foreground">
        La nota con una alergia se borra al terminar tu visita o al cancelar. Tu nombre y celular se
        anonimizan a los 12 meses.
      </p>

      <h2 className="font-titulos text-2xl">Tus derechos</h2>
      <p className="text-muted-foreground">
        Puedes pedir acceso, corrección, eliminación u oposición, y una copia de tus datos,
        escribiendo al restaurante. Puedes cancelar tu reserva en cualquier momento desde el enlace
        que recibes al reservar.
      </p>

      <Link href="/reservar" className="text-sm underline">
        Volver a reservar
      </Link>
    </main>
  );
}
