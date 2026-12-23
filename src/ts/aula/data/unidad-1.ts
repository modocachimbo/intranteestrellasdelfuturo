/* Unidad 1 (semanas 1 a 4) de Química 3.º en la intranet del profesor: un ejemplo de cada cosa que se puede crear.
   Son ejemplos: el profesor los edita, los oculta o los borra desde el aula. */
import { PIZARRA_ATOMO, PIZARRA_QUIMICA } from '../pizarra/ejemplos';
import type { Activity, Adjunto, BankQuestion } from '../types';

/** Pizarras de otras semanas, antes de lo que ya tienen. */
export const PIZARRAS: Record<number, Activity> = { 6: { id: 'u2-pizarra', type: 'pizarra', name: 'Pizarra: estructura atómica', description: '', pizarra: PIZARRA_ATOMO } };

type Fecha = (semana: number, dia: number, h: number, m?: number) => Date;
const pdf = (id: string, name: string, kb: number): Adjunto => ({ id, name, size: kb * 1024, type: 'application/pdf', src: `assets/demo/unidad-1/${id}.pdf` });
const q = (n: number, type: BankQuestion['type'], text: string, answer: string, difficulty: BankQuestion['difficulty'], extra: Partial<BankQuestion> = {}): BankQuestion => ({ id: `u1q${n}`, unit: 1, type, text, answer, difficulty, usedIn: 0, ...extra });

