"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requerirPerfil } from "@/lib/auth/sesion";
import type { EstadoForm } from "@/lib/auth/estado";
import { correo, nombrePersona, primerError, rol } from "@/lib/auth/validaciones";

// Los permisos los decide la base (invitar_usuario, cambiar_rol, cambiar_estado_perfil);
// aquí solo se traducen sus errores a un texto para la persona.
function mensajeDe(error: { code?: string }): string {
  switch (error.code) {
    case "42501":
      return "No tienes permiso para hacer esto.";
    case "23505":
      return "No se pudo invitar a ese correo.";
    case "54000":
      return "Hiciste demasiadas invitaciones seguidas. Inténtalo más tarde.";
    case "P0002":
      return "No encontramos a esa persona.";
    default:
      return "No pudimos completar la acción. Inténtalo otra vez.";
  }
}

const invitacion = z.object({ correo, nombre: nombrePersona, rol });

export async function invitarUsuario(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);

  const datos = invitacion.safeParse({
    correo: formData.get("correo"),
    nombre: formData.get("nombre"),
    rol: formData.get("rol"),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  // 1) La base comprueba que quien invita es gerencia con dos pasos y registra la invitación
  const supabase = await createClient();
  const { error } = await supabase.rpc("invitar_usuario", {
    p_correo: datos.data.correo,
    p_nombre: datos.data.nombre,
    p_rol: datos.data.rol,
  });
  if (error) return { error: mensajeDe(error) };

  // 2) Solo entonces se envía el correo; al crearse la cuenta, un disparador crea el perfil
  const { error: errorCorreo } = await crearClienteAdmin().auth.admin.inviteUserByEmail(
    datos.data.correo,
  );
  if (errorCorreo) return { error: "No pudimos enviar el correo. Inténtalo otra vez." };

  revalidatePath("/panel/usuarios");
  return { ok: "Invitación enviada. El enlace sirve 7 días." };
}

const cambioRol = z.object({ perfil: z.uuid(), rol });

export async function cambiarRolUsuario(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);

  const datos = cambioRol.safeParse({ perfil: formData.get("perfil"), rol: formData.get("rol") });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_rol", {
    p_perfil: datos.data.perfil,
    p_rol: datos.data.rol,
  });
  if (error) return { error: mensajeDe(error) };

  revalidatePath("/panel/usuarios");
  return { ok: "Rol cambiado." };
}

const cambioEstado = z.object({ perfil: z.uuid(), activo: z.enum(["si", "no"]) });

export async function cambiarEstadoUsuario(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);

  const datos = cambioEstado.safeParse({
    perfil: formData.get("perfil"),
    activo: formData.get("activo"),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_estado_perfil", {
    p_perfil: datos.data.perfil,
    p_activo: datos.data.activo === "si",
  });
  if (error) return { error: mensajeDe(error) };

  revalidatePath("/panel/usuarios");
  return { ok: datos.data.activo === "si" ? "Usuario activado." : "Usuario desactivado." };
}
