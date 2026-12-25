"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requerirPerfil } from "@/lib/auth/sesion";
import type { EstadoForm } from "@/lib/auth/estado";
import { primerError } from "@/lib/auth/validaciones";
import { CODIGOS_ALERGENOS } from "@/lib/alergenos";

// Los permisos y las reglas los decide la base; aquí solo se traducen sus errores.
function mensajeDe(error: { code?: string }): string {
  switch (error.code) {
    case "42501":
      return "No tienes permiso para hacer esto.";
    case "P0002":
      return "No encontramos ese plato o esa categoría.";
    case "22023":
    case "23514":
      return "Revisa los datos del plato.";
    default:
      return "No pudimos completar la acción. Inténtalo otra vez.";
  }
}

// Cambia los cachés de la carta del panel y del sitio público
function refrescar() {
  revalidatePath("/panel/carta");
  revalidatePath("/");
}

const disponibilidad = z.object({ plato: z.uuid(), disponible: z.enum(["si", "no"]) });

export async function cambiarDisponibilidad(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);
  const datos = disponibilidad.safeParse({
    plato: formData.get("plato"),
    disponible: formData.get("disponible"),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_disponibilidad_plato", {
    p_plato: datos.data.plato,
    p_disponible: datos.data.disponible === "si",
  });
  if (error) return { error: mensajeDe(error) };

  refrescar();
  return {
    ok: datos.data.disponible === "si" ? "Disponible en la web." : "Agotado: ya no sale en la web.",
  };
}

const plato = z.object({
  id: z.uuid().optional(),
  categoria: z.uuid("Elige una categoría."),
  partida: z.uuid().optional(),
  nombre: z.string().trim().min(1, "Escribe el nombre.").max(120, "El nombre es muy largo."),
  descripcion: z.string().trim().max(300, "La descripción es muy larga."),
  // Se acepta "24", "24.5" o "24,50"
  precio: z
    .string()
    .trim()
    .transform((v) => Number(v.replace(",", ".")))
    .pipe(
      z
        .number("Escribe el precio.")
        .min(0, "El precio no puede ser negativo.")
        .lt(10000, "Precio demasiado alto."),
    ),
  alergenos: z.array(z.enum(CODIGOS_ALERGENOS as [string, ...string[]])),
  activo: z.boolean(),
});

export async function guardarPlato(_previo: EstadoForm, formData: FormData): Promise<EstadoForm> {
  await requerirPerfil(["gerencia"]);

  const vacioANada = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : v);
  const datos = plato.safeParse({
    id: vacioANada(formData.get("id")),
    categoria: formData.get("categoria"),
    partida: vacioANada(formData.get("partida")),
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "",
    precio: formData.get("precio"),
    alergenos: formData.getAll("alergenos"),
    // Al crear no hay campo (queda activo). Al editar llegan "no" (oculto) y, si está marcado, "si".
    activo: (() => {
      const valores = formData.getAll("activo");
      return valores.length === 0 || valores.includes("si");
    })(),
  });
  if (!datos.success) return { error: primerError(datos.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_plato", {
    // La función acepta null (crear / sin partida); el generador de tipos no lo refleja
    p_id: (datos.data.id ?? null) as string,
    p_categoria_id: datos.data.categoria,
    p_partida_id: (datos.data.partida ?? null) as string,
    p_nombre: datos.data.nombre,
    p_descripcion: datos.data.descripcion,
    p_precio: datos.data.precio,
    p_alergenos: datos.data.alergenos,
    p_activo: datos.data.activo,
  });
  if (error) return { error: mensajeDe(error) };

  refrescar();
  return { ok: datos.data.id ? "Plato guardado." : "Plato creado." };
}
