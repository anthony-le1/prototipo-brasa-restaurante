import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Una cuenta sin perfil activo no tiene nada que hacer en el panel: se cierra su sesión.
export async function GET(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/panel/acceso?motivo=sin-acceso", request.url));
}
