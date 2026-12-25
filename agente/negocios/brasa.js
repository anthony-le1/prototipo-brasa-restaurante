// Todo lo propio del negocio vive aquí. Para otro rubro: copia este archivo y cambia textos, opciones y horarios.
// Los datos son ficticios, igual que en el prototipo.
const plural = (n) => (n === '1' ? '1 persona' : `${n} personas`);

export default {
  marca: 'Brasa',
  zonaHoraria: 'America/Guayaquil',
  saludo: 'Hola, soy el asistente automático de Brasa. ¿En qué te ayudo?',

  menu: [
    ['personas', 'Reservar mesa'],
    ['carta', 'La carta'],
    ['alergia', 'Alergias y dietas'],
    ['grupo', 'Grupos y eventos'],
    ['ubica', 'Horario y ubicación'],
    ['persona', 'Hablar con alguien'],
  ],

  reservas: {
    diasCerrados: [1], // 0 domingo, 1 lunes…
    diasVisibles: 4,
    horas: ['19:30', '20:00', '21:30'],
    cupos: { 'Salón': 6, 'Terraza': 3, 'Barra': 3 }, // mesas por zona y hora
  },

  // Cada paso: texto, opciones [destino, título] y el dato que guarda.
  pasos: {
    personas: { texto: 'Con gusto. ¿Cuántas personas serán?', guarda: 'personas', opciones: [['dia', '2'], ['dia', '4'], ['grupo', '6 o más']] },
    dia: { texto: '¿Qué día los esperamos?', guarda: 'dia', opciones: 'dias', sigue: 'hora' },
    hora: { texto: '¿A qué hora?', guarda: 'hora', opciones: 'horas', sigue: 'zona' },
    zona: { texto: '¿Dónde prefieres sentarte?', guarda: 'zona', opciones: 'zonas', sigue: 'confirmar' },
    carta: {
      texto: 'Lomo a la brasa, $24\nCeviche de corvina, $16\nChocolate de Vinces, $11\n\nEl menú completo sale en $38 por persona.',
      opciones: [['personas', 'Reservar mesa'], ['alergia', 'Tengo una alergia']],
    },
    alergia: { texto: 'Por seguridad, yo no confirmo si un plato es apto: eso lo hace siempre el chef. Una persona del equipo te responde por aquí.', persona: true },
    grupo: { texto: 'Para grupos de 6 o más armamos menú y mesa larga. Una persona del equipo te escribe por aquí para coordinar.', persona: true },
    ubica: { texto: 'Estamos en Quito. Abrimos de martes a domingo desde las 12:30, y la cocina cierra a las 22:30.', opciones: [['personas', 'Reservar mesa']] },
    persona: { texto: 'Listo, ya avisé al equipo. Te responden por aquí. Para volver conmigo, escribe *menú*.', persona: true },
  },

  resumen: (d) => `Mesa para ${plural(d.personas)}, ${d.dia.toLowerCase()} a las ${d.hora}, en ${d.zona.toLowerCase()}. ¿Confirmo?`,
  confirmada: (d) => `Listo. Tienes mesa para ${plural(d.personas)}, ${d.dia.toLowerCase()} a las ${d.hora}, en ${d.zona.toLowerCase()}. La guardamos 15 minutos. Si cambias de planes, escribe *cancelar*.`,

  // Se revisan en orden; gana la primera que coincide. El texto llega en minúsculas y sin tildes.
  palabras: [
    [/alerg|celia|vegan|vegeta|gluten|mani\b/, 'alergia'],
    [/persona|humano|asesor|alguien/, 'persona'],
    [/grupo|event|cumple/, 'grupo'],
    [/carta|plato|preci|cuesta|cuanto/, 'carta'],
    [/horario|direc|donde|ubica|abren|abierto/, 'ubica'],
    [/mesa|reserv/, 'personas'],
  ],
};
