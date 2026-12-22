/* "Ver como estudiante" (el ojito) en la intranet del profesor: la misma aula, pero como la ve quien estudia.
   Sin lo oculto, sin herramientas de edición y con el estado y la nota de esa persona. No guarda nada. */
import { ico } from '../core/icons';
import { TYPES } from './catalog';
import { fechaHora, relativo } from './calendar';
import { STUDENTS, submissionsFor } from './data/students';
import { esc } from './render';
import { getReview, nivel } from './reviews';
import { corto, color } from './vista-profesor';
import type { Activity, Course, Period, Week } from './types';

export type Estado = 'falta' | 'revision' | 'nota' | 'devuelta' | 'no';
export interface Mia { estado: Estado; nota?: number; comentario?: string }

/** Cómo va esa persona en una actividad calificable. Los borradores del profesor no se muestran. */
export function mia(a: Activity, i: number, now: Date): Mia | null {
  if (!TYPES[a.type].graded || !(a.due ?? a.close)) return null;
  const s = submissionsFor({ ...a, due: a.due ?? a.close }, now)[i], r = getReview(a.id, s.student.id);
  if (r?.state === 'returned') return { estado: 'devuelta', comentario: r.feedback };
  if (r?.state === 'graded' && r.grade !== null) return { estado: 'nota', nota: r.grade, comentario: r.feedback };
  if (!r && s.grade !== undefined) return { estado: 'nota', nota: s.grade, comentario: s.feedback };
  if (s.status === 'missing') return { estado: 'no' };
  if (s.status === 'open') return { estado: now > (a.close ?? a.due)! ? 'no' : 'falta' };
  return { estado: 'revision' };
}
const TEXTO: Record<Exclude<Estado, 'nota'>, string> = { falta: 'Falta entregar', revision: 'Entregada en revisión', devuelta: 'Devuelta para corregir', no: 'Sin entregar' };

/** Actividades de una semana como las ve el estudiante. */
export const visibles = (w: Week, i: number, now: Date): Activity[] => w.activities.filter((a) => !a.hidden).map((a) => {
  const m = mia(a, i, now), abre = !!a.open && a.open > now;
  return { ...a, restriction: m && m.estado !== 'falta' ? undefined : a.restriction, stat: !m || abre ? undefined : m.estado === 'nota' ? `${m.nota} de 20` : TEXTO[m.estado] };
});
/** Lo que todavía puede entregar, primero lo que vence antes. */
export const porEntregar = (ws: Week[], i: number, now: Date): Activity[] => ws.flatMap((w) => w.activities)
  .filter((a) => !a.hidden && !(a.open && a.open > now) && ['falta', 'devuelta'].includes(mia(a, i, now)?.estado ?? ''))
  .sort((a, b) => +(a.due ?? a.close!) - +(b.due ?? b.close!));

export function cabeceraEstudiante(c: Course, tab: string, i: number): string {
  return `<div class="pa-ojo" role="region" aria-label="Vista del estudiante">${ico('eye')}<label for="ojo-quien">Así lo ve</label>
      <select id="ojo-quien">${STUDENTS.map((s, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
      <button type="button" id="ojo-salir">${ico('close', 'ico-sm')}Volver a mi vista</button></div>
  <header class="pa-cab g-${color}"><div class="pa-fila">
      <span class="pa-sec" aria-hidden="true">${esc(corto(c))}</span>
      <div class="pa-tit"><h1>${esc(c.name)} ${esc(c.grade)} ${esc(c.section)}</h1><p>${esc(c.campus)} · ${esc(c.teacher)}</p></div>
    </div>
    <nav class="pa-tabs" aria-label="Secciones del aula">${[['curso', 'Curso', 'grid'], ['mis-notas', 'Mis notas', 'grade']].map(([id, t, icon]) => `<a href="#${id}"${tab === id ? ' aria-current="page"' : ''}>${ico(icon, 'ico-sm')}<span>${t}</span></a>`).join('')}</nav>
  </header>`;
}

export function misNotas(p: Period, i: number, now: Date): string {
  const filas = p.units.flatMap((u) => u.weeks).flatMap((w) => w.activities.filter((a) => !a.hidden).map((a) => ({ w, a, m: mia(a, i, now) }))).filter((x) => x.m && !(x.a.open && x.a.open > now));
  const notas = filas.flatMap((x) => (x.m!.estado === 'nota' ? [x.m!.nota!] : [])), prom = notas.length ? Math.round((notas.reduce((t, n) => t + n, 0) / notas.length) * 10) / 10 : null;
  return `<section class="tab-view"><div class="tab-head"><span class="ico-tile">${ico('grade')}</span><div class="grow"><h2>Mis notas · ${esc(p.name)}</h2><p>${prom === null ? 'Todavía no hay notas publicadas.' : `Promedio de lo ya calificado: ${String(prom).replace('.', ',')} · ${nivel(Math.round(prom)).name}`}</p></div></div>
    <ul class="pa-notas">${filas.map(({ w, a, m }) => `<li><a href="#a-${a.id}"><b class="grade ${m!.nota === undefined ? 'g-x' : nivel(m!.nota).cls}">${m!.nota ?? '–'}</b><span><strong>${esc(a.name)}</strong><small>Semana ${w.number} · ${m!.estado === 'nota' ? esc(m!.comentario || 'Calificada') : TEXTO[m!.estado]}</small></span>${ico('arrow', 'ico-sm')}</a></li>`).join('')}</ul></section>`;
}

/** Página de un examen o actividad interactiva para el estudiante. */
export function examen(a: Activity, i: number, now: Date): string {
  const m = mia(a, i, now), cierra = (a.close ?? a.due)!, abre = a.open ?? cierra, espera = now < abre;
  const lv = m?.nota !== undefined ? nivel(m.nota) : null;
  const cuerpo = lv ? `<div class="st-grade ${lv.cls}"><b>${m!.nota}</b><span>de 20</span></div><div class="st-grade-info"><h2>${lv.name}</h2><p>Ya terminaste esta actividad.</p></div>`
    : espera ? `<div class="st-icon">${ico('clock')}</div><div class="st-grade-info"><h2>Aún no abre</h2><p>Abre el ${fechaHora(abre)}.</p></div>`
      : m?.estado === 'no' ? `<div class="st-icon">${ico('folder')}</div><div class="st-grade-info"><h2>No la rendiste</h2><p>Cerró el ${fechaHora(cierra)}. Conversa con tu docente.</p></div>`
        : `<div class="st-icon">${ico('timer')}</div><div class="st-grade-info"><h2>Cierra ${relativo(cierra, now)}</h2><p>${a.questions ? `${a.questions} preguntas · ${a.minutes} minutos · ${a.attempts === 1 ? 'un intento' : `${a.attempts} intentos`}` : 'Complétala antes de la fecha de cierre.'}</p><button class="btn btn-primary" type="button" data-toast="Es una vista previa: aquí empezaría el estudiante.">Comenzar</button></div>`;
  return `<section class="card st-result${lv ? '' : ' pending'}">${cuerpo}</section>`;
}
