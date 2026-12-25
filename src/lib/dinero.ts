// Formato del prototipo: $24,00 (coma decimal).
export function formatoDinero(valor: number | string): string {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(
    Number(valor),
  );
}
