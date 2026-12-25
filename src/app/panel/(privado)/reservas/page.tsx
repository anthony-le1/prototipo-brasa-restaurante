import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/sesion";
import { esFecha, formatoHora, hoyLocal, sumarDias } from "@/lib/fechas";
import { DESPLAZAMIENTO_HORARIO, ESTADOS_RESERVA, inicioDePeriodo } from "@/lib/reservas";
import { createClient } from "@/lib/supabase/server";
import { AccionesReserva } from "./acciones-reserva";
import { FormularioNuevaReserva } from "./formulario-reserva";

export const metadata: Metadata = { title: "Reservas · Brasa" };

export default async function PaginaReservas({ searchParams }: PageProps<"/panel/reservas">) {
  await requerirPerfil(["anfitrion", "gerencia"]);
  const { fecha: f } = await searchParams;
  const hoy = hoyLocal();
  const fecha = esFecha(f) ? f : hoy;

  // RLS: solo lo del negocio de la sesión, y solo anfitrión y gerencia ven a los comensales
  const supabase = await createClient();
  const [reservas, mesas] = await Promise.all([
    supabase
      .from("reservas")
      .select("id, mesa_id, nombre, celular, personas, periodo, estado, nota, origen")
      .overlaps(
        "periodo",
        `[${fecha}T00:00:00${DESPLAZAMIENTO_HORARIO},${sumarDias(fecha, 1)}T00:00:00${DESPLAZAMIENTO_HORARIO})`,
      ),
    supabase.from("mesas").select("id, codigo, puestos").eq("activo", true).order("codigo"),
  ]);

  const listaMesas = mesas.data ?? [];
  const codigoDe = new Map(listaMesas.map((m) => [m.id, m.codigo]));
  const filas = (reservas.data ?? [])
    .map((r) => ({ ...r, inicio: inicioDePeriodo(r.periodo) }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  const activas = filas.filter((r) => ["pendiente", "confirmada", "sentada"].includes(r.estado));

  return (
    <main className="flex max-w-5xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Reservas</h1>
        <p className="text-muted-foreground">
          {activas.length} activas · {activas.reduce((n, r) => n + r.personas, 0)} personas ese día.
        </p>
        <nav aria-label="Día" className="flex items-center gap-3 text-sm">
          <Link href={`/panel/reservas?fecha=${sumarDias(fecha, -1)}`} className="underline">
            ← Día anterior
          </Link>
          <strong>{fecha}</strong>
          <Link href={`/panel/reservas?fecha=${sumarDias(fecha, 1)}`} className="underline">
            Día siguiente →
          </Link>
          {fecha !== hoy ? (
            <Link href="/panel/reservas" className="underline">
              Hoy
            </Link>
          ) : null}
        </nav>
      </header>

      <section aria-label="Reservas del día">
        {filas.length === 0 ? (
          <p className="border-y border-border py-6 text-muted-foreground">
            No hay reservas ese día.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.9375rem]">
              <thead className="text-[0.625rem] uppercase tracking-[0.16em] text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-3 pr-4 font-normal">
                    Hora
                  </th>
                  <th scope="col" className="py-3 pr-4 font-normal">
                    Persona
                  </th>
                  <th scope="col" className="py-3 pr-4 font-normal">
                    Mesa
                  </th>
                  <th scope="col" className="py-3 pr-4 font-normal">
                    Estado
                  </th>
                  <th scope="col" className="py-3 font-normal">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map((r) => (
                  <tr key={r.id} className="border-b border-border align-top">
                    <td className="py-3 pr-4 whitespace-nowrap">{formatoHora(r.inicio)}</td>
                    <td className="py-3 pr-4">
                      {r.nombre} <span className="text-muted-foreground">· {r.personas} p.</span>
                      <span className="block text-sm text-muted-foreground">
                        {r.celular ?? "Sin celular"}
                        {r.origen === "web" ? " · web" : ""}
                      </span>
                      {r.nota ? <span className="block text-sm">Nota: {r.nota}</span> : null}
                    </td>
                    <td className="py-3 pr-4">{codigoDe.get(r.mesa_id)}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {ESTADOS_RESERVA[r.estado as keyof typeof ESTADOS_RESERVA] ?? r.estado}
                    </td>
                    <td className="py-3">
                      <AccionesReserva
                        reservaId={r.id}
                        estado={r.estado}
                        mesaId={r.mesa_id}
                        mesas={listaMesas}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="titulo-nueva" className="flex flex-col gap-4">
        <h2 id="titulo-nueva" className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Nueva reserva (teléfono o en persona)
        </h2>
        <FormularioNuevaReserva fecha={fecha} mesas={listaMesas} />
      </section>
    </main>
  );
}
