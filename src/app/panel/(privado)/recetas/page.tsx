import type { Metadata } from "next";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoDinero } from "@/lib/dinero";
import { createClient } from "@/lib/supabase/server";
import { FormularioIngrediente } from "./formularios";

export const metadata: Metadata = { title: "Recetas y costos · Brasa" };

export default async function PaginaRecetas() {
  await requerirPerfil(["gerencia"]);
  const supabase = await createClient();
  const [costeo, insumos, recetas] = await Promise.all([
    supabase.rpc("costeo_platos"),
    supabase.from("insumos").select("id, nombre, unidad").eq("activo", true).order("nombre"),
    supabase.from("recetas").select("plato_id, insumo_id, cantidad"),
  ]);
  const listaInsumos = insumos.data ?? [];
  const porId = new Map(listaInsumos.map((i) => [i.id, i]));

  return (
    <main className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Recetas y costos</h1>
        <p className="text-muted-foreground">
          El costo de cada plato sale de su receta. Con ella, al cobrar una mesa baja el stock y, si
          un plato ya no alcanza para una porción, se marca agotado en la carta.
        </p>
      </header>

      <ul className="divide-y divide-border border-y border-border">
        {(costeo.data ?? []).map((p) => {
          const precio = Number(p.precio);
          const costo = Number(p.costo);
          const margen =
            precio > 0 && p.ingredientes > 0 ? Math.round(((precio - costo) / precio) * 100) : null;
          const lineas = (recetas.data ?? [])
            .filter((r) => r.plato_id === p.plato_id)
            .map((r) => ({
              insumo_id: r.insumo_id,
              nombre: porId.get(r.insumo_id)?.nombre ?? "Insumo",
              unidad: porId.get(r.insumo_id)?.unidad ?? "",
              cantidad: Number(r.cantidad),
            }));
          return (
            <li key={p.plato_id}>
              <details>
                <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
                  <strong>{p.nombre}</strong>
                  <span className="text-sm">
                    Precio {formatoDinero(precio)} · Costo {formatoDinero(costo)} ·{" "}
                    {margen === null ? "Sin receta" : `Margen ${margen} %`}
                    {p.porciones !== null ? ` · Alcanza para ${p.porciones}` : ""}
                  </span>
                </summary>
                <FormularioIngrediente
                  platoId={p.plato_id}
                  nombrePlato={p.nombre}
                  insumos={listaInsumos}
                  lineas={lineas}
                />
              </details>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
