/* Horario semanal del profesor en todos sus colegios (ejemplo hasta que lo registre él). El de 3.º A es el mismo que ven sus estudiantes. */
import { CALENDARIO_2026, addDays, now, teachingWeeks } from '../aula/calendar';
import { misAulas } from './aulas';
import type { AulaProf } from './aulas';

/** Sección → [día (0 = lunes), empieza, termina, lugar]. */
const SEMANA: Record<string, [number, string, string, string][]> = {
  'mazo-s1-A': [[0, '7:45', '9:15', 'Aula 102'], [3, '10:20', '11:05', 'Laboratorio']], 'mazo-s2-A': [[1, '7:45', '9:15', 'Aula 201'], [4, '10:20', '11:05', 'Laboratorio']], 'mazo-s2-B': [[1, '10:20', '11:50', 'Aula 202']],
  'mazo-s3-A': [[0, '10:20', '11:05', 'Aula 302'], [2, '7:45', '9:15', 'Aula 302'], [3, '11:50', '12:35', 'Laboratorio']], 'mazo-s4-A': [[2, '10:20', '11:50', 'Aula 401']], 'mazo-s5-A': [[3, '7:45', '9:15', 'Aula 501'], [4, '7:45', '9:15', 'Aula 501']],
  'sanmartin-s3-A': [[0, '14:15', '15:45', 'Aula 201'], [2, '14:15', '15:45', 'Aula 201']], 'sanmartin-s4-B': [[1, '14:15', '15:45', 'Aula 305']],
};
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
export interface ClaseProf { aula: AulaProf; ini: Date; fin: Date; lugar: string }
export const dia0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const LUNES = teachingWeeks(CALENDARIO_2026);
/** Número de semana lectiva (0 si ese día no hay clases por vacaciones). El sábado y el domingo cuentan con la semana que termina. */
export const semanaDe = (d: Date) => LUNES.findIndex((l) => l <= dia0(d) && dia0(d) < addDays(l, 7)) + 1;
const a = (d: Date, hhmm: string) => { const [h, m] = hhmm.split(':').map(Number), x = dia0(d); x.setHours(h, m); return x; };

export function clasesDel(d: Date, colegio = ''): ClaseProf[] {
  if (!semanaDe(d)) return [];
  return misAulas().filter((x) => !colegio || x.sede.id === colegio)
    .flatMap((aula) => (SEMANA[aula.id] ?? []).filter((s) => s[0] === d.getDay() - 1).map((s) => ({ aula, ini: a(d, s[1]), fin: a(d, s[2]), lugar: s[3] })))
    .sort((x, y) => x.ini.getTime() - y.ini.getTime());
}
/** La clase de ahora o la que sigue. */
export function siguiente(colegio = ''): ClaseProf | undefined {
  const t = now();
  for (let k = 0; k < 45; k++) { const c = clasesDel(addDays(dia0(t), k), colegio).find((x) => x.fin > t); if (c) return c; }
  return undefined;
}
export const reloj = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
export const enDias = (d: Date) => Math.round((dia0(d).getTime() - dia0(now()).getTime()) / 86400000);
