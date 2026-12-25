import type { ReactNode } from "react";

// Marco de las pantallas de acceso: una sola columna, sobre el fondo de la marca.
export function TarjetaAcceso({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="font-titulos text-xl">Brasa</p>
        <h1 className="font-titulos text-3xl leading-tight">{titulo}</h1>
        {descripcion ? <p className="text-muted-foreground">{descripcion}</p> : null}
      </header>
      {children}
    </main>
  );
}
