import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { crearServidor } from '../src/servidor.js';
import { crearAgente } from '../src/agente.js';
import brasa from '../negocios/brasa.js';

const cfg = { secreto: 'secreto-de-prueba', verificacion: 'palabra', numeroId: '111', aviso: '' };
const enviados = []; let srv, url;
before(async () => { srv = crearServidor({ agente: crearAgente(brasa), enviar: async (para, m) => { enviados.push({ para, m }); }, cfg }); await new Promise((r) => srv.listen(0, r)); url = `http://localhost:${srv.address().port}/webhook`; });
after(() => srv.close());
const cuerpo = (id, texto, numero = '111') => JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: numero }, contacts: [{ profile: { name: 'Ana' } }], messages: [{ id, from: '593000000001', type: 'text', text: { body: texto } }] } }] }] });
const post = (b, firma = `sha256=${createHmac('sha256', cfg.secreto).update(b).digest('hex')}`) => fetch(url, { method: 'POST', body: b, headers: firma ? { 'x-hub-signature-256': firma } : {} });
const espera = () => new Promise((r) => setTimeout(r, 60));

test('verificación de Meta', async () => {
  const q = (t) => fetch(`${url}?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=123`);
  const ok = await q('palabra'); assert.equal(await ok.text(), '123'); assert.equal((await q('otra')).status, 403);
});
test('rechaza sin firma, con firma falsa o cuerpo alterado', async () => {
  const b = cuerpo('f', 'hola'); assert.equal((await post(b, '')).status, 401); assert.equal((await post(b, `sha256=${'0'.repeat(64)}`)).status, 401);
  assert.equal((await post(b + ' ', `sha256=${createHmac('sha256', cfg.secreto).update(b).digest('hex')}`)).status, 401); await espera(); assert.equal(enviados.length, 0);
});
test('ignora mensajes de otro número', async () => { assert.equal((await post(cuerpo('o', 'hola', '999'))).status, 200); await espera(); assert.equal(enviados.length, 0); });
test('responde una sola vez a un mensaje repetido', async () => { await post(cuerpo('r', 'hola')); await post(cuerpo('r', 'hola')); await espera(); assert.equal(enviados.length, 1); });
test('los registros no muestran teléfono ni texto', async () => {
  const salida = []; const l = console.log; console.log = (...a) => salida.push(a.join(' ')); await post(cuerpo('s', 'mi texto privado')); await espera(); console.log = l;
  assert.ok(salida.length); assert.ok(!/593000000001|privado/.test(salida.join()));
});
test('limita a 20 mensajes por minuto', async () => { const n = enviados.length; for (let i = 0; i < 30; i++) await post(cuerpo(`m${i}`, 'hola')); await espera(); assert.ok(enviados.length - n <= 20); });
