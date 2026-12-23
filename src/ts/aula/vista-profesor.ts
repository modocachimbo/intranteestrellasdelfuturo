/* Aula virtual en la intranet del profesor: cabecera baja, los bimestres (o módulos) arriba y sus semanas (o temas) debajo, que se abren y se cierran.
   Usa los mismos datos, ids y acciones que el aula de los colegios (render.ts); solo cambia cómo se ve. */
import { ico } from '../core/icons';
import { ES_PROFESOR } from '../core/intranet';
import { misAulas } from '../profesor/aulas';
import { TYPES } from './catalog';
import { FORMATOS, formatoDeActividad, hoja } from './formatos';
import { rangeShort } from './calendar';
import { corte, cuantas, forma, nombreDe, parte, unidades } from './estructura';
import { bienvenida, portada } from './portada';
import { COURSE_TABS, STATE_LABEL, activity, esc } from './render';
import { nombreTipo } from './examen/config';
import type { WeekState } from './render';
import type { Activity, Adjunto, Course, Unit, Week } from './types';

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
    <nav class="pa-tabs" aria-label="Secciones del aula">${COURSE_TABS.filter((t) => t[0] !== 'banco').map(([id, label, icon]) => `<a href="#${id}"${tab === id ? ' aria-current="page"' : ''}>${ico(icon, 'ico-sm')}<span>${label}</span>${id === 'calificaciones' && porRevisar ? `<em>${porRevisar}</em>` : ''}</a>`).join('')}</nav>
    <div class="links-row" id="links-row"></div>
  </header>`;
}

export interface Pendiente { a: Activity; n: number }
interface Datos { course: Course; actual: Week; view: string; vistaActual: string; estado: (w: Week) => WeekState; pendientes: Pendiente[];
  /** Lo que se ve en cada semana y cuáles están abiertas. */
  acts: (w: Week) => Activity[]; abiertas: Set<string>; est: boolean;
  /** Imagen de la portada, si el profesor puso la suya. */
  imagen?: Adjunto }

const grupo = (titulo: string, xs: Activity[]) => (xs.length ? `<div class="po-g"><h3>${titulo}<small>${xs.length}</small></h3><ul class="acts-list">${xs.map((a) => activity(a).replace('<span class="stat">', `<span class="stat${/por calificar/.test(a.stat ?? '') ? ' ojo' : ''}">`)).join('')}</ul></div>` : '');

const esMaterial = (a: Activity) => a.type === 'live' || TYPES[a.type].group === 'res';
const partes = (acts: Activity[]) => grupo('Clase y materiales', acts.filter(esMaterial)) + grupo('Actividades', acts.filter((a) => !esMaterial(a)));
const agregar = (w: Week) => `<button class="btn btn-primary pa-mas add-act" type="button" data-week="${w.id}">${ico('plus', 'ico-sm')}Agregar</button>`;
const mini = (attr: string, icono: string, t: string, no = false) => `<button class="icon-btn edit-only" type="button" ${attr} aria-label="${esc(t)}" title="${esc(t)}"${no ? ' disabled' : ''}>${ico(icono, 'ico-sm')}</button>`;

/** El curso: se elige un bimestre o módulo arriba y debajo quedan sus semanas o temas. */
export function curso(d: Datos): string {
  const { periods, intro } = d.course, us = unidades(d.course), porBimestre = forma.corte === 'bimestre', pend = new Set(d.est ? [] : d.pendientes.map((x) => x.a.id));
  const todas = us.flatMap((u) => u.weeks), conFecha = forma.parte === 'semana';
  const boton = (id: string, t: string, sub: string) => `<button type="button" data-view="${id}" aria-pressed="${d.view === id}" title="${esc(sub)}"${id === d.vistaActual ? ' class="actual"' : ''}><b>${esc(t)}</b><small>${esc(sub)}</small></button>`;
  const fila = (w: Week) => {
    const acts = d.acts(w), st = d.estado(w), n = acts.filter((a) => pend.has(a.id)).length, i = todas.indexOf(w), ahora = conFecha && w.number > 0 && st !== 'future' && st !== 'past';
    return `<details class="li-sem" id="${w.id}" data-semana="${w.id}" data-abre="${w.id}"${d.abiertas.has(w.id) ? ' open' : ''}><summary><b>${w.number}</b><span class="t">${esc(w.title)}${conFecha || !w.number ? `<small>${w.number ? `${nombreDe(w)} · ${rangeShort(w.start, w.end)}` : 'Todo el año'}</small>` : ''}</span>
        ${ahora ? `<span class="tag tag-${st}">${STATE_LABEL[st]}</span>` : ''}${n ? `<em>${n} por calificar</em>` : ''}<span class="cu">${acts.length ? `${acts.length} ${acts.length === 1 ? 'elemento' : 'elementos'}` : 'Sin contenido'}</span>
        ${d.est ? '' : `<span class="li-ed">${mini(`data-cambia-tema="${w.id}"`, 'edit', `Cambiar ${nombreDe(w)}`)}${w.number ? mini(`data-sube="${w.id}"`, 'chevron', `Subir: ${w.title}`, i === 0) + mini(`data-baja="${w.id}"`, 'chevron', `Bajar: ${w.title}`, i === todas.length - 1) : ''}</span>`}${ico('chevron')}</summary>
      <div class="pa-semana">${acts.length ? partes(acts) : `<p class="li-nada">${d.est ? 'Tu docente todavía no publica nada aquí.' : 'Todavía no hay nada aquí. Agrega tu primera ficha, video o tarea.'}</p>`}
        ${d.est ? '' : `<div class="li-pie">${agregar(w)}</div>`}</div></details>`;
  };
  const p = periods.find((x) => x.id === d.view), u = us.find((x) => x.id === d.view), mostradas = p ? p.units.flatMap((x) => x.weeks) : u ? u.weeks : [intro];
  const cortes = porBimestre ? periods.map((x) => boton(x.id, x.name, conFecha ? rangeShort(x.start, x.end) : cuantas(x.units.flatMap((y) => y.weeks).length))) : us.map((x, i) => boton(x.id, `${corte().uno} ${i + 1}`, x.name));
  const nuevoTema = (x: Unit) => (d.est || conFecha ? '' : `<button class="li-mas edit-only" type="button" data-nuevo-tema="${x.id}">${ico('plus', 'ico-sm')}${parte().nuevo}</button>`);
  const nuevoCorte = d.est ? '' : `<button class="li-mas edit-only" type="button" data-nuevo-corte>${ico('plus', 'ico-sm')}${corte().nuevo}</button>`;
  const cerrada = mostradas.some((w) => !d.abiertas.has(w.id)), enVista = mostradas.includes(d.actual);
  const titulo = (x: Unit) => `<h2${p ? ` id="${x.id}"` : ''}>${esc(x.name)}${d.est ? '' : mini(`data-cambia-corte="${x.id}"`, 'edit', `Cambiar: ${x.name}`)}<small>${cuantas(x.weeks.length)}</small></h2>`;
  const primera = u ?? p?.units[0];   // el bimestre ya se lee en su botón: aquí va directo la unidad
  const cabeza = p || u ? `<header class="li-barra">${primera ? titulo(primera) : '<h2></h2>'}
      ${d.actual.number && conFecha && (!enVista || mostradas.indexOf(d.actual) > 2) ? `<button class="btn btn-ghost" type="button" id="go-now">Ir a la semana ${d.actual.number}</button>` : ''}
      ${mostradas.length > 1 ? `<button class="btn btn-ghost" type="button" data-lista-todo="${cerrada ? 'abrir' : 'cerrar'}">${cerrada ? 'Abrir todo' : 'Cerrar todo'}</button>` : ''}
      ${d.est ? '' : `${p ? `<button class="btn btn-ghost edit-only" type="button" data-cambia-corte="${p.id}">${ico('edit', 'ico-sm')}Nombre del bimestre</button>` : ''}<button class="btn btn-ghost edit-only" type="button" id="organizar">${ico('gear', 'ico-sm')}Organizar</button>`}</header>` : '';
  const cuerpo = p ? p.units.map((x, i) => `${i ? `<header class="li-barra">${titulo(x)}</header>` : ''}${x.weeks.map(fila).join('')}${nuevoTema(x)}`).join('') + nuevoCorte
    : u ? (u.weeks.length ? u.weeks.map(fila).join('') : '<p class="li-nada">Todavía no tiene nada.</p>') + nuevoTema(u) + nuevoCorte : portada(d.course, d.acts(intro), d.est, d.imagen, partes(d.acts(intro).filter((a) => a.id !== bienvenida(d.acts(intro))?.id)) + (d.est ? '' : `<div class="li-pie">${agregar(intro)}</div>`));
  return `<div class="pa-lista g-${color}"><nav class="pa-cortes${porBimestre ? '' : ' muchos'}" aria-label="Partes del curso">${boton('s0', 'Inicio', 'Presentación')}${cortes.join('')}</nav>
    <main class="li-cuerpo" id="aula-content">${cabeza}${cuerpo}</main></div>`;
}

const icono = (a: Activity) => { const f = formatoDeActividad(a); return f ? `<span class="ic con-fm">${hoja(f)}</span>` : `<span class="ic">${ico(TYPES[a.type].icon)}</span>`; };
/** Dentro de un recurso o actividad: arriba el camino de regreso y debajo, en dos columnas, lo demás de la semana. */
export function dentro(w: Week, acts: Activity[], abierta: Activity, html: string): string {
  const i = acts.findIndex((a) => a.id === abierta.id);
  return `<main class="pa-dentro g-${color}"><a class="ind-v" href="#${w.number ? w.id : 'semana0'}">${ico('arrow', 'ico-sm')}${w.number ? `<b>${nombreDe(w)}</b>` : ''}${esc(w.title)}</a>
    ${html}
    ${acts.length > 1 ? `<nav class="pa-otros" aria-labelledby="otros-t"><h2 id="otros-t">${w.number ? `Todo ${{ semana: 'de esta semana', tema: 'de este tema', clase: 'de esta clase' }[forma.parte]}` : 'Todo de la presentación'}</h2>
      <ol>${acts.map((a, k) => `<li><a href="#a-${a.id}" class="cat-${TYPES[a.type].cat}${a.hidden ? ' oculta' : ''}"${k === i ? ' aria-current="page"' : ''}>${icono(a)}<span class="t">${esc(a.name)}<small>${FORMATOS[formatoDeActividad(a)!]?.nombre ?? nombreTipo(a)}</small></span>${k === i ? '<em>Estás aquí</em>' : k === i + 1 ? '<em class="sigue">Sigue</em>' : ''}</a></li>`).join('')}</ol></nav>` : ''}</main>`;
}
