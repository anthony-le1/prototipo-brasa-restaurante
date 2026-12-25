"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { requerirPerfil } from "@/lib/auth/sesion";
import { mensajeDeError } from "@/lib/errores-bd";
import { createClient } from "@/lib/supabase/server";

export async function marcarListo(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["cocina", "gerencia"]);
  const item = z.uuid().safeParse(formData.get("item"));
  if (!item.success) return { error: "El plato no es válido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_listo", { p_item: item.data });
  if (error) return { error: mensajeDeError(error) };
  revalidatePath("/panel/cocina");
  return { ok: "Listo." };
}
