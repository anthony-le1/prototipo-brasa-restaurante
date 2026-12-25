import { z } from "zod";
import { ROLES } from "./roles";

export const correo = z.string().trim().toLowerCase().pipe(z.email().max(254));

// bcrypt solo lee los primeros 72 bytes; por eso el tope.
export const contrasenaNueva = z
  .string()
  .min(10, "Usa al menos 10 caracteres.")
  .max(72, "Usa como máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "Incluye al menos una letra.")
  .regex(/[0-9]/, "Incluye al menos un número.");

export const nombrePersona = z
  .string()
  .trim()
  .min(1, "Escribe el nombre.")
  .max(120, "El nombre es demasiado largo.");

export const rol = z.enum(ROLES);

export const codigoDosPasos = z
  .string()
  .trim()
  .regex(/^[0-9]{6}$/, "El código tiene 6 números.");

// Destinos permitidos después de los dos pasos. Una lista cerrada evita redirecciones abiertas.
export const DESTINOS_DOS_PASOS = {
  panel: "/panel",
  "nueva-contrasena": "/panel/nueva-contrasena",
} as const;
export type DestinoDosPasos = keyof typeof DESTINOS_DOS_PASOS;

export function destinoSeguro(valor: unknown): string {
  return typeof valor === "string" && valor in DESTINOS_DOS_PASOS
    ? DESTINOS_DOS_PASOS[valor as DestinoDosPasos]
    : "/panel";
}

export function primerError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa los datos.";
}

// Quita espacios y signos; un celular ecuatoriano escrito con 0 inicial (0991234567) pasa a 593991234567.
export function normalizarCelular(valor: string): string {
  const limpio = valor.replace(/[\s\-+()]/g, "");
  return /^0[0-9]{9}$/.test(limpio) ? `593${limpio.slice(1)}` : limpio;
}
