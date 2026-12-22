/* Aula virtual en la intranet del profesor: cabecera baja, bimestres y semanas siempre a la mano y una sola semana a la vista.
   Usa los mismos datos, ids y acciones que el aula de los colegios (render.ts); solo cambia cómo se ve. */
import { ico } from '../core/icons';
import { ES_PROFESOR } from '../core/intranet';
import { misAulas } from '../profesor/aulas';
import { TYPES } from './catalog';
import { rangeShort } from './calendar';
import { COURSE_TABS, STATE_LABEL, activity, esc } from './render';
import type { WeekState } from './render';
import type { Activity, Course, Week } from './types';

const CORTO: Record<string, string> = { banco: 'Preguntas' };
const seccion = ES_PROFESOR ? misAulas().find((a) => a.lista) : undefined;
export const color = seccion?.g ?? 'lima';
export const corto = (c: Course) => seccion?.corto ?? `${parseInt(c.grade, 10) || ''}${c.section}`;

export function cabecera(c: Course, tab: string, porRevisar: number, modo: string): string {
  return `<header class="pa-cab g-${color}"><div class="pa-fila">
      <a class="pa-volver" href="aula-virtual.html" aria-label="Volver a Aula virtual" title="Volver a Aula virtual">${ico('arrow')}</a>
      <span class="pa-sec" aria-hidden="true">${esc(corto(c))}</span>
      <div class="pa-tit"><h1>${esc(c.name)} ${esc(c.grade)} ${esc(c.section)}</h1><p>${esc(c.campus)} · ${c.students} estudiantes · ${esc(modo)}</p></div>
      <button class="icon-btn pa-boton" type="button" id="ver-estudiante" aria-label="Ver como estudiante" title="Ver como estudiante">${ico('eye')}</button>
      <button class="icon-btn pa-boton pa-usar" type="button" id="share-open" aria-label="Usar en otras secciones" title="Usar en otras secciones">${ico('copy')}</button>
      <button class="icon-btn pa-boton" type="button" id="clases-abrir" aria-label="Ajustes del aula" title="Ajustes del aula">${ico('gear')}</button>
      <button class="edit-switch" type="button" role="switch" aria-checked="false" id="edit-switch"><span class="knob"></span>Editar</button>
    </div>
    <nav class="pa-tabs" aria-label="Secciones del aula">${COURSE_TABS.map(([id, label, icon]) => `<a href="#${id}"${tab === id ? ' aria-current="page"' : ''}>${ico(icon, 'ico-sm')}<span>${CORTO[id] ?? label}</span>${id === 'calificaciones' && porRevisar ? `<em>${porRevisar}</em>` : ''}</a>`).join('')}</nav>
    <div class="links-row" id="links-row"></div>
  </header>`;
}

export interface Pendiente { a: Activity; n: number }
interface Datos { course: Course; sel: Week; actual: Week; view: string; periodo: string; estado: (w: Week) => WeekState; prev: Week | null; next: Week | null; pendientes: Pendiente[];
  /** Vista del estudiante: lo que se ve en la semana elegida. */
  est?: Activity[] }

const num = (w: Week) => (w.number === 0 ? 'Semana 0' : `Semana ${w.number}`);

