import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoHora, minutosDesde } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { ActualizarSola, BotonListo } from "./controles";

export const metadata: Metadata = { title: "Cocina · Brasa" };

const MINUTOS_RETRASO = 15;

export default async function PaginaCocina({ searchParams }: PageProps<"/panel/cocina">) {
  await requerirPerfil(["cocina", "gerencia"]);
  const { partida } = await searchParams;

  // La función devuelve solo platos por preparar con su mesa: sin precios ni reservas
  const supabase = await createClient();
  const { data } = await supabase.rpc("pantalla_cocina");
  const filas = data ?? [];

  const partidas = [...new Set(filas.map((f) => f.partida))].sort();
  const elegida = typeof partida === "string" && partidas.includes(partida) ? partida : null;
  const visibles = elegida ? filas.filter((f) => f.partida === elegida) : filas;

  const comandas = new Map<
    string,
    { numero: number; mesa: string; enviada: string; estado: string; platos: typeof filas }
  >();
  for (const f of visibles) {
    const c = comandas.get(f.comanda_id) ?? {
      numero: f.numero,
      mesa: f.mesa,
      enviada: f.enviada_en,
      estado: f.comanda_estado,
      platos: [],
    };
    c.platos.push(f);
    comandas.set(f.comanda_id, c);
  }

  return (
    <main className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Cocina</h1>
        <ActualizarSola />
        <nav aria-label="Partida" className="flex flex-wrap gap-2 text-sm">
          <Link
            href="/panel/cocina"
            aria-current={!elegida ? "page" : undefined}
            className={`border px-3 py-1 ${!elegida ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
          >
            Todas
          </Link>
          {partidas.map((p) => (
            <Link
              key={p}
              href={`/panel/cocina?partida=${encodeURIComponent(p)}`}
              aria-current={elegida === p ? "page" : undefined}
              className={`border px-3 py-1 ${elegida === p ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
            >
              {p}
            </Link>
          ))}
        </nav>
      </header>

      {comandas.size === 0 ? (
        <p className="border-y border-border py-8 text-muted-foreground">
          No hay comandas por preparar.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...comandas.entries()].map(([id, c]) => {
            const minutos = minutosDesde(c.enviada);
            const retrasada = minutos >= MINUTOS_RETRASO && c.estado !== "lista";
            return (
              <article
                key={id}
                aria-label={`Mesa ${c.mesa}, comanda ${c.numero}`}
                className={`flex flex-col gap-3 border p-4 ${retrasada ? "border-marca-acento-2 border-2" : "border-border"}`}
              >
                <header className="flex items-baseline justify-between gap-2">
                  <h2 className="font-titulos text-2xl">Mesa {c.mesa}</h2>
                  <span className="text-sm">
                    {retrasada ? "◆ Retrasada · " : ""}
                    {minutos} min · {formatoHora(c.enviada)}
                  </span>
                </header>
                <p className="text-sm text-muted-foreground">
                  Comanda {c.numero} ·{" "}
                  {c.estado === "lista" ? "● Lista para servir" : "◐ En cocina"}
                </p>
                <ul className="flex flex-col gap-2">
                  {c.platos.map((p) => (
                    <li
                      key={p.item_id}
                      className="flex items-center justify-between gap-3 border-t border-border pt-2"
                    >
                      <span className={p.listo_en ? "text-muted-foreground line-through" : ""}>
                        <strong>{p.cantidad} ×</strong> {p.plato}
                        <span className="block text-xs text-muted-foreground">{p.partida}</span>
                        {p.nota ? <span className="block text-sm">Nota: {p.nota}</span> : null}
                      </span>
                      {p.listo_en ? (
                        <span aria-label="Listo">● Listo</span>
                      ) : (
                        <BotonListo itemId={p.item_id} nombre={p.plato} />
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
