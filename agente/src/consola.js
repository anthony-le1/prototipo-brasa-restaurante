// Conversa con el agente en la terminal, sin Meta ni claves: npm run chat
import { createInterface } from 'node:readline';
import { crearAgente } from './agente.js';

const neg = (await import(`../negocios/${process.env.NEGOCIO || 'brasa'}.js`)).default;
const agente = crearAgente(neg);
const pinta = ({ mensajes, aviso }) => {
  if (!mensajes.length) console.log('  (el agente guarda silencio)');
  for (const m of mensajes) { console.log(`\n${neg.marca}: ${m.texto}`); m.opciones.forEach((o, i) => console.log(`   ${i + 1}. ${o.titulo}`)); }
  if (aviso) console.log(`  [aviso al negocio: ${aviso.tipo}]`);
};
console.log('Escribe como si fueras el cliente. Puedes responder con el número. Ctrl+C para salir.');
const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: '\nTú: ' });
rl.prompt();
rl.on('line', (t) => { if (t.trim()) pinta(agente.responder({ quien: 'consola', texto: t, tipo: 'text' })); rl.prompt(); });