/** Bimestres arriba y, debajo, las semanas del bimestre elegido con su tema. */
function semanas(d: Datos): string {
  const conPendientes = new Set(d.est ? [] : d.pendientes.map((x) => x.a.id));
  const item = (w: Week) => {
    const st = d.estado(w), n = w.activities.filter((a) => conPendientes.has(a.id)).length;
    return `<li><a href="#${w.id}" class="st-${st}"${w === d.sel ? ' aria-current="true"' : ''}><b>${w.number}</b><span>${esc(w.title)}</span>${w === d.actual && st === 'now' ? '<i title="Esta semana"></i>' : ''}${n ? `<em title="${n} por calificar">${n}</em>` : ''}</a></li>`;
  };
  const boton = (id: string, t: string, nombre: string) => `<button type="button" data-view="${id}" aria-pressed="${d.view === id}" aria-label="${esc(nombre)}" title="${esc(nombre)}"${id === d.periodo ? ' class="actual"' : ''}>${t}</button>`;
  const p = d.course.periods.find((x) => x.id === d.view);
  const hoy = d.sel === d.actual ? '' : `<button class="pa-hoy" type="button" id="go-now" title="Ir a la semana ${d.actual.number}">Hoy</button>`;
  return `<nav class="pa-sem" aria-label="Bimestres y semanas">
    <div class="pa-bim" role="group" aria-label="Bimestre">${boton('s0', '0', 'Semana 0 · Presentación')}${d.course.periods.map((x) => boton(x.id, x.name.split(' ')[0], `${x.name} · ${rangeShort(x.start, x.end)}`)).join('')}</div>
    ${p ? `<p class="pa-bim-t"><b>${esc(p.name)}</b> ${rangeShort(p.start, p.end)}${hoy}</p>${p.units.map((u) => `<h2 id="${u.id}">${esc(u.name)}</h2><ol>${u.weeks.map(item).join('')}</ol>`).join('')}`
      : `<p class="pa-bim-t"><b>Presentación</b> todo el año${hoy}</p><ol>${item(d.course.intro)}</ol>`}
  </nav>`;
}

const grupo = (titulo: string, xs: Activity[]) => (xs.length ? `<h3>${titulo}<small>${xs.length}</small></h3><ul class="acts-list">${xs.map((a) => activity(a).replace('<span class="stat">', `<span class="stat${/por calificar/.test(a.stat ?? '') ? ' ojo' : ''}">`)).join('')}</ul>` : '');

function semana(d: Datos): string {
  const w = d.sel, st = d.estado(w), acts = d.est ?? w.activities;
  const esMaterial = (a: Activity) => a.type === 'live' || TYPES[a.type].group === 'res';
  const flecha = (x: Week | null, dir: 'prev' | 'next') => (x ? `<a class="${dir}" href="#${x.id}" aria-label="${dir === 'prev' ? 'Semana anterior' : 'Semana siguiente'}: ${esc(x.title)}" title="${num(x)} · ${esc(x.title)}">${ico('arrow')}</a>` : `<span class="${dir}">${ico('arrow')}</span>`);
  return `<section class="pa-semana" id="${w.id}" aria-labelledby="${w.id}-t">
    <header><div><p>${w.number === 0 ? 'Semana 0 · todo el año' : `${num(w)} · ${rangeShort(w.start, w.end)}`}${w.number ? `<span class="tag tag-${st}">${STATE_LABEL[st]}</span>` : ''}</p><h2 id="${w.id}-t">${esc(w.title)}</h2></div>
      ${d.est ? '' : `<button class="icon-btn pa-boton edit-only" type="button" data-cambia-tema="${w.id}" aria-label="Cambiar el tema de la semana" title="Cambiar tema">${ico('edit')}</button>`}
      <span class="pa-flechas">${flecha(d.prev, 'prev')}${flecha(d.next, 'next')}</span>
      ${d.est ? '' : `<button class="btn btn-primary pa-mas add-act" type="button" data-week="${w.id}">${ico('plus', 'ico-sm')}Agregar</button>`}</header>
    ${acts.length ? grupo('Clase y materiales', acts.filter(esMaterial)) + grupo('Actividades', acts.filter((a) => !esMaterial(a)))
      : `<div class="pa-vacia">${ico('folder')}<p><b>Esta semana está vacía.</b> ${d.est ? 'Tu docente todavía no publica nada aquí.' : 'Agrega tu primera ficha, video o tarea.'}</p></div>`}
  </section>`;
}

export const cuerpo = (d: Datos): string => `<div class="pa-cuerpo">${semanas(d)}<main class="pa-main" id="aula-content">${semana(d)}</main></div>`;
