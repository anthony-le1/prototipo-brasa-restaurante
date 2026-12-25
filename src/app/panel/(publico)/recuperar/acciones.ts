"use server";

import { createClient } from "@/lib/supabase/server";
import type { EstadoForm } from "@/lib/auth/estado";
import { correo } from "@/lib/auth/validaciones";

// La respuesta es la misma exista o no la cuenta.
export async function solicitarRecuperacion(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const datos = correo.safeParse(formData.get("correo"));
  if (!datos.success) return { error: "Escribe un correo válido." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(datos.data);

  return { ok: "Si ese correo tiene una cuenta, te enviamos un enlace. Revisa tu bandeja." };
}
