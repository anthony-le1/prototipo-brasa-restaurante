// Formato del prototipo: $24,00 (coma decimal).
export function formatoDinero(valor: number | string): string {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(
    Number(valor),
  );
}

// Acepta "1,5" y "1.5"; devuelve NaN si no es un número.
export function numeroDeTexto(valor: unknown): number {
  const t = String(valor ?? "")
    .trim()
    .replace(",", ".");
  return t === "" ? Number.NaN : Number(t);
}
