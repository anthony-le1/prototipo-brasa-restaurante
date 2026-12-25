"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { codigoDosPasos } from "@/lib/auth/validaciones";

export type EstadoActivacion = {
  error?: string;
  factorId?: string;
  qr?: string;
  secreto?: string;
};

// Paso 1: crea el factor y devuelve el QR. Los factores a medias de intentos anteriores se quitan.
export async function iniciarActivacion(): Promise<EstadoActivacion> {
  const supabase = await createClient();

  const { data: factores } = await supabase.auth.mfa.listFactors();
  if (factores?.totp.length) redirect("/panel/dos-pasos");

  const pendientes = factores?.all.filter((f) => f.status === "unverified") ?? [];
  for (const f of pendientes) await supabase.auth.mfa.unenroll({ factorId: f.id });

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "Brasa",
    friendlyName: "Aplicación de autenticación",
  });
  if (error || !data) return { error: "No pudimos preparar los dos pasos. Inténtalo otra vez." };

  return { factorId: data.id, qr: data.totp.qr_code, secreto: data.totp.secret };
}

// Paso 2: la persona escribe el primer código y el factor queda activo.
export async function confirmarActivacion(
  _previo: EstadoActivacion,
  formData: FormData,
): Promise<EstadoActivacion> {
  const codigo = codigoDosPasos.safeParse(formData.get("codigo"));
  if (!codigo.success) return { error: codigo.error.issues[0].message };

  const supabase = await createClient();
  // Se confirma el factor que este usuario dejó a medias, no el que mande el formulario
  const { data: factores } = await supabase.auth.mfa.listFactors();
  const factor = factores?.all.find((f) => f.status === "unverified" && f.factor_type === "totp");
  if (!factor) return { error: "Empieza de nuevo la activación." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: codigo.data,
  });
  if (error)
    return {
      error: "El código es incorrecto o venció. Escribe el que muestra tu aplicación ahora.",
    };

  redirect("/panel");
}
