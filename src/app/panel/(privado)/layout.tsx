import Link from "next/link";
import { SalirDeSesion } from "@/components/panel/salir-de-sesion";
import { NOMBRE_ROL } from "@/lib/auth/roles";
import { requerirPerfil } from "@/lib/auth/sesion";

export default async function LayoutPanel({ children }: LayoutProps<"/panel">) {
  const { perfil } = await requerirPerfil();

  return (
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border bg-secondary p-6 md:w-64 md:border-r md:border-b-0">
        <p className="font-titulos text-xl">Brasa</p>
        <nav aria-label="Panel" className="flex flex-col gap-1 text-sm">
          <Link href="/panel" className="px-2 py-2 hover:bg-muted">
            Servicio de hoy
          </Link>
          {["anfitrion", "gerencia"].includes(perfil.rol) ? (
            <Link href="/panel/reservas" className="px-2 py-2 hover:bg-muted">
              Reservas
            </Link>
          ) : null}
          {["anfitrion", "gerencia"].includes(perfil.rol) ? (
            <Link href="/panel/avisos" className="px-2 py-2 hover:bg-muted">
              Avisos
            </Link>
          ) : null}
          {["anfitrion", "mesero", "gerencia"].includes(perfil.rol) ? (
            <Link href="/panel/plano" className="px-2 py-2 hover:bg-muted">
              Plano del salón
            </Link>
          ) : null}
          {["cocina", "gerencia"].includes(perfil.rol) ? (
            <Link href="/panel/cocina" className="px-2 py-2 hover:bg-muted">
              Cocina
            </Link>
          ) : null}
          {perfil.rol === "gerencia" ? (
            <Link href="/panel/carta" className="px-2 py-2 hover:bg-muted">
              Carta
            </Link>
          ) : null}
          {perfil.rol === "gerencia" ? (
            <Link href="/panel/recetas" className="px-2 py-2 hover:bg-muted">
              Recetas y costos
            </Link>
          ) : null}
          {perfil.rol === "gerencia" ? (
            <Link href="/panel/insumos" className="px-2 py-2 hover:bg-muted">
              Insumos
            </Link>
          ) : null}
          {perfil.rol === "gerencia" ? (
            <Link href="/panel/usuarios" className="px-2 py-2 hover:bg-muted">
              Usuarios
            </Link>
          ) : null}
        </nav>
        <div className="mt-auto flex flex-col gap-2 text-sm">
          <p>
            {perfil.nombre}
            <span className="block text-muted-foreground">{NOMBRE_ROL[perfil.rol]}</span>
          </p>
          <SalirDeSesion variante="outline" />
        </div>
      </aside>
      <div className="flex-1 p-6 md:p-10">{children}</div>
    </div>
  );
}
