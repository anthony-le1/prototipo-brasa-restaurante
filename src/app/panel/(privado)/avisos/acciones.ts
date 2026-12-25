"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { requerirPerfil } from "@/lib/auth/sesion";
import { mensajeDeError } from "@/lib/errores-bd";
import { createClient } from "@/lib/supabase/server";

export async function gestionarAviso(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["anfitrion", "gerencia"]);
  const datos = z
    .object({ aviso: z.uuid(), estado: z.enum(["enviado", "descartado"]) })
    .safeParse({ aviso: formData.get("aviso"), estado: formData.get("estado") });
  if (!datos.success) return { error: "El aviso no es válido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_aviso", {
    p_aviso: datos.data.aviso,
    p_estado: datos.data.estado,
  });
  if (error) return { error: mensajeDeError(error) };
  revalidatePath("/panel/avisos");
  return { ok: datos.data.estado === "enviado" ? "Marcado como enviado." : "Aviso descartado." };
}
