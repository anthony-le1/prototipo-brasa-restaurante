"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { normalizarCelular, primerError } from "@/lib/auth/validaciones";
import { esFecha } from "@/lib/fechas";
import { VERSION_POLITICA } from "@/lib/privacidad";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { NEGOCIO_SLUG } from "@/lib/supabase/publico";

const esquema = z.object({
  fecha: z.string().refine(esFecha, "La fecha no es válida."),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Elige una hora."),
  personas: z.coerce.number().int().min(1).max(30),
  nombre: z.string().trim().min(1, "Escribe tu nombre.").max(120, "El nombre es muy largo."),
  // Se aceptan espacios, guiones y el + inicial; la base recibe solo números
  celular: z
    .string()
    .transform(normalizarCelular)
    .pipe(
      z
        .string()
        .regex(
          /^[0-9]{9,15}$/,
          "Escribe un celular válido, con código de país si es de otro país.",
        ),
    ),
  nota: z.string().trim().max(200, "La nota es muy larga.").optional(),
  acepto: z.literal("on", { error: "Debes aceptar el aviso de privacidad para reservar." }),
});

// El límite por persona usa un código irreversible de la IP, no la IP misma
async function claveLimite(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return createHash("sha256")
    .update(`${ip}|${process.env.SUPABASE_SERVICE_ROLE_KEY}`)
    .digest("hex")
    .slice(0, 32);
}

export async function reservarMesa(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  // Campo trampa: una persona no lo ve ni lo llena; un robot sí
  if (formData.get("sitio_web")) redirect("/");

  const datos = esquema.safeParse({
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    personas: formData.get("personas"),
    nombre: formData.get("nombre"),
    celular: formData.get("celular") ?? "",
    nota: formData.get("nota") ?? undefined,
    acepto: formData.get("acepto") ?? undefined,
  });
  const conservar = {
    hora: String(formData.get("hora") ?? ""),
    nombre: String(formData.get("nombre") ?? ""),
    celular: String(formData.get("celular") ?? ""),
    nota: String(formData.get("nota") ?? ""),
  };
  if (!datos.success) return { error: primerError(datos.error), valores: conservar };

  // El negocio lo pone el servidor; el navegador no lo envía
  const { data: token, error } = await crearClienteAdmin().rpc("reservar_mesa_web", {
    p_slug: NEGOCIO_SLUG,
    p_fecha: datos.data.fecha,
    p_hora: datos.data.hora,
    p_personas: datos.data.personas,
    p_nombre: datos.data.nombre,
    p_celular: datos.data.celular,
    p_nota: datos.data.nota ?? "",
    p_version_politica: VERSION_POLITICA,
    p_clave_limite: await claveLimite(),
  });

  if (error || !token) {
    switch (error?.code) {
      case "54000":
        return {
          error:
            "Hiciste muchas solicitudes seguidas. Inténtalo más tarde o escríbenos por WhatsApp.",
        };
      case "P0002":
        return { error: "Ya no hay mesa en ese horario. Elige otra hora." };
      case "22023":
        return { error: "Ese horario ya no está disponible. Elige otra hora." };
      default:
        return { error: "No pudimos registrar la reserva. Inténtalo otra vez." };
    }
  }

  redirect(`/reserva/${token}`);
}
