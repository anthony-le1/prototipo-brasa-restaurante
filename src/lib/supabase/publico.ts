import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Cliente del sitio público: usa la clave anónima y no tiene sesión.
// Solo puede leer las vistas web_* (ver supabase/migrations/20261224020000_s2_carta.sql).
export function crearClientePublico() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

// El negocio sale del servidor, nunca de la URL ni de un formulario.
export const NEGOCIO_SLUG = process.env.NEGOCIO_SLUG ?? "brasa-demo";
