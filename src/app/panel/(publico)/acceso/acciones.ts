"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { EstadoForm } from "@/lib/auth/estado";
import { correo } from "@/lib/auth/validaciones";

// Un solo mensaje para todo fallo: no revela si el correo existe ni si la cuenta está bloqueada.
const MENSAJE_ACCESO =
  "Correo o contraseña incorrectos, o acceso bloqueado por 15 minutos tras 3 intentos fallidos.";

const esquema = z.object({ correo, contrasena: z.string().min(1).max(200) });

export async function iniciarSesion(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const datos = esquema.safeParse({
    correo: formData.get("correo"),
    contrasena: formData.get("contrasena"),
  });
  if (!datos.success) return { error: MENSAJE_ACCESO };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: datos.data.correo,
    password: datos.data.contrasena,
  });
  if (error) return { error: MENSAJE_ACCESO };

  // El layout del panel decide si falta el segundo paso
  redirect("/panel");
}
