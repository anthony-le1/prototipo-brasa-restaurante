import type { Metadata } from "next";
import { requerirPerfil } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import { FilaInsumo, FormularioNuevoInsumo } from "./formularios";

export const metadata: Metadata = { title: "Insumos · Brasa" };

const numero = (n: number) =>
  new Intl.NumberFormat("es-EC", { maximumFractionDigits: 3 }).format(n);

export default async function PaginaInsumos() {
  await requerirPerfil(["gerencia"]);
  // RLS: solo gerencia lee insumos
  const supabase = await createClient();
  const { data } = await supabase
    .from("insumos")
    .select("id, nombre, unidad, costo_unitario, stock, stock_minimo")
    .eq("activo", true)
    .order("nombre");
  const insumos = (data ?? []).map((i) => ({
    ...i,
    costo_unitario: Number(i.costo_unitario),
    stock: Number(i.stock),
    stock_minimo: Number(i.stock_minimo),
  }));
  const bajos = insumos.filter((i) => i.stock <= i.stock_minimo).length;

  return (
    <main className="flex max-w-4xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Insumos</h1>
        <p className="text-muted-foreground">
          {insumos.length} insumos ·{" "}
          {bajos === 0 ? "ninguno bajo el mínimo" : `${bajos} en o bajo el mínimo`}. El stock baja
          solo al cobrar una mesa, según la receta de cada plato.
        </p>
      </header>

      <section aria-label="Lista de insumos">
        <ul className="divide-y divide-border border-y border-border">
          {insumos.map((i) => {
            const bajo = i.stock <= i.stock_minimo;
            return (
              <li key={i.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 pt-3">
                  <strong>{i.nombre}</strong>
                  <span>
                    {bajo ? "◆ Bajo · " : "● "}
                    {numero(i.stock)} {i.unidad}
                    <span className="text-muted-foreground">
                      {" "}
                      (mínimo {numero(i.stock_minimo)})
                    </span>
                  </span>
                </div>
                <FilaInsumo insumo={i} />
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="titulo-nuevo-insumo" className="flex flex-col gap-4">
        <h2
          id="titulo-nuevo-insumo"
          className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
        >
          Nuevo insumo
        </h2>
        <FormularioNuevoInsumo />
      </section>
    </main>
  );
}
