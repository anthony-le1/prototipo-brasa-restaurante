"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { EstadoForm } from "@/lib/auth/estado";

const esquema = z.object({
  token_hash: z
    .string()
    .min(10)
    .max(200)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["invite", "recovery"]),
});

// Se usa el enlace con un clic y no al abrir la página: los antivirus y las vistas previas de
// correo abren los enlaces y, si se consumieran ahí, la persona llegaría con el enlace ya usado.
export async function confirmarEnlace(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const datos = esquema.safeParse({
    token_hash: formData.get("token_hash"),
    type: formData.get("type"),
  });
  if (!datos.success) return { error: "El enlace no es válido. Pide uno nuevo." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: datos.data.token_hash,
    type: datos.data.type,
  });
  if (error) return { error: "El enlace venció o ya se usó. Pide uno nuevo." };

  redirect("/panel/nueva-contrasena");
}
