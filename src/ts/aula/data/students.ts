/* Entregas y notas de los estudiantes de ejemplo, con lo que cada uno hizo de verdad encima.
   "Estable" = siempre da el mismo resultado para la misma actividad, así la demo no cambia al recargar. */
import { ES_PROFESOR } from '../../core/intranet';
import { entregaDe } from '../entregas';
import { conIntentos } from '../examen/intentos';
import { detalleEjemplo, notaJuego } from '../juegos';
import { getReview } from '../reviews';
import type { Activity, Submission } from '../types';
import { STUDENTS, esPropia, rng } from './personas';

export { STUDENTS, esPropia, initials, rng, shortName } from './personas';

const clamp = (n: number) => Math.max(0, Math.min(20, Math.round(n)));
const fmt = (d: Date) => d.toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const FEEDBACK_ALTO = ['Excelente trabajo, muy bien argumentado.', 'Muy bien, sigue así.', 'Trabajo completo y ordenado.'];
const FEEDBACK_MEDIO = ['Bien, revisa la nomenclatura de los compuestos.', 'Buen avance; completa las justificaciones.', 'Correcto en general, cuida la presentación.'];
const FEEDBACK_BAJO = ['Revisa la separata y vuelve a intentarlo.', 'Faltan ejercicios; conversemos en clase.', 'Necesita reforzar los conceptos básicos.'];

/** Entregas de una tarea, examen o actividad interactiva para todo el aula. */
export function submissionsFor(a: Activity, now: Date): Submission[] {
  const base = deBase(a, now);
  if (ES_PROFESOR && a.type === 'quiz') return conIntentos(a, base.map((s) => (entregaDe(a.id, s.student.id)?.examen ? s : conEntrega(a, s))), now);
  return ES_PROFESOR ? base.map((s) => conEntrega(a, s)) : base;
}
/** Lo que el estudiante hizo con su cuenta manda sobre los datos de ejemplo. */
function conEntrega(a: Activity, s: Submission): Submission {
  const e = entregaDe(a.id, s.student.id), limite = a.due ?? a.close;
  if (!e || e.respuestas) return s;
  const r = getReview(a.id, s.student.id), at = new Date(e.at);
  return { student: s.student, status: limite && at > limite ? 'late' : 'ontime', when: fmt(at), file: e.adjuntos?.[0]?.name, adjuntos: e.adjuntos, texto: e.texto, min: e.min, detalle: e.detalle, grade: r ? r.grade ?? undefined : e.nota, feedback: r?.feedback || undefined };
}
function deBase(a: Activity, now: Date): Submission[] {
  // Lo propio: sin entrega en línea, cuenta como entregado cuando el profesor le pone nota (por ejemplo, un trabajo en papel)
  const fin = a.due ?? a.close;
  if (esPropia(a)) return STUDENTS.map((student) => { const r = getReview(a.id, student.id); return { student, status: r ? 'ontime' : fin && now > fin ? 'missing' : 'open', grade: r?.grade ?? undefined, feedback: r?.feedback || undefined }; });
  const due = a.due ?? a.close;
  const isOpen = !due || now <= due;
  const gradedCount = a.graded === 'all' ? Infinity : (a.graded ?? 0);
  let gradedSoFar = 0;
  return STUDENTS.map((st) => {
    const r = rng(a.id + st.id);
    // Probabilidad de no entregar: más alta para estudiantes con menor logro
    const pMissing = Math.max(0.02, (12.8 - st.ability) / 10);
    const pLate = 0.08;
    const roll = r();
    let status: Submission['status'];
    if (ES_PROFESOR && a.open && a.open > now) status = 'open';   // todavía no abre: nadie pudo entregar
    else if (isOpen) status = roll < 0.55 + (st.ability - 12) / 20 ? 'ontime' : 'open';
    else status = roll < pMissing ? 'missing' : roll < pMissing + pLate ? 'late' : 'ontime';
    const sub: Submission = { student: st, status };
    if (status === 'ontime' || status === 'late') {
      const base = due ?? now;
      const offsetH = status === 'late' ? 2 + Math.floor(r() * 30) : -(1 + Math.floor(r() * 60));
      sub.when = fmt(new Date(base.getTime() + offsetH * 3600000));
      if (a.type === 'assign') sub.file = `${st.name.split(',')[0].split(' ')[0].toLowerCase()}_${a.id}.pdf`;
      const auto = a.type === 'quiz' || a.type === 'h5p';
      if (auto || gradedSoFar < gradedCount) {
        const g = clamp(st.ability + (r() - 0.5) * 6 - (status === 'late' ? 1 : 0));
        sub.grade = g;
        if (a.type === 'h5p' && a.pares?.length && a.juego && a.juego !== 'tarjetas') { sub.detalle = detalleEjemplo(a, g, rng(a.id + st.id + 'juego')); sub.grade = notaJuego(a, sub.detalle); }
        if (!auto) {
          gradedSoFar++;
          const pool = g >= 16 ? FEEDBACK_ALTO : g >= 12 ? FEEDBACK_MEDIO : FEEDBACK_BAJO;
          sub.feedback = pool[Math.floor(r() * pool.length)];
        }
      }
    }
    return sub;
  });
}

export function summary(subs: Submission[]) {
  const sent = subs.filter((s) => s.status === 'ontime' || s.status === 'late');
  const graded = sent.filter((s) => s.grade !== undefined);
  const grades = graded.map((s) => s.grade as number);
  const avg = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0;
  return {
    total: subs.length,
    sent: sent.length,
    late: subs.filter((s) => s.status === 'late').length,
    missing: subs.filter((s) => s.status === 'missing').length,
    graded: graded.length,
    toGrade: sent.length - graded.length,
    avg: Math.round(avg * 10) / 10,
    max: grades.length ? Math.max(...grades) : 0,
    min: grades.length ? Math.min(...grades) : 0,
    approved: grades.filter((g) => g >= 11).length,
  };
}

