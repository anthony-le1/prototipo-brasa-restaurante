export const ALERGENOS = {
  gluten: "Gluten",
  crustaceos: "Crustáceos",
  huevo: "Huevo",
  pescado: "Pescado",
  cacahuate: "Cacahuate",
  soja: "Soja",
  lacteos: "Lácteos",
  frutos_secos: "Frutos secos",
  apio: "Apio",
  mostaza: "Mostaza",
  sesamo: "Sésamo",
  sulfitos: "Sulfitos",
  altramuces: "Altramuces",
  moluscos: "Moluscos",
} as const;
export type CodigoAlergeno = keyof typeof ALERGENOS;

export const CODIGOS_ALERGENOS = Object.keys(ALERGENOS) as CodigoAlergeno[];

export function nombresAlergenos(codigos: string[]): string {
  return codigos.map((c) => ALERGENOS[c as CodigoAlergeno] ?? c).join(", ");
}
