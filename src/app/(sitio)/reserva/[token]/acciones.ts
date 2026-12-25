"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoForm } from "@/lib/auth/estado";
import { crearClienteAdmin } from "@/lib/supabase/admin";

export async function cancelarReserva(
  _previo: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const token = z.uuid().safeParse(formData.get("token"));
  if (!token.success) return { error: "El enlace no es válido." };

  const { data, error } = await crearClienteAdmin().rpc("cancelar_reserva_web", {
    p_token: token.data,
  });
  if (error || !data)
    return { error: "No se pudo cancelar. Quizá ya pasó la hora o ya estaba cancelada." };

  revalidatePath(`/reserva/${token.data}`);
  return { ok: "Tu reserva quedó cancelada y la mesa se liberó." };
}
