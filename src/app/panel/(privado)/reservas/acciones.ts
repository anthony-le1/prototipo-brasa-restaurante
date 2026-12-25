"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requerirPerfil } from "@/lib/auth/sesion";
import type { EstadoForm } from "@/lib/auth/estado";
import { nombrePersona, normalizarCelular, primerError } from "@/lib/auth/validaciones";
import { esFecha } from "@/lib/fechas";
import { DESPLAZAMIENTO_HORARIO } from "@/lib/reservas";

const ROLES = ["anfitrion", "gerencia"] as const;

function mensajeDe(error: { code?: string }): string {
  switch (error.code) {
    case "42501":
      return "No tienes permiso para hacer esto.";
    case "23505":
      return "Esa mesa ya está abierta con otro grupo.";
    case "23P01":
      return "Esa mesa ya está reservada en ese horario.";
    case "P0002":
      return "No hay una mesa libre que sirva para eso, o ya no existe.";
    case "22023":
      return "Revisa los datos o ese cambio no está permitido.";
    default:
      return "No pudimos completar la acción. Inténtalo otra vez.";
  }
}

const cambio = z.object({
  reserva: z.uuid(),
  estado: z.enum(["confirmada", "sentada", "cerrada", "no_asistio", "cancelada"]),
});

export async function cambiarEstado(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(ROLES);
  const datos = cambio.safeParse({
    reserva: formData.get("reserva"),
    estado: formData.get("estado"),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  // Sentar a quien reservó abre el servicio de la mesa (y deja la reserva sentada)
  const { error } =
    datos.data.estado === "sentada"
      ? await supabase.rpc("abrir_mesa", {
          p_mesa: z.uuid().parse(formData.get("mesa")),
          p_reserva: datos.data.reserva,
        })
      : await supabase.rpc("cambiar_estado_reserva", {
          p_reserva: datos.data.reserva,
          p_estado: datos.data.estado,
        });
  if (error) return { error: mensajeDe(error) };

  revalidatePath("/panel/reservas");
  revalidatePath("/panel/plano");
  return { ok: "Listo." };
}

const mover = z.object({ reserva: z.uuid(), mesa: z.uuid() });

export async function moverReserva(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(ROLES);
  const datos = mover.safeParse({ reserva: formData.get("reserva"), mesa: formData.get("mesa") });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("mover_reserva", {
    p_reserva: datos.data.reserva,
    p_mesa: datos.data.mesa,
  });
  if (error) return { error: mensajeDe(error) };

  revalidatePath("/panel/reservas");
  revalidatePath("/panel/plano");
  return { ok: "Reserva movida." };
}

const nueva = z.object({
  fecha: z.string().refine(esFecha, "La fecha no es válida."),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Escribe la hora."),
  personas: z.coerce.number("Escribe las personas.").int().min(1, "Mínimo 1 persona.").max(30),
  nombre: nombrePersona,
  celular: z
    .string()
    .transform(normalizarCelular)
    .pipe(z.union([z.literal(""), z.string().regex(/^[0-9]{9,15}$/, "El celular no es válido.")])),
  nota: z.string().trim().max(200, "La nota es muy larga."),
  mesa: z.union([z.literal(""), z.uuid()]),
  informo: z.literal("on", { error: "Confirma que informaste el aviso de privacidad." }),
});

export async function crearReserva(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(ROLES);
  const datos = nueva.safeParse({
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    personas: formData.get("personas"),
    nombre: formData.get("nombre"),
    celular: formData.get("celular") ?? "",
    nota: formData.get("nota") ?? "",
    mesa: formData.get("mesa") ?? "",
    informo: formData.get("informo") ?? undefined,
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("crear_reserva", {
    // La función acepta null (mesa automática, sin celular); el generador de tipos no lo refleja
    p_mesa: (datos.data.mesa || null) as string,
    p_inicio: `${datos.data.fecha}T${datos.data.hora}:00${DESPLAZAMIENTO_HORARIO}`,
    p_personas: datos.data.personas,
    p_nombre: datos.data.nombre,
    p_celular: (datos.data.celular || null) as string,
    p_nota: datos.data.nota,
    p_informo_privacidad: true,
  });
  if (error) return { error: mensajeDe(error) };

  revalidatePath("/panel/reservas");
  revalidatePath("/panel/plano");
  return { ok: "Reserva creada y confirmada." };
}
