// Reservas en memoria: suficientes para probar. Se borran al reiniciar.
// Con un cliente real, esto pasa a la función reservar de PostgreSQL (docs/BASE-DE-DATOS.md).
export function crearReservas(neg, ahora = () => new Date()) {
  const r = neg.reservas;
  const lista = [];

  const partes = (fecha) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: neg.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(fecha).map((x) => [x.type, x.value]));
    return { iso: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
  };

  function dias() {
    const hoy = partes(ahora());
    const base = new Date(`${hoy.iso}T12:00:00Z`);
    const salida = [];
    for (let i = 0; salida.length < r.diasVisibles && i < 30; i++) {
      const f = new Date(base.getTime() + i * 864e5);
      if (r.diasCerrados.includes(f.getUTCDay())) continue;
      if (i === 0 && !r.horas.some((h) => h > hoy.hora)) continue;
      const nombre = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short' }).format(f).replace(/[.,]/g, '');
      const titulo = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : nombre[0].toUpperCase() + nombre.slice(1);
      salida.push({ iso: f.toISOString().slice(0, 10), titulo });
    }
    return salida;
  }

  const usadas = (dia, hora, zona) => lista.filter((x) => x.dia === dia && x.hora === hora && x.zona === zona).length;
  const abierta = (dia, hora) => { const h = partes(ahora()); return dia > h.iso || (dia === h.iso && hora > h.hora); };
  const zonas = (dia, hora) => Object.keys(r.cupos).filter((z) => usadas(dia, hora, z) < r.cupos[z]);
  const horas = (dia) => r.horas.filter((h) => abierta(dia, h) && zonas(dia, h).length);

  function reservar(quien, d) {
    // Se vuelve a revisar aquí: entre la pregunta y el «sí», otro pudo tomar la última mesa.
    if (!horas(d.diaIso).includes(d.hora) || !zonas(d.diaIso, d.hora).includes(d.zona)) return false;
    lista.push({ quien, dia: d.diaIso, hora: d.hora, zona: d.zona, personas: d.personas });
    return true;
  }
  function cancelar(quien) {
    const i = lista.findLastIndex((x) => x.quien === quien && abierta(x.dia, x.hora));
    return i >= 0 ? lista.splice(i, 1)[0] : null;
  }
  return { dias, horas, zonas, reservar, cancelar, total: () => lista.length };
}
