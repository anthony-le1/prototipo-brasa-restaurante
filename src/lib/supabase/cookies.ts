// La sesión no se puede leer desde JavaScript del navegador.
// Todo el acceso a Supabase con sesión ocurre en el servidor (igual que GymOS).
export const opcionesCookieSesion = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
