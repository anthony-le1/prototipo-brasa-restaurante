// Debe coincidir con rol_exige_dos_pasos() en supabase/migrations/20261224010000_s1_acceso.sql.
// La base es la que manda: este valor solo decide a qué pantalla enviar a la persona.
export const ROLES = ["anfitrion", "mesero", "cocina", "gerencia"] as const;
export type Rol = (typeof ROLES)[number];

export const ROLES_CON_DOS_PASOS: readonly Rol[] = ["gerencia"];

export const NOMBRE_ROL: Record<Rol, string> = {
  anfitrion: "Anfitrión",
  mesero: "Mesero",
  cocina: "Cocina",
  gerencia: "Gerencia",
};

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === "string" && (ROLES as readonly string[]).includes(valor);
}
