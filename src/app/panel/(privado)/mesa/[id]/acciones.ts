"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { primerError } from "@/lib/auth/validaciones";
import { requerirPerfil } from "@/lib/auth/sesion";
import { mensajeDeError } from "@/lib/errores-bd";
import { createClient } from "@/lib/supabase/server";

function refrescar() {
  revalidatePath("/panel/plano");
  revalidatePath("/panel/mesa/[id]", "page");
  revalidatePath("/panel/cocina");
}

export async function abrirMesa(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["anfitrion", "mesero", "gerencia"]);
  const mesa = z.uuid().safeParse(formData.get("mesa"));
  if (!mesa.success) return { error: "La mesa no es válida." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("abrir_mesa", {
    p_mesa: mesa.data,
    // La función acepta null (mesa sin reserva); el generador de tipos no lo refleja
    p_reserva: null as unknown as string,
  });
  if (error) return { error: mensajeDeError(error) };
  refrescar();
  return { ok: "Mesa abierta." };
}

const lineaPedido = z.object({
  plato_id: z.uuid(),
  cantidad: z.number().int().min(1).max(20),
  nota: z.string().trim().max(120, "Una nota es muy larga (máximo 120 letras)."),
});

export async function enviarComanda(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["mesero", "gerencia"]);
  const servicio = z.uuid().safeParse(formData.get("servicio"));
  if (!servicio.success) return { error: "La mesa no es válida." };

  // Cada plato llega como cant_<id> y nota_<id>; solo se envían los que tienen cantidad
  const lineas: unknown[] = [];
  for (const [clave, valor] of formData.entries()) {
    if (!clave.startsWith("cant_")) continue;
    const cantidad = Number(valor);
    if (!cantidad) continue;
    const id = clave.slice(5);
    lineas.push({ plato_id: id, cantidad, nota: String(formData.get(`nota_${id}`) ?? "") });
  }
  if (lineas.length === 0) return { error: "Elige al menos un plato." };
  const datos = z.array(lineaPedido).max(30).safeParse(lineas);
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("enviar_comanda", {
    p_servicio: servicio.data,
    p_items: datos.data,
  });
  if (error) return { error: mensajeDeError(error) };
  refrescar();
  return { ok: "Comanda enviada a cocina." };
}

export async function marcarServida(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["mesero", "gerencia"]);
  const comanda = z.uuid().safeParse(formData.get("comanda"));
  if (!comanda.success) return { error: "La comanda no es válida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_servida", { p_comanda: comanda.data });
  if (error) return { error: mensajeDeError(error) };
  refrescar();
  return { ok: "Marcada como servida." };
}

export async function anularComanda(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);
  const datos = z
    .object({
      comanda: z.uuid(),
      motivo: z.string().trim().min(3, "Escribe el motivo.").max(200, "El motivo es muy largo."),
    })
    .safeParse({ comanda: formData.get("comanda"), motivo: formData.get("motivo") });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("anular_comanda", {
    p_comanda: datos.data.comanda,
    p_motivo: datos.data.motivo,
  });
  if (error) return { error: mensajeDeError(error) };
  refrescar();
  return { ok: "Comanda anulada." };
}
