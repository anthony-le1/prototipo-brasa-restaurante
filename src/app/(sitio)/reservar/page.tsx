import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esFecha, hoyLocal, sumarDias } from "@/lib/fechas";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { NEGOCIO_SLUG } from "@/lib/supabase/publico";
import { FormularioReserva } from "./formulario-reserva";

export const metadata: Metadata = { title: "Reservar mesa · Brasa" };

export default async function PaginaReservar({ searchParams }: PageProps<"/reservar">) {
  const { fecha, personas } = await searchParams;
  const hoy = hoyLocal();
  const maximo = sumarDias(hoy, 60);

  const nPersonas = Number(personas);
  const consultaValida =
    esFecha(fecha) &&
    fecha >= hoy &&
    fecha <= maximo &&
    Number.isInteger(nPersonas) &&
    nPersonas >= 1 &&
    nPersonas <= 12;

  let horas: string[] = [];
  if (consultaValida) {
    // El servidor consulta con la clave de servicio una función que solo devuelve horas libres
    const { data } = await crearClienteAdmin().rpc("horas_disponibles_web", {
      p_slug: NEGOCIO_SLUG,
      p_fecha: fecha,
      p_personas: nPersonas,
    });
    horas = (data ?? []).map((f) => f.hora.slice(0, 5));
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-6 pt-32 pb-24">
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Reservar</p>
        <h1 className="font-titulos text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.1] tracking-[-0.018em]">
          Tu mesa, sin esperas
        </h1>
      </header>

      <form method="get" className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="fecha">Día</Label>
          <Input
            id="fecha"
            name="fecha"
            type="date"
            min={hoy}
            max={maximo}
            defaultValue={consultaValida ? fecha : hoy}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="personas">Personas</Label>
          <select
            id="personas"
            name="personas"
            defaultValue={consultaValida ? nPersonas : 2}
            className="h-8 border border-input bg-background px-2 text-sm"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline" size="lg">
          Ver horas
        </Button>
      </form>

      {consultaValida ? (
        horas.length > 0 ? (
          <FormularioReserva fecha={fecha} personas={nPersonas} horas={horas} />
        ) : (
          <p role="status" className="border border-border px-4 py-3">
            No hay mesas para {nPersonas} {nPersonas === 1 ? "persona" : "personas"} ese día. Prueba
            con otra fecha, o escríbenos por WhatsApp para grupos grandes.
          </p>
        )
      ) : (
        <p className="text-muted-foreground">
          Elige el día y cuántas personas son para ver las horas libres.
        </p>
      )}

      <Link href="/" className="text-sm text-muted-foreground underline">
        Volver al inicio
      </Link>
    </main>
  );
}
