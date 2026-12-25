// Cerebro del agente: menú y palabras clave, sin IA.
// No sabe nada de Meta ni de internet: recibe un mensaje y devuelve respuestas. Por eso se prueba en la consola.
import { crearReservas } from './reservas.js';

const VENCE = 30 * 60_000; // una conversación sin terminar se olvida a los 30 minutos
const limpia = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export function crearAgente(neg, { ahora = () => new Date(), reservas = crearReservas(neg, ahora) } = {}) {
  const chats = new Map(); // quien -> { paso, datos, opciones, visto, modo }

  const menu = (c, texto = neg.saludo) => {
    c.paso = null; c.datos = {};
    return di(c, texto, neg.menu.map(([destino, titulo]) => ({ destino, titulo })));
  };
  // Guarda las opciones mostradas: así también vale responder con el número o el texto.
  function di(c, texto, opciones = []) {
    c.opciones = opciones.map((o, i) => ({ ...o, id: `${o.destino}:${i}` }));
    return { texto, opciones: c.opciones.map(({ id, titulo }) => ({ id, titulo })) };
  }

  function lista(c, paso) {
    const p = neg.pasos[paso];
    const arma = (xs) => xs.map((titulo) => ({ destino: p.sigue, titulo }));
    if (p.opciones === 'dias') return reservas.dias().map((d) => ({ destino: p.sigue, titulo: d.titulo, iso: d.iso }));
    if (p.opciones === 'horas') return arma(reservas.horas(c.datos.diaIso));
    if (p.opciones === 'zonas') return arma(reservas.zonas(c.datos.diaIso, c.datos.hora));
    return (p.opciones ?? []).map(([destino, titulo]) => ({ destino, titulo }));
  }

  function ir(c, paso) {
    if (paso === 'confirmar') {
      c.paso = paso;
      return { mensajes: [di(c, neg.resumen(c.datos), [{ destino: 'si', titulo: 'Sí, confirmar' }, { destino: 'personas', titulo: 'Cambiar' }, { destino: 'no', titulo: 'No, gracias' }])] };
    }
    const p = neg.pasos[paso];
    if (paso === 'personas') c.datos = {};
    const ops = lista(c, paso);
    if (typeof p.opciones === 'string' && !ops.length) {
      return { mensajes: [di(c, 'Para ese día ya no queda espacio. ¿Probamos otro?', [{ destino: 'personas', titulo: 'Elegir otro día' }, { destino: 'persona', titulo: 'Hablar con alguien' }])] };
    }
    c.paso = paso;
    if (p.persona) { c.modo = 'persona'; return { mensajes: [di(c, p.texto)], aviso: { tipo: 'persona', motivo: paso } }; }
    return { mensajes: [di(c, p.texto, ops)] };
  }

  function elige(c, quien, op) {
    const p = neg.pasos[c.paso];
    if (p?.guarda) { c.datos[p.guarda] = op.titulo; if (op.iso) c.datos.diaIso = op.iso; }
    if (op.destino === 'no') return { mensajes: [menu(c, 'Sin problema, no reservé nada. ¿Algo más?')] };
    if (op.destino === 'si') {
      const d = { ...c.datos };
      if (!reservas.reservar(quien, d)) {
        return { mensajes: [di(c, 'Esa mesa se acaba de ocupar. ¿Buscamos otra?', [{ destino: 'personas', titulo: 'Buscar otra' }, { destino: 'persona', titulo: 'Hablar con alguien' }])] };
      }
      c.paso = null; c.datos = {};
      return { mensajes: [di(c, neg.confirmada(d))], aviso: { tipo: 'reserva', datos: d } };
    }
    return ir(c, op.destino);
  }

  /** @param {{quien:string, texto?:string, id?:string, tipo?:string}} m */
  function responder(m) {
    const t = ahora().getTime();
    let c = chats.get(m.quien);
    const nuevo = !c;
    if (!c) { c = { paso: null, datos: {}, opciones: [], modo: 'bot', visto: t }; chats.set(m.quien, c); }
    if (t - c.visto > VENCE) { c.paso = null; c.datos = {}; c.opciones = []; }
    c.visto = t;
    const texto = limpia(m.texto ?? '');

    if (/^(baja|stop|no mas)$/.test(texto)) {
      c.modo = 'baja'; c.paso = null; c.datos = {}; c.opciones = [];
      return { mensajes: [{ texto: 'Listo, no te escribiré más. Si quieres volver, envía *alta*.', opciones: [] }], aviso: { tipo: 'baja' } };
    }
    if (c.modo === 'baja') {
      if (texto !== 'alta') return { mensajes: [] };
      c.modo = 'bot'; return { mensajes: [menu(c)] };
    }
    if (/^(menu|inicio)$/.test(texto)) { c.modo = 'bot'; return { mensajes: [menu(c)] }; }
    if (c.modo === 'persona') return { mensajes: [] }; // atiende el equipo: el agente calla

    if (/^cancelar\b/.test(texto)) {
      const x = reservas.cancelar(m.quien);
      c.paso = null; c.datos = {};
      return x
        ? { mensajes: [menu(c, `Cancelé tu mesa de las ${x.hora}. ¿Algo más?`)], aviso: { tipo: 'cancelada', datos: { diaIso: x.dia, hora: x.hora, zona: x.zona } } }
        : { mensajes: [menu(c, 'No encontré una reserva activa. ¿En qué te ayudo?')] };
    }
    if (m.tipo && m.tipo !== 'text' && !m.id) return { mensajes: [menu(c, 'Por ahora solo entiendo texto. Elige una opción:')] };

    const n = /^\d{1,2}$/.test(texto) ? Number(texto) : 0;
    const op = c.opciones.find((o) => o.id === m.id)
      ?? c.opciones.find((o) => limpia(o.titulo) === texto)
      ?? c.opciones[n - 1]
      ?? (c.paso === 'confirmar' ? { si: c.opciones[0], no: c.opciones[2] }[texto] : undefined);
    // Un botón de un mensaje viejo trae un id o título que ya no está en pantalla.
    if (op && (!m.id || limpia(op.titulo) === texto)) return elige(c, m.quien, op);

    for (const [regla, paso] of neg.palabras) if (regla.test(texto)) return ir(c, paso);
    if (nuevo || /^(hola|buen|hey|saludos)/.test(texto)) return { mensajes: [menu(c)] };
    if (/^gracias/.test(texto)) return { mensajes: [di(c, 'Con gusto. Si necesitas algo más, escribe *menú*.')] };
    return { mensajes: [menu(c, 'No estoy seguro de haber entendido. ¿Es algo de esto?')] };
  }

  /** Olvida conversaciones viejas; conserva las bajas. */
  function limpiar() { const t = ahora().getTime(); for (const [k, c] of chats) if (c.modo !== 'baja' && t - c.visto > 24 * 36e5) chats.delete(k); }
  return { responder, limpiar, reservas };
}
