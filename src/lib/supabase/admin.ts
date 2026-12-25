import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// La clave de servicio se salta RLS: solo se usa para enviar invitaciones (auth.admin),
// y siempre después de que una función SQL con la sesión de la gerencia lo autorizó.
// Nunca llega al navegador (sin prefijo NEXT_PUBLIC) y nunca se usa para leer o escribir tablas.
export function crearClienteAdmin() {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor");

  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, clave, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
