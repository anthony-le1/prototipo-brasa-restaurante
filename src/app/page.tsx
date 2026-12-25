// Portada provisional de S0. El sitio real se construye en S2 a partir de docs/prototipo/.
export default function Inicio() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm uppercase tracking-[0.16em] text-muted-foreground">
        Brasa · en construcción
      </p>
      <h1 className="font-titulos text-5xl leading-tight">{"La mesa está lista."}</h1>
      <p className="max-w-prose text-lg text-muted-foreground">
        {
          "Sistema web para restaurantes: sitio público con carta y reservas, panel del servicio (salón, comandas, carta e insumos) y agente de WhatsApp."
        }
      </p>
    </main>
  );
}
