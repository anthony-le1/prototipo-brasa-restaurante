import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatoFechaHora } from "@/lib/fechas";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { BotonCancelar } from "./boton-cancelar";

export const metadata: Metadata = { title: "Tu reserva · Brasa", robots: { index: false } };

const ESTADOS: Record<string, string> = {
  pendiente: "◐ Recibida: te confirmaremos pronto",
  confirmada: "● Confirmada",
  sentada: "● En el salón",
  cerrada: "○ Finalizada",
  no_asistio: "○ No asistió",
  cancelada: "○ Cancelada",
};

export default async function PaginaReserva({ params }: PageProps<"/reserva/[token]">) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();

  const { data } = await crearClienteAdmin().rpc("reserva_por_token", { p_token: token });
  const reserva = data?.[0];
  if (!reserva) notFound();

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-6 pt-32 pb-24">
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {reserva.negocio}
        </p>
        <h1 className="font-titulos text-[clamp(2rem,5vw,3rem)] leading-[1.1]">Tu reserva</h1>
      </header>

      <dl className="divide-y divide-border border-y border-border">
        <div className="flex justify-between gap-6 py-3">
          <dt>Estado</dt>
          <dd role="status">{ESTADOS[reserva.estado] ?? reserva.estado}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt>Cuándo</dt>
          <dd className="text-right first-letter:uppercase">
            {formatoFechaHora(reserva.inicio, reserva.zona_horaria)}
          </dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt>Personas</dt>
          <dd>{reserva.personas}</dd>
        </div>
      </dl>

      {reserva.cancelable ? <BotonCancelar token={token} /> : null}

      <p className="text-sm text-muted-foreground">
        Guarda este enlace: es la forma de ver o cancelar tu reserva. Vence un día después de tu
        visita.
      </p>
      <Link href="/" className="text-sm text-muted-foreground underline">
        Volver al inicio
      </Link>
    </main>
  );
}
