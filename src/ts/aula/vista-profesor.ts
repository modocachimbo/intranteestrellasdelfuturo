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

const seccion = ES_PROFESOR ? misAulas().find((a) => a.lista) : undefined;
export const color = seccion?.g ?? 'lima';
export const corto = (c: Course) => seccion?.corto ?? `${parseInt(c.grade, 10) || ''}${c.section}`;

export function cabecera(c: Course, tab: string, porRevisar: number, modo: string, orden?: Orden): string {
  return `<header class="pa-cab g-${color}"><div class="pa-fila">
      <a class="pa-volver" href="aula-virtual.html" aria-label="Volver a Aula virtual" title="Volver a Aula virtual">${ico('arrow')}</a>
      <span class="pa-sec" aria-hidden="true">${esc(corto(c))}</span>
      <div class="pa-tit"><h1>${esc(c.name)} ${esc(c.grade)} ${esc(c.section)}</h1><p>${esc(c.campus)} · ${c.students} estudiantes · ${esc(modo)}</p></div>
      <button class="icon-btn pa-boton" type="button" id="ver-estudiante" aria-label="Ver como estudiante" title="Ver como estudiante">${ico('eye')}</button>
      <button class="icon-btn pa-boton pa-usar" type="button" id="share-open" aria-label="Usar en otras secciones" title="Usar en otras secciones">${ico('copy')}</button>
      <button class="icon-btn pa-boton" type="button" id="clases-abrir" aria-label="Ajustes del aula" title="Ajustes del aula">${ico('gear')}</button>
      <button class="edit-switch" type="button" role="switch" aria-checked="false" id="edit-switch"><span class="knob"></span>Editar</button>
    </div>
    <nav class="pa-tabs" aria-label="Secciones del aula">${COURSE_TABS.filter((t) => t[0] !== 'banco').map(([id, label, icon]) => `<a href="#${id}"${tab === id ? ' aria-current="page"' : ''}>${ico(icon, 'ico-sm')}<span>${label}</span>${id === 'calificaciones' && porRevisar ? `<em>${porRevisar}</em>` : ''}</a>`).join('')}${orden ? botones(orden) : ''}</nav>
    <div class="links-row" id="links-row"></div>
  </header>`;
}

/** Cómo se ordena el curso: una semana a la vista, o todo el año en una lista. */
export type Orden = 'semanas' | 'lista';
const botones = (o: Orden) => `<div class="pa-orden" role="group" aria-label="Vista del curso">${([['semanas', 'grid', 'Semanas'], ['lista', 'timeline', 'Lista']] as const).map(([id, i, t]) => `<button type="button" data-orden="${id}" aria-pressed="${id === o}" title="Ver el curso por ${t.toLowerCase()}">${ico(i, 'ico-sm')}<span>${t}</span></button>`).join('')}</div>`;

export interface Pendiente { a: Activity; n: number }
interface Datos { course: Course; sel: Week; actual: Week; view: string; periodo: string; estado: (w: Week) => WeekState; prev: Week | null; next: Week | null; pendientes: Pendiente[];
  /** Vista del estudiante: lo que se ve en la semana elegida. */
  est?: Activity[];
  /** Vista de lista: lo que se ve en cada semana y cuáles están abiertas. */
  acts?: (w: Week) => Activity[]; abiertas?: Set<string> }

const num = (w: Week) => (w.number === 0 ? 'Semana 0' : `Semana ${w.number}`);

const filaSemana = (d: Pick<Datos, 'estado' | 'actual'>, w: Week, sel: boolean, n = 0) => {
  const st = d.estado(w);
  return `<li><a href="#${w.id}" class="st-${st}"${sel ? ' aria-current="true"' : ''}><b>${w.number}</b><span>${esc(w.title)}</span>${w === d.actual && st === 'now' ? '<i title="Esta semana"></i>' : ''}${n ? `<em title="${n} por calificar">${n}</em>` : ''}</a></li>`;
};

