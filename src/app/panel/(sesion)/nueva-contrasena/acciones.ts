"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { EstadoForm } from "@/lib/auth/estado";
import { contrasenaNueva, primerError } from "@/lib/auth/validaciones";

const esquema = z
  .object({ contrasena: contrasenaNueva, confirmacion: z.string() })
  .refine((d) => d.contrasena === d.confirmacion, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmacion"],
  });

export async function definirContrasena(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const datos = esquema.safeParse({
    contrasena: formData.get("contrasena"),
    confirmacion: formData.get("confirmacion"),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: datos.data.contrasena });

  if (error) {
    // Con dos pasos activados, Auth exige el segundo paso antes de cambiar la contraseña
    if (error.code === "insufficient_aal") redirect("/panel/dos-pasos?siguiente=nueva-contrasena");
    if (error.code === "same_password")
      return { error: "Elige una contraseña distinta a la anterior." };
    if (error.code === "weak_password") return { error: "La contraseña es demasiado débil." };
    return {
      error: "No pudimos cambiar la contraseña. Pide un enlace nuevo e inténtalo otra vez.",
    };
  }

  // Cualquier otra sesión abierta con la contraseña anterior se cierra
  await supabase.auth.signOut({ scope: "others" });
  redirect("/panel");
}
