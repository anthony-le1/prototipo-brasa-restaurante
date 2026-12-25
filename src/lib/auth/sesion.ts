import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLES_CON_DOS_PASOS, esRol, type Rol } from "./roles";

export type PerfilSesion = {
  id: string;
  negocio_id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
};

// Segunda capa de sesión (la primera es src/proxy.ts y la tercera, RLS).
// El perfil propio se lee aunque la sesión aún no tenga dos pasos: la política de perfiles lo permite
// para saber a qué pantalla enviar; el resto de los datos exige mi_negocio().
export const obtenerSesion = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: fila } = await supabase
    .from("perfiles")
    .select("id, negocio_id, nombre, rol, activo")
    .eq("id", claims.sub)
    .maybeSingle();

  const perfil: PerfilSesion | null = fila && esRol(fila.rol) ? { ...fila, rol: fila.rol } : null;
  return { usuarioId: claims.sub, aal: claims.aal ?? "aal1", perfil };
});

// Para pantallas de la persona con sesión, antes de que complete los dos pasos.
export async function requerirSesion() {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/panel/acceso");
  return sesion;
}

// Para el panel: sesión, perfil activo y, si el rol lo exige, dos pasos completos.
export async function requerirPerfil(rolesPermitidos?: readonly Rol[]) {
  const sesion = await requerirSesion();
  const { perfil } = sesion;

  if (!perfil || !perfil.activo) redirect("/panel/sin-acceso");

  if (ROLES_CON_DOS_PASOS.includes(perfil.rol) && sesion.aal !== "aal2") {
    const supabase = await createClient();
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    redirect(data?.nextLevel === "aal2" ? "/panel/dos-pasos" : "/panel/dos-pasos/activar");
  }

  if (rolesPermitidos && !rolesPermitidos.includes(perfil.rol)) redirect("/panel");

  return { ...sesion, perfil };
}
