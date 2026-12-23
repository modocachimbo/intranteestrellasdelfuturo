/* Las notas de un bimestre: qué actividades cuentan y cuánto lleva cada estudiante. Lo usan Calificaciones, Informes y el archivo que se exporta. */
import { ES_PROFESOR } from '../core/intranet';
import { TYPES } from './catalog';
import { submissionsFor } from './data/students';
import { getReview } from './reviews';
import type { Activity, Period, Submission, Week } from './types';

export interface GradeCol { a: Activity; week: Week; comp: string }
export function gradedColumns(p: Period, now: Date): GradeCol[] {
  const cols: GradeCol[] = [];
  for (const u of p.units) for (const w of u.weeks) for (const a of w.activities) {
    if (!TYPES[a.type].graded || !a.competency || a.hidden) continue;
    const end = a.due ?? a.close;
    if (end && (end < now || (ES_PROFESOR && submissionsFor(a, now).some((s) => s.grade !== undefined)))) cols.push({ a, week: w, comp: a.competency });
  }
  return cols;
}
/** Entregas con la nota que puso el docente. Un borrador o una tarea devuelta todavía no cuenta en la intranet del profesor. */
export const conNotas = (a: Activity, now: Date): Submission[] => submissionsFor({ ...a, due: a.due ?? a.close }, now).map((x) => {
  const r = getReview(a.id, x.student.id);
  return r ? { ...x, grade: ES_PROFESOR && r.state !== 'graded' ? undefined : r.grade ?? undefined } : x;
});
/** Lo que vale para el promedio: la nota, o 0 si no entregó. Lo que falta calificar no cuenta. */
export const vale = (s: Submission): number | undefined => s.grade ?? (s.status === 'missing' ? 0 : undefined);
export const promedio = (xs: (number | undefined)[]): number | undefined => { const v = xs.filter((x): x is number => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined; };
