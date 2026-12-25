import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoHora } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Plano del salón · Brasa" };

// Cada estado lleva glifo y texto, nunca solo color (README, Accesibilidad)
const ESTADO = {
  libre: { glifo: "○", texto: "Libre", clase: "border-border bg-secondary" },
  reservada: { glifo: "◐", texto: "Reservada", clase: "border-dashed border-primary bg-secondary" },
  cuenta: { glifo: "◆", texto: "Cuenta pedida", clase: "border-primary bg-primary/20" },
  ocupada: { glifo: "●", texto: "Ocupada", clase: "border-marca-acento-2 bg-marca-acento-2/25" },
} as const;

export default async function PaginaPlano() {
  await requerirPerfil(["anfitrion", "mesero", "gerencia"]);

  // La función devuelve el estado de cada mesa sin nombres ni celulares
  const supabase = await createClient();
  const { data } = await supabase.rpc("plano_salon");
  const mesas = data ?? [];

  const zonas = [...new Set(mesas.map((m) => m.zona))];
  const cuenta = (estado: string) => mesas.filter((m) => m.estado === estado).length;

  return (
    <main className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Plano del salón</h1>
        <p className="text-muted-foreground">
          {cuenta("libre")} libres · {cuenta("reservada")} reservadas en la próxima hora ·{" "}
          {cuenta("ocupada")} ocupadas · {cuenta("cuenta")} piden la cuenta.{" "}
          <Link href="/panel/plano" className="underline">
            Actualizar
          </Link>
        </p>
      </header>

      {zonas.map((zona) => (
        <section key={zona} aria-labelledby={`zona-${zona}`} className="flex flex-col gap-3">
          <h2
            id={`zona-${zona}`}
            className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
          >
            {zona}
          </h2>
          <div className="relative h-72 border border-border sm:h-80">
            {mesas
              .filter((m) => m.zona === zona)
              .map((m) => {
                const e = ESTADO[m.estado as keyof typeof ESTADO] ?? ESTADO.libre;
                return (
                  <Link
                    key={m.mesa_id}
                    href={`/panel/mesa/${m.mesa_id}`}
                    aria-label={`Mesa ${m.codigo}, ${m.puestos} puestos, ${e.texto}. Abrir`}
                    className={`absolute flex size-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center border text-center text-xs ${
                      m.forma === "redonda" ? "rounded-full" : ""
                    } ${e.clase}`}
                    style={{ left: `${m.pos_x}%`, top: `${m.pos_y}%` }}
                  >
                    <strong className="text-sm">{m.codigo}</strong>
                    <span>
                      {e.glifo} {e.texto}
                    </span>
                    <span className="text-muted-foreground">
                      {m.proxima && m.estado !== "ocupada"
                        ? formatoHora(m.proxima)
                        : `${m.puestos} p.`}
                    </span>
                  </Link>
                );
              })}
          </div>
        </section>
      ))}
      <p className="text-sm text-muted-foreground">
        Las mesas reservadas muestran la hora de la próxima reserva. Para sentar a alguien, entra a
        Reservas.
      </p>
    </main>
  );
}
