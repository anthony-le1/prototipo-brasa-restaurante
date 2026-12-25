import type { Metadata } from "next";
import { NOMBRE_ROL } from "@/lib/auth/roles";
import { requerirPerfil } from "@/lib/auth/sesion";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { AccionesUsuario } from "./acciones-usuario";
import { FormularioInvitar } from "./formulario-invitar";

export const metadata: Metadata = { title: "Usuarios · Brasa" };

export default async function PaginaUsuarios() {
  const { perfil: yo } = await requerirPerfil(["gerencia"]);

  // RLS: la gerencia ve solo los perfiles de su negocio
  const supabase = await createClient();
  const { data: perfiles } = await supabase
    .from("perfiles")
    .select("id, nombre, rol, activo")
    .order("nombre");

  // El correo y si ya aceptó la invitación viven en Auth. Los identificadores salen de la consulta
  // anterior (ya filtrada por negocio), así que no se puede preguntar por cuentas de otro negocio.
  const admin = crearClienteAdmin();
  const cuentas = new Map(
    await Promise.all(
      (perfiles ?? []).map(async (p) => {
        const { data } = await admin.auth.admin.getUserById(p.id);
        return [p.id, data.user] as const;
      }),
    ),
  );

  return (
    <main className="flex max-w-4xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-titulos text-4xl leading-tight">Usuarios</h1>
        <p className="text-muted-foreground">
          Cada persona entra con su propio usuario. Al salir alguien del equipo, desactívalo ese
          día.
        </p>
      </header>

      <section aria-labelledby="titulo-equipo" className="flex flex-col gap-3">
        <h2
          id="titulo-equipo"
          className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
        >
          Equipo
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="text-[0.625rem] uppercase tracking-[0.16em] text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="py-3 pr-4 font-normal">
                  Persona
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Estado
                </th>
                <th scope="col" className="py-3 font-normal">
                  Rol
                </th>
              </tr>
            </thead>
            <tbody>
              {(perfiles ?? []).map((p) => {
                const cuenta = cuentas.get(p.id);
                const pendiente = !!cuenta && !cuenta.email_confirmed_at;
                const esYo = p.id === yo.id;
                return (
                  <tr key={p.id} className="border-b border-border align-top">
                    <td className="py-3 pr-4">
                      {p.nombre}
                      <span className="block text-sm text-muted-foreground">{cuenta?.email}</span>
                    </td>
                    <td className="py-3 pr-4">
                      {!p.activo
                        ? "○ Desactivado"
                        : pendiente
                          ? "◐ Invitación pendiente"
                          : "● Activo"}
                    </td>
                    <td className="py-3">
                      {esYo ? (
                        `${NOMBRE_ROL[p.rol as keyof typeof NOMBRE_ROL]} (tú)`
                      ) : (
                        <AccionesUsuario
                          perfilId={p.id}
                          nombre={p.nombre}
                          rol={p.rol as keyof typeof NOMBRE_ROL}
                          activo={p.activo}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="titulo-invitar" className="flex flex-col gap-4">
        <h2
          id="titulo-invitar"
          className="text-xs uppercase tracking-[0.16em] text-muted-foreground"
        >
          Invitar a una persona
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Recibirá un correo para crear su contraseña. Gerencia debe activar los dos pasos al
          entrar.
        </p>
        <FormularioInvitar />
      </section>
    </main>
  );
}