/** Bimestres arriba y, debajo, las semanas del bimestre elegido con su tema. */
function semanas(d: Datos): string {
  const conPendientes = new Set(d.est ? [] : d.pendientes.map((x) => x.a.id));
  const item = (w: Week) => filaSemana(d, w, w === d.sel, w.activities.filter((a) => conPendientes.has(a.id)).length);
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

const esMaterial = (a: Activity) => a.type === 'live' || TYPES[a.type].group === 'res';
const partes = (acts: Activity[]) => grupo('Clase y materiales', acts.filter(esMaterial)) + grupo('Actividades', acts.filter((a) => !esMaterial(a)));
const agregar = (w: Week) => `<button class="btn btn-primary pa-mas add-act" type="button" data-week="${w.id}">${ico('plus', 'ico-sm')}Agregar</button>`;

function semana(d: Datos): string {
  const w = d.sel, st = d.estado(w), acts = d.est ?? w.activities;
  const flecha = (x: Week | null, dir: 'prev' | 'next') => (x ? `<a class="${dir}" href="#${x.id}" aria-label="${dir === 'prev' ? 'Semana anterior' : 'Semana siguiente'}: ${esc(x.title)}" title="${num(x)} · ${esc(x.title)}">${ico('arrow')}</a>` : `<span class="${dir}">${ico('arrow')}</span>`);
  return `<section class="pa-semana" id="${w.id}" data-semana="${w.id}" aria-labelledby="${w.id}-t">
    <header><div><p>${w.number === 0 ? 'Semana 0 · todo el año' : `${num(w)} · ${rangeShort(w.start, w.end)}`}${w.number ? `<span class="tag tag-${st}">${STATE_LABEL[st]}</span>` : ''}</p><h2 id="${w.id}-t">${esc(w.title)}</h2></div>
      ${d.est ? '' : `<button class="icon-btn pa-boton edit-only" type="button" data-cambia-tema="${w.id}" aria-label="Cambiar el tema de la semana" title="Cambiar tema">${ico('edit')}</button>`}
      <span class="pa-flechas">${flecha(d.prev, 'prev')}${flecha(d.next, 'next')}</span>
      ${d.est ? '' : agregar(w)}</header>
    ${acts.length ? partes(acts)
      : `<div class="pa-vacia">${ico('folder')}<p><b>Esta semana está vacía.</b> ${d.est ? 'Tu docente todavía no publica nada aquí.' : 'Agrega tu primera ficha, video o tarea.'}</p></div>`}
  </section>`;
}

export const cuerpo = (d: Datos): string => `<div class="pa-cuerpo">${semanas(d)}<main class="pa-main" id="aula-content">${semana(d)}</main></div>`;

/** Todo el año en una sola lista: bimestre, unidad y semana, que se abren y se cierran. */
export function lista(d: Datos): string {
  const ab = d.abiertas!, pend = new Set(d.est ? [] : d.pendientes.map((x) => x.a.id));
  const fila = (w: Week) => {
    const acts = d.acts!(w), st = d.estado(w), n = acts.filter((a) => pend.has(a.id)).length, abierta = ab.has(w.id);
    return `<details class="li-sem" id="${w.id}" data-semana="${w.id}" data-abre="${w.id}"${abierta ? ' open' : ''}><summary><b>${w.number}</b><span class="t">${esc(w.title)}<small>${w.number ? rangeShort(w.start, w.end) : 'Todo el año'}</small></span>
        ${w.number && st !== 'future' && st !== 'past' ? `<span class="tag tag-${st}">${STATE_LABEL[st]}</span>` : ''}${n ? `<em>${n} por calificar</em>` : ''}<span class="cu">${acts.length ? `${acts.length} ${acts.length === 1 ? 'elemento' : 'elementos'}` : 'Vacía'}</span>${ico('chevron')}</summary>
      <div class="pa-semana">${acts.length ? partes(acts) : `<p class="li-nada">${d.est ? 'Tu docente todavía no publica nada aquí.' : 'Esta semana está vacía.'}</p>`}
        ${d.est ? '' : `<div class="li-pie">${agregar(w)}<button class="btn btn-ghost edit-only" type="button" data-cambia-tema="${w.id}">${ico('edit', 'ico-sm')}Cambiar tema</button></div>`}</div></details>`;
  };
  const algunaCerrada = d.course.periods.some((p) => !ab.has(p.id));
  return `<div class="pa-lista"><div class="li-barra"><h2>Contenido del curso</h2>${d.actual.number ? `<button class="btn btn-ghost" type="button" id="go-now">Ir a la semana ${d.actual.number}</button>` : ''}<button class="btn btn-ghost" type="button" data-lista-todo="${algunaCerrada ? 'abrir' : 'cerrar'}">${algunaCerrada ? 'Abrir los bimestres' : 'Cerrar todo'}</button></div>
    ${fila(d.course.intro)}
    ${d.course.periods.map((p) => { const ws = p.units.flatMap((u) => u.weeks), hechas = ws.filter((w) => d.estado(w) === 'past').length;
    return `<details class="li-bim" id="${p.id}" data-abre="${p.id}"${ab.has(p.id) ? ' open' : ''}><summary><h3>${esc(p.name)}</h3><span class="t">${rangeShort(p.start, p.end)} · ${ws.length} semanas</span>${p.id === d.periodo ? '<span class="tag tag-now">Bimestre actual</span>' : hechas === ws.length ? '<span class="tag tag-past">Terminado</span>' : ''}${ico('chevron')}</summary>
      ${p.units.map((u) => `<h4 id="${u.id}">${esc(u.name)}</h4>${u.weeks.map(fila).join('')}`).join('')}</details>`; }).join('')}</div>`;
}

/** Dentro de un recurso o actividad: a la izquierda queda lo demás de la semana, para pasar de uno a otro sin regresar. */
export function dentro(d: Pick<Datos, 'course' | 'estado' | 'actual'>, w: Week, acts: Activity[], abierta: Activity, html: string): string {
  const u = d.course.periods.flatMap((p) => p.units).find((x) => x.weeks.includes(w));
  return `<div class="pa-cuerpo pa-dentro"><nav class="pa-sem pa-ind" aria-label="Contenido de la semana">
      <a class="ind-v" href="#${w.id}">${ico('arrow', 'ico-sm')}<span><small>${num(w)}</small>${esc(w.title)}</span></a>
      <ul>${acts.map((a) => `<li><a href="#a-${a.id}" class="cat-${TYPES[a.type].cat}${a.hidden ? ' oculta' : ''}"${a.id === abierta.id ? ' aria-current="page"' : ''}>${ico(TYPES[a.type].icon, 'ico-sm')}<span>${esc(a.name)}</span></a></li>`).join('')}</ul>
      ${u ? `<h2>${esc(u.name)}</h2><ol>${u.weeks.filter((x) => x !== w).map((x) => filaSemana(d, x, false)).join('')}</ol>` : ''}</nav>
    <main class="pa-main">${html}</main></div>`;
}
