// Utilidades de reservas para el panel.

// Postgres entrega el rango como ["2026-12-25 01:00:00+00","2026-12-25 02:45:00+00")
export function inicioDePeriodo(periodo: unknown): string {
  const m = String(periodo).match(/^[\[(]"?([^",]+)"?,/);
  return m ? new Date(m[1].replace(" ", "T").replace(/\+00$/, "Z")).toISOString() : "";
}

export const ESTADOS_RESERVA = {
  pendiente: "◐ Pendiente",
  confirmada: "● Confirmada",
  sentada: "● Sentada",
  cerrada: "○ Cerrada",
  no_asistio: "○ No asistió",
  cancelada: "○ Cancelada",
} as const;

// Qué cambios de estado ofrece el panel desde cada estado (la base los vuelve a validar)
export const SIGUIENTES: Record<string, { estado: string; texto: string }[]> = {
  pendiente: [
    { estado: "confirmada", texto: "Confirmar" },
    { estado: "cancelada", texto: "Cancelar" },
  ],
  confirmada: [
    { estado: "sentada", texto: "Sentar" },
    { estado: "no_asistio", texto: "No asistió" },
    { estado: "cancelada", texto: "Cancelar" },
  ],
  sentada: [{ estado: "cerrada", texto: "Cerrar" }],
};

// Quito y Guayaquil no cambian de hora durante el año. Si un cliente está en otra zona, esto se lee de negocios.zona_horaria.
export const DESPLAZAMIENTO_HORARIO = "-05:00";
