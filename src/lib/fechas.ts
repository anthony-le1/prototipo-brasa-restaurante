export const ZONA_HORARIA = "America/Guayaquil";

// Hoy en la hora del restaurante, como AAAA-MM-DD
export function hoyLocal(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: ZONA_HORARIA });
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function esFecha(valor: unknown): valor is string {
  return (
    typeof valor === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
    !Number.isNaN(Date.parse(valor))
  );
}

export function formatoFechaHora(iso: string, zona: string = ZONA_HORARIA): string {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "full",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone: zona,
  }).format(new Date(iso));
}

export function formatoHora(iso: string, zona: string = ZONA_HORARIA): string {
  return new Intl.DateTimeFormat("es-EC", {
    timeStyle: "short",
    timeZone: zona,
    hour12: false,
  }).format(new Date(iso));
}

export function minutosDesde(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
}
