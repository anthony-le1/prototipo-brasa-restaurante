import type { Metadata } from "next";
import { requerirPerfil } from "@/lib/auth/sesion";
import { formatoFechaHora } from "@/lib/fechas";
import { inicioDePeriodo } from "@/lib/reservas";
import { createClient } from "@/lib/supabase/server";
import { BotonesAviso } from "./botones";

export const metadata: Metadata = { title: "Avisos · Brasa" };

// Dirección pública del sitio, para el enlace de «ver o cancelar mi reserva»
const SITIO_URL = process.env.SITIO_URL ?? "http://localhost:3003";

export default async function PaginaAvisos() {
  await requerirPerfil(["anfitrion", "gerencia"]);
  // RLS: solo anfitrión y gerencia leen avisos y reservas, y solo las de su negocio
  const supabase = await createClient();
  const { data: avisos } = await supabase
    .from("avisos")
    .select("id, reserva_id, creado_en")
    .eq("estado", "pendiente")
    .order("creado_en");
  const ids = (avisos ?? []).map((a) => a.reserva_id);
  const { data: reservas } = ids.length
    ? await supabase
        .from("reservas")
        .select("id, nombre, celular, personas, periodo, estado, token")
        .in("id", ids)
    : { data: [] };
  const { data: negocio } = await supabase.from("negocios").select("nombre").maybeSingle();
  const porId = new Map((reservas ?? []).map((r) => [r.id, r]));

  return (
    <main className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Avisos</h1>
        <p className="text-muted-foreground">
          Mensajes de confirmación por enviar. «Abrir WhatsApp» abre el chat con el texto listo; al
          volver, marca el aviso como enviado. Todavía no hay envío automático: depende de una
          cuenta de Meta a nombre del restaurante.
        </p>
      </header>

      {(avisos ?? []).length === 0 ? (
        <p className="border-y border-border py-6 text-muted-foreground">
          No hay avisos pendientes.
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {(avisos ?? []).map((a) => {
            const r = porId.get(a.reserva_id);
            if (!r?.celular) return null;
            const cuando = formatoFechaHora(inicioDePeriodo(r.periodo));
            const texto =
              `Hola ${r.nombre}, ` +
              (r.estado === "confirmada"
                ? `tu reserva en ${negocio?.nombre ?? "el restaurante"} está confirmada: ${cuando}, ${r.personas} ${r.personas === 1 ? "persona" : "personas"}.`
                : `recibimos tu reserva en ${negocio?.nombre ?? "el restaurante"} para ${cuando} (${r.personas} ${r.personas === 1 ? "persona" : "personas"}). Te confirmaremos pronto.`) +
              ` Para verla o cancelarla: ${SITIO_URL}/reserva/${r.token}`;
            const enlace = `https://wa.me/${r.celular}?text=${encodeURIComponent(texto)}`;
            return (
              <li key={a.id} className="flex flex-col gap-2 py-4">
                <p>
                  <strong>{r.nombre}</strong>{" "}
                  <span className="text-muted-foreground">
                    · {r.personas} p. · {cuando} ·{" "}
                    {r.estado === "confirmada" ? "● Confirmada" : "◐ Pendiente"}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">{texto}</p>
                <BotonesAviso avisoId={a.id} enlace={enlace} />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
