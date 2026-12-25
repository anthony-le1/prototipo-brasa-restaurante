const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDEN = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza el lunes

type Tramo = { dia_semana: number; abre: string; cierra: string };

const hora = (t: string) => t.slice(0, 5);

// Una fila por día, en orden de lunes a domingo; el día sin tramos figura como cerrado.
export function resumirHorario(tramos: Tramo[]) {
  return ORDEN.map((d) => {
    const delDia = tramos.filter((t) => t.dia_semana === d);
    return {
      dia: DIAS[d],
      texto: delDia.length
        ? delDia.map((t) => `${hora(t.abre)} a ${hora(t.cierra)}`).join(" · ")
        : "Cerrado",
    };
  });
}
