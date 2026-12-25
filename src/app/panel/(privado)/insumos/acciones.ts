"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { primerError } from "@/lib/auth/validaciones";
import { requerirPerfil } from "@/lib/auth/sesion";
import { numeroDeTexto } from "@/lib/dinero";
import { mensajeDeError } from "@/lib/errores-bd";
import { createClient } from "@/lib/supabase/server";

const numero = (mensaje: string) => z.number(mensaje).finite(mensaje);

const esquemaInsumo = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  nombre: z.string().trim().min(1, "Escribe el nombre.").max(80, "El nombre es muy largo."),
  unidad: z.enum(["g", "ml", "u"], "Elige la unidad."),
  costo: numero("Escribe el costo (por g, ml o unidad).").min(0, "El costo no puede ser negativo."),
  minimo: numero("Escribe el mínimo.").min(0, "El mínimo no puede ser negativo."),
  inicial: numero("El stock inicial no es válido.").min(0).optional(),
});

export async function guardarInsumo(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);
  const inicial = formData.get("inicial");
  const datos = esquemaInsumo.safeParse({
    id: formData.get("id") ?? "",
    nombre: formData.get("nombre"),
    unidad: formData.get("unidad"),
    costo: numeroDeTexto(formData.get("costo")),
    minimo: numeroDeTexto(formData.get("minimo")),
    inicial: inicial === null || inicial === "" ? undefined : numeroDeTexto(inicial),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("guardar_insumo", {
    // La función acepta null (insumo nuevo); el generador de tipos no lo refleja
    p_id: (datos.data.id || null) as string,
    p_nombre: datos.data.nombre,
    p_unidad: datos.data.unidad,
    p_costo: datos.data.costo,
    p_stock_minimo: datos.data.minimo,
  });
  if (error || !id) return { error: error ? mensajeDeError(error) : "No se pudo guardar." };

  if (!datos.data.id && datos.data.inicial) {
    const { error: e2 } = await supabase.rpc("ajustar_stock", {
      p_insumo: id,
      p_cantidad: datos.data.inicial,
      p_tipo: "compra",
      p_nota: "Stock inicial",
    });
    if (e2) return { error: mensajeDeError(e2) };
  }
  revalidatePath("/panel/insumos");
  revalidatePath("/panel/recetas");
  return { ok: datos.data.id ? "Insumo actualizado." : "Insumo creado." };
}

const esquemaMovimiento = z.object({
  insumo: z.uuid(),
  tipo: z.enum(["compra", "ajuste"]),
  cantidad: numero("Escribe la cantidad.").refine((n) => n !== 0, "La cantidad no puede ser cero."),
  nota: z.string().trim().max(120, "La nota es muy larga."),
});

export async function moverStock(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);
  const datos = esquemaMovimiento.safeParse({
    insumo: formData.get("insumo"),
    tipo: formData.get("tipo"),
    cantidad: numeroDeTexto(formData.get("cantidad")),
    nota: formData.get("nota") ?? "",
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("ajustar_stock", {
    p_insumo: datos.data.insumo,
    p_cantidad: datos.data.cantidad,
    p_tipo: datos.data.tipo,
    p_nota: datos.data.nota,
  });
  if (error) return { error: mensajeDeError(error) };
  revalidatePath("/panel/insumos");
  revalidatePath("/panel/recetas");
  return { ok: "Stock actualizado." };
}