export const BANCO_UNIDAD_1: BankQuestion[] = [
  q(1, 'Opción múltiple', '¿Qué estudia la química?', 'La materia y sus transformaciones', 'Fácil', { options: ['Los seres vivos', 'La materia y sus transformaciones', 'El movimiento de los cuerpos', 'Los astros'], explicacion: 'La química estudia de qué está hecha la materia y cómo cambia.' }),
  q(2, 'Verdadero / Falso', 'El aire es materia, porque tiene masa y ocupa un lugar en el espacio.', 'Verdadero', 'Fácil', { explicacion: 'Un globo inflado pesa más que uno vacío: el aire tiene masa y ocupa lugar.' }),
  q(3, 'Opción múltiple', '¿Cuál de estas propiedades es intensiva (no depende de la cantidad)?', 'Densidad', 'Media', { options: ['Masa', 'Volumen', 'Densidad', 'Peso'], explicacion: 'La densidad del agua es la misma en un vaso o en una piscina. La masa, el volumen y el peso sí cambian con la cantidad.' }),
  q(4, 'Numérica', 'Un cuerpo tiene 200 g de masa y ocupa 50 cm^3. ¿Cuál es su densidad?', '4', 'Media', { unidad: 'g/cm³', otrasUnidades: ['kg/m³', 'g', 'cm³/g'], tolerancia: 1, explicacion: '$$d=\\frac{m}{V}=\\frac{200\\ \\text{g}}{50\\ \\text{cm}^3}=4\\ \\frac{\\text{g}}{\\text{cm}^3}$$' }),
  q(5, 'Respuesta corta', '¿Cómo se llama el paso directo de sólido a gas?', 'Sublimación', 'Media', { explicacion: 'En la sublimación no se pasa por el estado líquido. Le pasa a la naftalina y al hielo seco.' }),
  q(6, 'Relacionar', 'Une cada cambio de estado con su descripción.', '', 'Media', { pares: [['Fusión', 'De sólido a líquido'], ['Vaporización', 'De líquido a gas'], ['Condensación', 'De gas a líquido'], ['Solidificación', 'De líquido a sólido']] }),
  q(7, 'Numérica', '¿A cuántos grados Celsius hierve el agua a nivel del mar?', '100', 'Fácil', { explicacion: 'A nivel del mar. En Puno, a mayor altura, hierve cerca de los 87 °C.' }),
  q(8, 'Verdadero / Falso', 'La oxidación de un clavo es un cambio físico.', 'Falso', 'Media', { explicacion: 'Se forma óxido, una sustancia nueva: es un cambio químico.' }),
  q(9, 'Opción múltiple', '¿Qué método separa la arena del agua?', 'Filtración', 'Fácil', { options: ['Filtración', 'Imantación', 'Destilación', 'Cromatografía'], explicacion: 'El papel filtro deja pasar el agua y retiene la arena.' }),
  q(10, 'Opción múltiple', 'El agua con sal bien disuelta es una mezcla…', 'Homogénea', 'Fácil', { options: ['Homogénea', 'Heterogénea', 'Coloidal', 'Pura'], explicacion: 'No se distinguen sus componentes a simple vista.' }),
  q(11, 'Respuesta corta', '¿Qué método aprovecha los distintos puntos de ebullición para separar líquidos?', 'Destilación', 'Difícil'),
  q(12, 'Varias correctas', '¿Cuáles de estos son cambios químicos?', '', 'Media', { options: ['Quemar papel', 'Derretir hielo', 'Que se oxide un clavo', 'Hornear un queque', 'Romper un vidrio'], correctas: ['Quemar papel', 'Que se oxide un clavo', 'Hornear un queque'], explicacion: 'En los tres aparecen sustancias nuevas. El hielo y el vidrio cambian de forma, pero siguen siendo la misma sustancia.' }),
  q(13, 'Completar', 'Al calentar un sólido, sus partículas se mueven más [[rápido|deprisa]] y pasa al estado [[líquido]].', '', 'Fácil', { explicacion: 'El calor aumenta el movimiento de las partículas.' }),
  q(14, 'Fórmula química', 'Escribe la fórmula del agua.', 'H2O', 'Fácil', { explicacion: 'Dos átomos de hidrógeno y uno de oxígeno.' }),
  q(15, 'Calculada', 'Una piedra tiene {m} g de masa y ocupa {v} cm^3. Calcula su densidad.', 'm/v', 'Media', { vars: [{ n: 'm', min: 120, max: 300, paso: 20 }, { n: 'v', min: 25, max: 60, paso: 5 }], unidad: 'g/cm³', tolerancia: 2, puntos: 2, explicacion: 'Se divide la masa entre el volumen: $d=\\frac{m}{V}$. Se acepta un margen de 2 % por el redondeo.' }),
  q(16, 'Ordenar', 'Ordena los pasos para separar arena, sal y agua.', '', 'Media', { orden: ['Agitar la mezcla para que se disuelva la sal', 'Colocar el papel filtro en el embudo', 'Verter la mezcla: la arena queda en el filtro', 'Calentar el agua con sal hasta que se evapore', 'Recoger la sal que quedó'], explicacion: 'Primero se filtra lo que no se disuelve y al final se evapora el agua.' }),
  q(17, 'Etiquetar imagen', '¿Cómo se llama cada parte de este equipo de filtración?', '', 'Media', { imagen: { id: 'filtracion', name: 'filtracion.svg', size: 2400, type: 'image/svg+xml', src: 'assets/demo/unidad-1/filtracion.svg' }, etiquetas: [{ x: 24, y: 30, t: 'Soporte universal' }, { x: 61, y: 18, t: 'Embudo' }, { x: 50, y: 25, t: 'Papel filtro' }, { x: 62, y: 72, t: 'Vaso de precipitados' }], puntos: 2 }),
  q(18, 'Balancear ecuación', 'Balancea la formación del agua.', '2 H2 + O2 -> 2 H2O', 'Difícil', { explicacion: '$\\ce{2H2 + O2 -> 2H2O}$ Hay 4 átomos de H y 2 de O a cada lado.' }),
  q(19, 'Respuesta libre', 'Un globo inflado se deja al sol y crece. Explica qué pasa con las partículas del aire.', 'Que con el calor se mueven más rápido, se separan y ocupan más volumen. La cantidad de aire es la misma.', 'Media', { foto: true, puntos: 2 }),
];
const del = (...ns: number[]) => ns.map((n) => BANCO_UNIDAD_1.find((x) => x.id === `u1q${n}`)!);

