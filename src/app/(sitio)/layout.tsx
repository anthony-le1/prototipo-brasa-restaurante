import Link from "next/link";
import type { ReactNode } from "react";
import { crearClientePublico, NEGOCIO_SLUG } from "@/lib/supabase/publico";

export default async function LayoutSitio({ children }: { children: ReactNode }) {
  const { data: negocio } = await crearClientePublico()
    .from("web_negocio")
    .select("nombre, direccion, correo")
    .eq("slug", NEGOCIO_SLUG)
    .maybeSingle();

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between px-6">
          <Link href="/" className="font-titulos text-2xl">
            {negocio?.nombre ?? "Brasa"}
          </Link>
          <nav aria-label="Secciones" className="hidden gap-8 text-sm sm:flex">
            <a href="#carta">La carta</a>
            <a href="#horario">Horario</a>
            <a href="#reservar">Reservar</a>
          </nav>
          <Link
            href="/panel"
            className="border border-input px-4 py-2 text-xs uppercase tracking-[0.12em] hover:bg-muted"
          >
            Panel
          </Link>
        </div>
      </header>

      {children}

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-12 text-sm text-muted-foreground">
          <p className="font-titulos text-xl text-foreground">{negocio?.nombre ?? "Brasa"}</p>
          {negocio?.direccion ? <p>{negocio.direccion}</p> : null}
          {negocio?.correo ? <p>{negocio.correo}</p> : null}
          <p className="mt-4">
            Prototipo de demostración: marca, carta y datos ficticios. Las fotos no tienen la
            licencia confirmada.
          </p>
        </div>
      </footer>
    </>
  );
}
