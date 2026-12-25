import type { Metadata } from "next";
import { requerirPerfil } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Servicio de hoy · Brasa" };

export default async function InicioPanel() {
  const { perfil } = await requerirPerfil();

  // RLS: solo devuelve los módulos del negocio de la sesión
  const supabase = await createClient();
  const { data: modulos } = await supabase
    .from("negocio_modulos")
    .select("modulo_codigo, modulos(nombre, fase)")
    .eq("activo", true)
    .order("modulo_codigo");

  return (
    <main className="flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Hola, {perfil.nombre}.</h1>
        <p className="text-muted-foreground">
          El panel se construye por fases. Hoy están listos el acceso, la carta, las reservas, el
          plano, las comandas y la cocina.
        </p>
      </header>

      <section aria-labelledby="titulo-modulos" className="flex flex-col gap-3">
        <h2
          id="titulo-modulos"
          className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
        >
          Módulos contratados
        </h2>
        <ul className="divide-y divide-border border-y border-border">
          {(modulos ?? []).map((m) => (
            <li key={m.modulo_codigo} className="flex justify-between py-3 text-sm">
              <span>{m.modulos?.nombre}</span>
              <span className="text-muted-foreground">{m.modulos?.fase}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
