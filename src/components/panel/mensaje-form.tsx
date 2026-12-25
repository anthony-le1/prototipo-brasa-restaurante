import type { EstadoForm } from "@/lib/auth/estado";

// Un error se anuncia de inmediato; una confirmación, sin interrumpir. Llevan texto, no solo color.
export function MensajeForm({ estado }: { estado: EstadoForm }) {
  if (estado.error) {
    return (
      <p role="alert" className="border border-marca-acento-2 px-3 py-2 text-sm">
        <span className="font-medium text-marca-acento-2">Error: </span>
        {estado.error}
      </p>
    );
  }
  if (estado.ok) {
    return (
      <p role="status" className="border border-border px-3 py-2 text-sm">
        <span className="font-medium">Listo: </span>
        {estado.ok}
      </p>
    );
  }
  return null;
}
