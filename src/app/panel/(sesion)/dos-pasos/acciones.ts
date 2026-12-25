"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { EstadoForm } from "@/lib/auth/estado";
import { codigoDosPasos, destinoSeguro } from "@/lib/auth/validaciones";

export async function verificarDosPasos(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const codigo = codigoDosPasos.safeParse(formData.get("codigo"));
  if (!codigo.success) return { error: codigo.error.issues[0].message };

  const supabase = await createClient();
  // El factor se busca en el servidor: no se acepta uno enviado por el formulario
  const { data: factores } = await supabase.auth.mfa.listFactors();
  const factor = factores?.totp[0];
  if (!factor) redirect("/panel/dos-pasos/activar");

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: codigo.data,
  });
  if (error)
    return {
      error: "El código es incorrecto o venció. Escribe el que muestra tu aplicación ahora.",
    };

  redirect(destinoSeguro(formData.get("siguiente")));
}