export const unidad1 = (at: Fecha): Record<number, Activity[]> => ({
  1: [
    { id: 'u1-portada', type: 'page', name: 'Empezamos: ¿para qué sirve la química?', body: [
      'La química estudia **de qué están hechas las cosas** y cómo se transforman. Está en el jabón, en la comida y hasta en tu respiración.',
      '## Esta semana aprenderás', '- Qué estudia la química y en qué se divide', '- Por qué tiene que ver con tu vida diaria', '- Cómo trabaja un científico',
      '## Antes de la próxima clase', 'Busca en tu cocina **tres sustancias** y anota para qué se usan.'] },
    { id: 'u1-separata', type: 'file', name: 'Separata 1: ¿Qué estudia la química?', description: 'Léela antes de la clase y trae impresa la última página.', adjuntos: [pdf('separata-1', 'Separata 1 - Que estudia la quimica.pdf', 22)] },
    { id: 'u1-pizarra', type: 'pizarra', name: 'Pizarra: ¿qué estudia la química?', description: '', pizarra: PIZARRA_QUIMICA },
    { id: 'u1-avisos', type: 'forum', name: 'Avisos de la unidad 1', soloDocente: true, hilos: [
      { author: 'Prof. Javier Rojas', role: 'docente', when: 'Mié 18 mar, 5:00 p. m.', text: 'La tarea “Química en mi casa” se entrega el viernes. Pueden mandar foto del cuaderno.' },
      { author: 'Prof. Javier Rojas', role: 'docente', when: 'Lun 16 mar, 7:30 a. m.', text: '¡Bienvenidos! Empiecen por la página de inicio y luego lean la separata 1.' }] },
    { id: 'u1-tarea', type: 'assign', name: 'Química en mi casa', competency: 'C1 · D1', open: at(1, 0, 8), due: at(1, 4, 23, 59), graded: 'all',
      description: 'Elige tres productos de tu casa, copia su sustancia principal y explica para qué sirve cada una. Usa la ficha. Sube una foto o un PDF.', adjuntos: [pdf('ficha-1', 'Ficha - Quimica en mi casa.pdf', 19)] },
    { id: 'u1-encuesta', type: 'survey', name: '¿Cómo te gusta aprender?', description: 'Son dos preguntas y es anónima. Me ayuda a preparar las clases.', preguntas: [
      { ...q(90, 'Opción múltiple', '¿Con qué aprendes mejor?', '', 'Fácil'), options: ['Experimentos', 'Videos', 'Lecturas', 'Ejercicios'] }, q(91, 'Respuesta corta', '¿Qué te gustaría que hagamos en el laboratorio?', '', 'Fácil')] },
  ],
  2: [
    { id: 'u1-carpeta', type: 'folder', name: 'Materiales: la materia y sus propiedades', adjuntos: [pdf('separata-2', 'Separata 2 - Propiedades de la materia.pdf', 22), pdf('tabla-densidades', 'Tabla de densidades.pdf', 20)] },
    { id: 'u1-cuestionario', type: 'quiz', name: 'Cuestionario: propiedades de la materia', competency: 'C2 · D1', open: at(2, 2, 8), close: at(2, 4, 23, 59), minutes: 20, attempts: 2, description: 'Ten a la mano tu calculadora.', preguntas: del(1, 2, 3, 4, 12, 13, 14, 19) },
    { id: 'u1-glosario', type: 'glossary', name: 'Glosario de la unidad 1', description: 'Entre todos: cada estudiante propone un término con sus propias palabras.', terminos: [
      { t: 'Materia', d: 'Todo lo que tiene masa y ocupa un lugar en el espacio.', por: 'Prof. Javier Rojas' }, { t: 'Densidad', d: 'Cantidad de masa que hay en cada unidad de volumen.', por: 'Lucía Castro' }, { t: 'Volumen', d: 'Espacio que ocupa un cuerpo.', por: 'Mateo Díaz' }] },
    { id: 'u1-tarjetas', type: 'h5p', name: 'Tarjetas para repasar', open: at(2, 3, 8), close: at(2, 6, 23, 59), juego: 'tarjetas', description: 'Lee el término, piensa su significado y voltea la tarjeta.', pares: [['Masa', 'Cantidad de materia de un cuerpo'], ['Volumen', 'Espacio que ocupa'], ['Densidad', 'Masa dividida entre volumen'], ['Maleable', 'Que se puede volver lámina'], ['Dúctil', 'Que se puede volver hilo']] },
  ],
  3: [
    { id: 'u1-video', type: 'video', name: 'Video: cambios de estado', url: 'https://www.youtube.com/watch?v=FjulNtJibfg', description: 'Mientras lo ves, anota un ejemplo de cada cambio de estado.' },
    { id: 'u1-simulador', type: 'url', name: 'Simulador: estados de la materia', url: 'https://phet.colorado.edu/sims/html/states-of-matter/latest/states-of-matter_es.html', dentro: true, description: 'Calienta y enfría el agua. ¿Qué les pasa a las partículas?' },
    { id: 'u1-relacionar', type: 'h5p', name: 'Relaciona los cambios de estado', competency: 'C2 · D1', open: at(3, 1, 8), close: at(3, 4, 23, 59), juego: 'relacionar', pares: [['Fusión', 'De sólido a líquido'], ['Vaporización', 'De líquido a gas'], ['Condensación', 'De gas a líquido'], ['Solidificación', 'De líquido a sólido'], ['Sublimación', 'De sólido a gas']] },
    { id: 'u1-foro', type: 'forum', name: 'Foro: ¿por qué se empaña el espejo?', description: 'Explícalo con lo que aprendimos y comenta la respuesta de un compañero.', hilos: [
      { author: 'Camila Alvarado', role: 'estudiante', when: 'Mar 31 mar, 6:20 p. m.', text: 'Porque el vapor de la ducha toca el espejo, que está frío, y se vuelve agüita otra vez.', replies: [{ author: 'Prof. Javier Rojas', role: 'docente', when: 'Mar 31 mar, 7:05 p. m.', text: '¡Muy bien, Camila! ¿Cómo se llama ese cambio de estado?' }, { author: 'Diego Benites', role: 'estudiante', when: 'Mar 31 mar, 7:30 p. m.', text: 'Condensación, profe.' }] },
      { author: 'Valeria Espinoza', role: 'estudiante', when: 'Mié 1 abr, 4:10 p. m.', text: 'Lo mismo pasa con la botella de agua helada: se moja por fuera.' }] },
  ],
  4: [
    { id: 'u1-vivo', type: 'live', name: 'Clase en vivo: repaso de la unidad 1', start: at(4, 1, 17), minutes: 45, meet: 'https://meet.google.com/efq-3asm-qmc', description: 'Repaso por Meet antes del examen. Trae tus dudas escritas.' },
    { id: 'u1-separata3', type: 'file', name: 'Separata 3: mezclas y métodos de separación', adjuntos: [pdf('separata-3', 'Separata 3 - Mezclas y separacion.pdf', 21)] },
    { id: 'u1-crucigrama', type: 'h5p', name: 'Crucigrama: mezclas y separación', competency: 'C2 · D2', open: at(4, 0, 8), close: at(4, 3, 23, 59), juego: 'crucigrama', pares: [['Mezcla', 'Unión de dos o más sustancias sin reacción química'], ['Filtración', 'Separa un sólido de un líquido con un papel o una tela'], ['Destilación', 'Separa líquidos según su punto de ebullición'], ['Imantación', 'Separa los metales de hierro con un imán'], ['Tamizado', 'Separa granos de distinto tamaño con una malla'], ['Solución', 'Mezcla homogénea, como el agua con sal'], ['Decantación', 'Deja reposar y separa lo que se asienta']] },
    { id: 'u1-examen', type: 'quiz', name: 'Examen de la unidad 1', competency: 'C2 · D2', open: at(4, 4, 8), close: at(4, 4, 9), minutes: 45, attempts: 1, description: 'Entran las cuatro semanas.', preguntas: del(3, 5, 6, 8, 9, 15, 16, 17, 18, 19) },
  ],
});
