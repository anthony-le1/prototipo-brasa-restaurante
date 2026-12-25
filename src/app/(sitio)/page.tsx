import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { nombresAlergenos } from "@/lib/alergenos";
import { formatoDinero } from "@/lib/dinero";
import { resumirHorario } from "@/lib/horario";
import { crearClientePublico, NEGOCIO_SLUG } from "@/lib/supabase/publico";

export const metadata: Metadata = {
  title: "Brasa · La mesa está lista",
  description: "Cocina a la brasa en Quito. Mira la carta, el horario y reserva tu mesa.",
  openGraph: {
    title: "Brasa · La mesa está lista",
    description: "Cocina a la brasa en Quito. Mira la carta, el horario y reserva tu mesa.",
    images: ["/img/hero.webp"],
  },
};

export default async function Inicio() {
  const supabase = crearClientePublico();
  const [negocio, carta, horario] = await Promise.all([
    supabase.from("web_negocio").select("nombre, whatsapp").eq("slug", NEGOCIO_SLUG).maybeSingle(),
    supabase
      .from("web_carta")
      .select(
        "id, categoria, categoria_orden, nombre, descripcion, precio, alergenos, imagen, orden",
      )
      .eq("negocio", NEGOCIO_SLUG)
      .order("categoria_orden")
      .order("orden"),
    supabase.from("web_horario").select("dia_semana, abre, cierra").eq("negocio", NEGOCIO_SLUG),
  ]);

  // Agrupa por categoría conservando el orden de la consulta
  const categorias = new Map<string, NonNullable<typeof carta.data>>();
  for (const plato of carta.data ?? []) {
    categorias.set(plato.categoria, [...(categorias.get(plato.categoria) ?? []), plato]);
  }

  const whatsapp = negocio.data?.whatsapp;
  const enlaceReserva = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola, quisiera reservar una mesa.")}`
    : null;

  return (
    <main>
      {/* Portada */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden">
        <Image
          src="/img/hero.webp"
          alt="Chef emplatando con una cuchara"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(20,11,8,.78) 0%, rgba(20,11,8,.4) 40%, rgba(20,11,8,0) 62%), linear-gradient(0deg, rgba(21,16,15,1) 0%, rgba(20,11,8,0) 24%)",
          }}
        />
        <div className="relative mx-auto w-full max-w-6xl px-6 pt-20">
          <h1 className="text-[clamp(2.6rem,7.4vw,6.3rem)] leading-[1.02] font-light tracking-[-0.035em]">
            <span className="linea-portada" style={{ "--i": 0 } as React.CSSProperties}>
              La mesa
            </span>
            <span className="linea-portada" style={{ "--i": 1 } as React.CSSProperties}>
              está <b className="font-bold">lista.</b>
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Cocina a la brasa, producto de temporada y una carta corta.
          </p>
          <Link
            href="/reservar"
            className="mt-10 inline-block rounded-full bg-primary px-8 py-4 text-sm tracking-[0.08em] text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
          >
            Reservar mesa
          </Link>
        </div>
      </section>

      {/* Carta */}
      <section id="carta" className="mx-auto max-w-6xl px-6 py-[clamp(72px,10vw,180px)]">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">La carta</p>
        <h2 className="mt-5 max-w-2xl font-titulos text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.018em]">
          Fuego, producto y una lista corta
        </h2>

        {categorias.size === 0 ? (
          <p className="mt-12 text-muted-foreground">
            La carta se está actualizando. Vuelve en un momento.
          </p>
        ) : (
          <div className="mt-14 flex flex-col gap-16">
            {[...categorias.entries()].map(([categoria, platos]) => (
              <div key={categoria}>
                <h3 className="border-b border-border pb-4 font-titulos text-2xl">{categoria}</h3>
                <ul className="grid gap-x-12 gap-y-10 pt-8 md:grid-cols-2">
                  {platos.map((p) => (
                    <li key={p.id} className="flex gap-5">
                      {p.imagen ? (
                        <Image
                          src={p.imagen}
                          alt=""
                          width={112}
                          height={112}
                          className="size-28 shrink-0 object-cover"
                        />
                      ) : null}
                      <div className="flex-1">
                        <div className="flex items-baseline justify-between gap-4">
                          <h4 className="font-titulos text-xl leading-snug">{p.nombre}</h4>
                          <span className="text-primary">{formatoDinero(p.precio)}</span>
                        </div>
                        <p className="mt-2 text-muted-foreground">{p.descripcion}</p>
                        {p.alergenos.length > 0 ? (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Contiene: {nombresAlergenos(p.alergenos)}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <p className="mt-12 max-w-prose text-sm text-muted-foreground">
          ¿Tienes alguna alergia? Avísanos al reservar. Esta lista es informativa y no confirma que
          un plato sea seguro para ti: lo revisa nuestro equipo.
        </p>
      </section>

      {/* Horario y reserva */}
      <section
        id="horario"
        className="border-y border-border bg-secondary py-[clamp(72px,10vw,180px)]"
      >
        <div className="mx-auto grid max-w-6xl gap-16 px-6 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Horario</p>
            <h2 className="mt-5 font-titulos text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.018em]">
              Cuándo abrimos
            </h2>
            <dl className="mt-10 divide-y divide-border border-y border-border">
              {resumirHorario(horario.data ?? []).map((f) => (
                <div key={f.dia} className="flex justify-between py-3">
                  <dt>{f.dia}</dt>
                  <dd className="text-muted-foreground">{f.texto}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div id="reservar" className="flex flex-col justify-center gap-6">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Reservar</p>
            <h2 className="font-titulos text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.018em]">
              Tu mesa, sin esperas
            </h2>
            <p className="max-w-md text-muted-foreground">
              Elige el día, la hora y cuántas personas son. Te confirmamos en pocos minutos.
            </p>
            <Link
              href="/reservar"
              className="self-start rounded-full bg-primary px-8 py-4 text-sm tracking-[0.08em] text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
            >
              Elegir día y hora
            </Link>
            {enlaceReserva ? (
              <a
                href={enlaceReserva}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start text-sm underline"
              >
                Prefiero escribir por WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
