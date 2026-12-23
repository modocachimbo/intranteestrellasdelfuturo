/* Preguntas de un examen o de una encuesta: las del docente o, en lo que viene de muestra, las de ejemplo. */
import { ENCUESTA, quizQuestions } from '../data/extras';
import { esPropia } from '../data/personas';
import type { Activity, BankQuestion } from '../types';

const deMuestra = (text: string, i: number, options: string[], answer: string): BankQuestion => ({ id: `m${i}`, unit: 0, type: 'Opción múltiple', text, options, answer, difficulty: 'Media', usedIn: 0 });
export function preguntasDe(a: Activity): BankQuestion[] {
  if (a.preguntas || esPropia(a)) return a.preguntas ?? [];
  return a.type === 'survey' ? ENCUESTA.map((q, i) => deMuestra(q.q, i, q.opts.map((o) => o[0]), '')) : quizQuestions(a).map((q, i) => deMuestra(q.text, i, q.options, q.options[q.correct]));
}
