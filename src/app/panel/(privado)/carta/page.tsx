import type { Metadata } from "next";
import { nombresAlergenos } from "@/lib/alergenos";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoDinero } from "@/lib/dinero";
import { createClient } from "@/lib/supabase/server";
import { FormularioPlato } from "./formulario-plato";
import { InterruptorAgotado } from "./interruptor-agotado";

export const metadata: Metadata = { title: "Carta · Brasa" };

export default async function PaginaCarta() {
  await requerirPerfil(["gerencia"]);

  // RLS: solo lo del negocio de la sesión
  const supabase = await createClient();
  const [categorias, partidas, platos] = await Promise.all([
    supabase.from("categorias_carta").select("id, nombre").eq("activo", true).order("orden"),
    supabase.from("partidas").select("id, nombre").eq("activo", true).order("nombre"),
    supabase
      .from("platos")
      .select(
        "id, categoria_id, partida_id, nombre, descripcion, precio, alergenos, disponible, activo, orden",
      )
      .order("orden"),
  ]);

  const listaCategorias = categorias.data ?? [];
  const listaPartidas = partidas.data ?? [];
  const todos = platos.data ?? [];
  const enWeb = todos.filter((p) => p.activo && p.disponible).length;

  return (
    <main className="flex max-w-4xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Carta</h1>
        <p className="text-muted-foreground">
          {enWeb} de {todos.length} platos se ven en la web. Un plato agotado desaparece del sitio
          al instante.
        </p>
      </header>

      {listaCategorias.map((cat) => (
        <section key={cat.id} aria-labelledby={`cat-${cat.id}`} className="flex flex-col gap-2">
          <h2
            id={`cat-${cat.id}`}
            className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
          >
            {cat.nombre}
          </h2>
          <ul className="divide-y divide-border border-y border-border">
            {todos
              .filter((p) => p.categoria_id === cat.id)
              .map((p) => (
                <li key={p.id} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className={p.activo ? "" : "text-muted-foreground line-through"}>
                        {p.nombre} <span className="text-primary">{formatoDinero(p.precio)}</span>
                        {p.activo ? null : <span className="ml-2 no-underline">(retirado)</span>}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {p.descripcion}
                        {p.alergenos.length ? ` · Contiene: ${nombresAlergenos(p.alergenos)}` : ""}
                      </p>
                    </div>
                    <InterruptorAgotado
                      platoId={p.id}
                      nombre={p.nombre}
                      disponible={p.disponible}
                    />
                  </div>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-muted-foreground">Editar</summary>
                    <div className="pt-4">
                      <FormularioPlato
                        plato={{ ...p, precio: Number(p.precio) }}
                        categorias={listaCategorias}
                        partidas={listaPartidas}
                      />
                    </div>
                  </details>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="titulo-nuevo" className="flex flex-col gap-4">
        <h2 id="titulo-nuevo" className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Nuevo plato
        </h2>
        <FormularioPlato categorias={listaCategorias} partidas={listaPartidas} />
      </section>
    </main>
  );
}
