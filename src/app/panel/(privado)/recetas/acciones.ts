"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { primerError } from "@/lib/auth/validaciones";
import { requerirPerfil } from "@/lib/auth/sesion";
import { numeroDeTexto } from "@/lib/dinero";
import { mensajeDeError } from "@/lib/errores-bd";
import { createClient } from "@/lib/supabase/server";

const esquema = z.object({
  plato: z.uuid(),
  insumo: z.uuid("Elige un insumo."),
  cantidad: z
    .number("Escribe la cantidad.")
    .finite("Escribe la cantidad.")
    .min(0, "La cantidad no puede ser negativa."),
});

// Cantidad 0 quita el ingrediente
export async function guardarIngrediente(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);
  const datos = esquema.safeParse({
    plato: formData.get("plato"),
    insumo: formData.get("insumo"),
    cantidad: numeroDeTexto(formData.get("cantidad")),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_receta", {
    p_plato: datos.data.plato,
    p_insumo: datos.data.insumo,
    p_cantidad: datos.data.cantidad,
  });
  if (error) return { error: mensajeDeError(error) };
  revalidatePath("/panel/recetas");
  return { ok: datos.data.cantidad === 0 ? "Ingrediente quitado." : "Receta actualizada." };
}
