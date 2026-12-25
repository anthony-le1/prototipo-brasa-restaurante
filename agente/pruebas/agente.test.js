import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAgente } from '../src/agente.js';
import { armar } from '../src/whatsapp.js';
import brasa from '../negocios/brasa.js';

const MIERCOLES = new Date('2027-01-06T15:00:00Z'); // 10:00 en Quito
const nuevo = (f = MIERCOLES) => { const r = { t: f }; const a = crearAgente(brasa, { ahora: () => r.t }); return { a, r, di: (texto, quien = 'ana') => a.responder({ quien, texto, tipo: 'text' }) }; };
const titulos = (x) => x.mensajes[0].opciones.map((o) => o.titulo);
const reserva = (di, quien, zona = 'Barra') => { let x; for (const t of ['reservar', '2', 'hoy', '20:00', zona, 'sí']) x = di(t, quien); return x; };

test('saluda y se presenta como asistente automático', () => { const x = nuevo().di('hola'); assert.match(x.mensajes[0].texto, /asistente automático/); assert.equal(titulos(x).length, 6); });
test('reserva completa, con confirmación', () => {
  const { a, di } = nuevo();
  assert.match(di('quiero una mesa').mensajes[0].texto, /personas/);
  assert.deepEqual(titulos(di('2')), ['Hoy', 'Mañana', 'Viernes 8 ene', 'Sábado 9 ene']);
  di('hoy'); di('20:00');
  const r = di('Terraza'); assert.match(r.mensajes[0].texto, /2 personas, hoy a las 20:00, en terraza/); assert.equal(a.reservas.total(), 0);
  assert.equal(di('sí').aviso.tipo, 'reserva'); assert.equal(a.reservas.total(), 1);
});
test('el texto exacto gana sobre la posición: «4» son 4 personas', () => { const { di } = nuevo(); di('reservar'); di('4'); di('1'); di('1'); assert.match(di('1').mensajes[0].texto, /4 personas/); });
test('no ofrece lunes ni horas pasadas', () => {
  assert.ok(!titulos((() => { const { di } = nuevo(new Date('2027-01-04T15:00:00Z')); di('reservar'); return di('2'); })()).includes('Hoy'));
  const { di } = nuevo(new Date('2027-01-07T01:10:00Z')); di('reservar'); di('2'); assert.deepEqual(titulos(di('hoy')), ['21:30']);
});
test('no vende dos veces la última mesa', () => {
  const { a, di } = nuevo();
  for (const q of ['a', 'b']) reserva(di, q);
  for (const t of ['reservar', '2', 'hoy', '20:00', 'Barra']) { di(t, 'c'); di(t, 'd'); }
  assert.equal(di('sí', 'c').aviso?.tipo, 'reserva');
  assert.match(di('sí', 'd').mensajes[0].texto, /se acaba de ocupar/); assert.equal(a.reservas.total(), 3);
  for (const t of ['reservar', '2', 'hoy']) di(t, 'e');
  assert.deepEqual(titulos(di('20:00', 'e')), ['Salón', 'Terraza']);
});
test('cancelar libera la mesa y solo la propia', () => { const { a, di } = nuevo(); reserva(di, 'a'); assert.match(di('cancelar', 'b').mensajes[0].texto, /No encontré/); assert.equal(a.reservas.total(), 1); di('cancelar', 'a'); assert.equal(a.reservas.total(), 0); });
test('una alergia pasa a una persona y el agente calla', () => { const { di } = nuevo(); assert.equal(di('soy alérgica al maní').aviso.tipo, 'persona'); assert.equal(di('¿hola?').mensajes.length, 0); assert.equal(di('menú').mensajes.length, 1); });
test('baja y alta', () => { const { di } = nuevo(); di('BAJA'); assert.equal(di('hola').mensajes.length, 0); assert.equal(di('menú').mensajes.length, 0); assert.equal(di('alta').mensajes.length, 1); });
test('un botón viejo no confirma nada', () => { const { a, di } = nuevo(); for (const t of ['reservar', '2', 'hoy', '20:00', 'Barra']) di(t); di('carta'); a.responder({ quien: 'ana', id: 'si:0', texto: 'Sí, confirmar', tipo: 'interactive' }); assert.equal(a.reservas.total(), 0); });
test('olvida la reserva a medias tras 30 minutos', () => { const { a, r, di } = nuevo(); for (const t of ['reservar', '2', 'hoy', '20:00', 'Barra']) di(t); r.t = new Date(+MIERCOLES + 31 * 60e3); di('sí'); assert.equal(a.reservas.total(), 0); });
test('audio o foto: pide texto', () => { assert.match(nuevo().a.responder({ quien: 'x', tipo: 'audio' }).mensajes[0].texto, /solo entiendo texto/); });
test('los mensajes respetan los límites de WhatsApp', () => {
  const { di } = nuevo(); const lista = armar('1', di('hola').mensajes[0]); assert.equal(lista.interactive.type, 'list');
  for (const f of lista.interactive.action.sections[0].rows) assert.ok(f.title.length <= 24);
  assert.equal(armar('1', di('reservar').mensajes[0]).interactive.type, 'button');
});
