import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { crearAgente } from './agente.js';
import { crearCliente, firmaValida, leer } from './whatsapp.js';

const MAX = 256 * 1024;

export function crearServidor({ agente, enviar, cfg }) {
  const vistos = new Map(); // Meta puede repetir un mensaje: se atiende una sola vez
  const colas = new Map(); // un mensaje a la vez por persona
  const ritmo = new Map();
  const ref = (q) => createHmac('sha256', cfg.secreto).update(q).digest('hex').slice(0, 6); // para los registros, sin mostrar el teléfono

  const excede = (q) => {
    const t = Date.now(), x = ritmo.get(q);
    if (!x || t - x.desde > 60_000) { ritmo.set(q, { desde: t, n: 1 }); return false; }
    return ++x.n > 20;
  };

  async function atender(m) {
    if (excede(m.quien)) return console.warn(`[${ref(m.quien)}] demasiados mensajes, se ignora`);
    const { mensajes, aviso } = agente.responder(m);
    for (const x of mensajes) await enviar(m.quien, x);
    console.log(`[${ref(m.quien)}] ${m.tipo} → ${mensajes.length} respuesta(s)${aviso ? ` · ${aviso.tipo}` : ''}`);
    if (aviso && cfg.aviso && cfg.aviso !== m.quien && aviso.tipo !== 'baja') {
      const d = aviso.datos, que = { reserva: 'Reserva nueva', cancelada: 'Reserva cancelada', persona: 'Piden hablar con alguien' }[aviso.tipo];
      await enviar(cfg.aviso, { texto: `${que}${d ? `: ${d.diaIso}, ${d.hora}, ${d.zona}${d.personas ? `, ${d.personas} personas` : ''}` : ''}\n${m.nombre || 'Cliente'}: https://wa.me/${m.quien}` });
    }
  }
  function encolar(m) {
    if (vistos.has(m.wamid)) return;
    vistos.set(m.wamid, Date.now());
    const p = (colas.get(m.quien) ?? Promise.resolve()).then(() => atender(m)).catch((e) => console.error(`[error] ${e.name}`));
    colas.set(m.quien, p);
    p.finally(() => { if (colas.get(m.quien) === p) colas.delete(m.quien); });
  }
  const reloj = setInterval(() => {
    const t = Date.now();
    for (const [k, v] of vistos) if (t - v > 24 * 36e5) vistos.delete(k);
    for (const [k, v] of ritmo) if (t - v.desde > 60_000) ritmo.delete(k);
    agente.limpiar();
  }, 10 * 60_000);
  reloj.unref();

  const srv = createServer(async (req, res) => {
    const fin = (n, t = '') => { res.writeHead(n, { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' }); res.end(t); };
    try {
      const u = new URL(req.url, 'http://local');
      if (u.pathname === '/' && req.method === 'GET') return fin(200, 'Agente encendido');
      if (u.pathname !== '/webhook') return fin(404);
      if (req.method === 'GET') {
        const q = u.searchParams;
        return q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === cfg.verificacion ? fin(200, q.get('hub.challenge') ?? '') : fin(403);
      }
      if (req.method !== 'POST') return fin(405);
      const partes = []; let peso = 0;
      for await (const p of req) { peso += p.length; if (peso > MAX) return fin(413); partes.push(p); }
      const cuerpo = Buffer.concat(partes);
      if (!firmaValida(cuerpo, req.headers['x-hub-signature-256'], cfg.secreto)) { console.warn('[webhook] firma inválida: revisa APP_SECRET'); return fin(401); }
      let datos; try { datos = JSON.parse(cuerpo); } catch { return fin(400); }
      fin(200); // Meta espera una respuesta rápida; lo demás sigue después
      leer(datos, cfg.numeroId).forEach(encolar);
    } catch (e) { console.error(`[error] ${e.name}`); if (!res.headersSent) fin(500); }
  });
  srv.on('close', () => clearInterval(reloj));
  return srv;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const e = process.env;
  const faltan = ['WHATSAPP_TOKEN', 'PHONE_NUMBER_ID', 'APP_SECRET', 'VERIFY_TOKEN'].filter((k) => !e[k]);
  if (faltan.length) { console.error(`Faltan valores en agente/.env: ${faltan.join(', ')}`); process.exit(1); }
  const nombre = e.NEGOCIO || 'brasa';
  if (!/^[a-z-]+$/.test(nombre)) { console.error('NEGOCIO solo admite letras minúsculas y guiones'); process.exit(1); }
  const neg = (await import(`../negocios/${nombre}.js`)).default;
  const enviar = crearCliente({ token: e.WHATSAPP_TOKEN, numeroId: e.PHONE_NUMBER_ID, version: e.GRAPH_VERSION || 'v23.0' });
  const cfg = { secreto: e.APP_SECRET, verificacion: e.VERIFY_TOKEN, numeroId: e.PHONE_NUMBER_ID, aviso: e.AVISO_NEGOCIO || '' };
  const puerto = Number(e.PORT) || 3000;
  crearServidor({ agente: crearAgente(neg), enviar, cfg }).listen(puerto, () => console.log(`Agente de ${neg.marca} en http://localhost:${puerto}/webhook`));
}
