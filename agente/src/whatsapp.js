// Todo lo que depende de Meta: firma, lectura del webhook y envío.
import { createHmac, timingSafeEqual } from 'node:crypto';

export function firmaValida(cuerpo, cabecera, secreto) {
  if (!secreto || typeof cabecera !== 'string' || !/^sha256=[0-9a-f]{64}$/.test(cabecera)) return false;
  const esperada = createHmac('sha256', secreto).update(cuerpo).digest();
  return timingSafeEqual(esperada, Buffer.from(cabecera.slice(7), 'hex'));
}

/** Devuelve los mensajes de personas dirigidos a nuestro número; ignora estados y otros números. */
export function leer(datos, numeroId) {
  const salida = [];
  for (const e of datos?.entry ?? []) for (const ch of e?.changes ?? []) {
    const v = ch?.value;
    if (ch?.field !== 'messages' || v?.metadata?.phone_number_id !== numeroId) continue;
    for (const m of v.messages ?? []) {
      if (!m?.id || !m.from) continue;
      const r = m.interactive?.button_reply ?? m.interactive?.list_reply;
      salida.push({ wamid: m.id, quien: m.from, tipo: m.type, id: r?.id, texto: r?.title ?? m.text?.body ?? '', nombre: v.contacts?.[0]?.profile?.name ?? '' });
    }
  }
  return salida;
}

/** Hasta 3 opciones: botones. De 4 a 10: lista. */
export function armar(para, { texto, opciones = [] }) {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', to: para };
  if (!opciones.length) return { ...base, type: 'text', text: { body: texto, preview_url: false } };
  if (opciones.length <= 3 && opciones.every((o) => o.titulo.length <= 20)) {
    return { ...base, type: 'interactive', interactive: { type: 'button', body: { text: texto }, action: { buttons: opciones.map((o) => ({ type: 'reply', reply: { id: o.id, title: o.titulo } })) } } };
  }
  if (opciones.length > 10) throw new Error('WhatsApp admite máximo 10 opciones por lista');
  return { ...base, type: 'interactive', interactive: { type: 'list', body: { text: texto }, action: { button: 'Ver opciones', sections: [{ title: 'Opciones', rows: opciones.map((o) => ({ id: o.id, title: o.titulo.slice(0, 24) })) }] } } };
}

const AYUDA = {
  190: 'El token venció o es incorrecto: genera otro y actualiza WHATSAPP_TOKEN.',
  131030: 'Ese número no está en la lista de destinatarios de prueba de Meta.',
  131047: 'Pasaron más de 24 horas desde su último mensaje: hace falta una plantilla.',
  100: 'Meta rechazó un parámetro: revisa PHONE_NUMBER_ID y GRAPH_VERSION.',
};

export function crearCliente({ token, numeroId, version, pedir = fetch }) {
  return async function enviar(para, mensaje) {
    const r = await pedir(`https://graph.facebook.com/${version}/${numeroId}/messages`, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(armar(para, mensaje)), signal: AbortSignal.timeout(10_000),
    });
    if (r.ok) return true;
    const codigo = (await r.json().catch(() => null))?.error?.code;
    // Solo el código: el detalle de Meta puede traer el teléfono.
    console.error(`[envío] error ${codigo ?? r.status}. ${AYUDA[codigo] ?? 'Busca el código en la documentación de Meta.'}`);
    return false;
  };
}
