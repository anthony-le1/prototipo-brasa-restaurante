import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoDinero } from "@/lib/dinero";
import { formatoHora } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { AccionesComanda, BotonAbrirMesa, FormularioPedido } from "./formularios";

export const metadata: Metadata = { title: "Mesa · Brasa" };

const ESTADO_COMANDA: Record<string, string> = {
  enviada: "◐ Enviada",
  en_preparacion: "◐ En preparación",
  lista: "● Lista",
  servida: "○ Servida",
  anulada: "○ Anulada",
};

export default async function PaginaMesa({ params }: PageProps<"/panel/mesa/[id]">) {
  const { perfil } = await requerirPerfil(["anfitrion", "mesero", "gerencia"]);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  // RLS: solo mesas y servicios del negocio de la sesión
  const supabase = await createClient();
  const { data: mesa } = await supabase
    .from("mesas")
    .select("id, codigo, puestos")
    .eq("id", id)
    .maybeSingle();
  if (!mesa) notFound();
  const { data: servicio } = await supabase
    .from("servicios_mesa")
    .select("id, abierto_en")
    .eq("mesa_id", id)
    .eq("estado", "abierto")
    .maybeSingle();

  // El anfitrión abre mesas pero no toma comandas ni ve precios
  const puedePedir = perfil.rol === "mesero" || perfil.rol === "gerencia";
  const comandas =
    servicio && puedePedir
      ? ((
          await supabase
            .from("comandas")
            .select("id, numero, estado, enviada_en, motivo_anulacion")
            .eq("servicio_id", servicio.id)
            .order("numero")
        ).data ?? [])
      : [];
  const items =
    comandas.length > 0
      ? ((
          await supabase
            .from("comanda_items")
            .select("id, comanda_id, nombre_plato, cantidad, nota, listo_en, anulado")
            .in(
              "comanda_id",
              comandas.map((c) => c.id),
            )
        ).data ?? [])
      : [];
  const precios = new Map(
    (items.length > 0
      ? ((
          await supabase
            .from("comanda_precios")
            .select("item_id, precio_unitario")
            .in(
              "item_id",
              items.map((i) => i.id),
            )
        ).data ?? [])
      : []
    ).map((p) => [p.item_id, Number(p.precio_unitario)]),
  );
  const platos =
    servicio && puedePedir
      ? (
          (
            await supabase
              .from("platos")
              .select("id, nombre, precio")
              .eq("activo", true)
              .eq("disponible", true)
              .not("partida_id", "is", null)
              .order("categoria_id")
              .order("orden")
          ).data ?? []
        ).map((p) => ({ id: p.id, nombre: p.nombre, precio: Number(p.precio) }))
      : [];

  const subtotal = items
    .filter((i) => !i.anulado)
    .reduce((suma, i) => suma + i.cantidad * (precios.get(i.id) ?? 0), 0);

  return (
    <main className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/panel/plano" className="text-sm text-muted-foreground underline">
          ← Plano del salón
        </Link>
        <h1 className="font-titulos text-4xl leading-tight">Mesa {mesa.codigo}</h1>
        <p className="text-muted-foreground">
          {mesa.puestos} puestos ·{" "}
          {servicio ? `● Abierta desde las ${formatoHora(servicio.abierto_en)}` : "○ Libre"}
        </p>
      </header>

      {!servicio ? (
        <section aria-label="Abrir mesa">
          <BotonAbrirMesa mesaId={mesa.id} />
        </section>
      ) : null}

      {servicio && puedePedir ? (
        <>
          <section aria-labelledby="titulo-comandas" className="flex flex-col gap-4">
            <h2
              id="titulo-comandas"
              className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
            >
              Comandas
            </h2>
            {comandas.length === 0 ? (
              <p className="border-y border-border py-4 text-muted-foreground">
                Todavía no se pidió nada.
              </p>
            ) : (
              comandas.map((c) => (
                <article key={c.id} className="flex flex-col gap-2 border border-border p-4">
                  <header className="flex flex-wrap justify-between gap-2">
                    <strong>Comanda {c.numero}</strong>
                    <span>
                      {ESTADO_COMANDA[c.estado] ?? c.estado} · {formatoHora(c.enviada_en)}
                    </span>
                  </header>
                  <ul className="text-[0.9375rem]">
                    {items
                      .filter((i) => i.comanda_id === c.id)
                      .map((i) => (
                        <li
                          key={i.id}
                          className={i.anulado ? "text-muted-foreground line-through" : ""}
                        >
                          {i.cantidad} × {i.nombre_plato} {i.listo_en ? "●" : "○"}
                          {i.nota ? (
                            <span className="text-muted-foreground"> · {i.nota}</span>
                          ) : null}
                        </li>
                      ))}
                  </ul>
                  {c.motivo_anulacion ? (
                    <p className="text-sm text-muted-foreground">Motivo: {c.motivo_anulacion}</p>
                  ) : null}
                  <AccionesComanda
                    comandaId={c.id}
                    estado={c.estado}
                    esGerencia={perfil.rol === "gerencia"}
                  />
                </article>
              ))
            )}
            {items.length > 0 ? (
              <p className="text-right">
                Subtotal de la mesa: <strong>{formatoDinero(subtotal)}</strong>
                <span className="block text-sm text-muted-foreground">
                  Sin impuestos ni propina: la cuenta llega en S5.
                </span>
              </p>
            ) : null}
          </section>

          <section aria-labelledby="titulo-pedido" className="flex flex-col gap-4">
            <h2
              id="titulo-pedido"
              className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
            >
              Nueva comanda
            </h2>
            <FormularioPedido servicioId={servicio.id} platos={platos} />
          </section>
        </>
      ) : null}
    </main>
  );
}
