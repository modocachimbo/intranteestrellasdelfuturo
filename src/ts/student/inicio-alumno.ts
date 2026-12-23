/* Inicio del estudiante en la intranet del profesor: qué le toca, su próxima clase y su última nota, en una sola pantalla. */
import { esc } from '../aula/render';
import { addDays, fechaHora, fechaLarga, now as ahora, relativo } from '../aula/calendar';
import { QUIMICA_3A } from '../aula/data/quimica-3a';
import { allWeeks } from '../aula/store';
import type { Week } from '../aula/types';
import { ico } from '../core/icons';
import { db } from '../core/intranet';
import { COMUNICADOS, CURSOS, HORARIO, ME_INDEX, promedio, tareas } from './data';
import type { Tarea } from './data';

export const DIA = 86400000; const CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'], BIM = ['I', 'II', 'III', 'IV'];
export const dia0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const faltan = (d: Date, hoy: Date) => Math.round((dia0(d).getTime() - dia0(hoy).getTime()) / DIA);
export const tono = (n: number) => (n >= 18 ? 'lima' : n >= 14 ? 'verde' : n >= 11 ? 'oro' : 'rojo');
export const coma = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
export const icono = (t: Tarea) => (t.tipo === 'Tarea' ? 'tasks' : t.tipo === 'Actividad interactiva' ? 'puzzle' : 'exam');

interface Clase { ini: Date; fin: Date; semana: Week }
/** Las clases de un día; dos horas seguidas son una sola clase. Fuera de las semanas lectivas no hay. */
export function clasesDe(d: Date): Clase[] {
  const semana = allWeeks(QUIMICA_3A).find((w) => w.number > 0 && dia0(w.start) <= dia0(d) && dia0(d) <= dia0(w.end)), out: Clase[] = [];
  if (!semana) return out;
  for (const h of HORARIO) {
    if (!h.dias[d.getDay() - 1]) continue;
    const [ini, fin] = h.hora.split(' – ').map((x) => { const [hh, mm] = x.split(':').map(Number), y = dia0(d); y.setHours(hh, mm); return y; }), ult = out[out.length - 1];
    if (ult && ult.fin.getTime() === ini.getTime()) ult.fin = fin; else out.push({ ini, fin, semana });
  }
  return out;
}
export const reloj = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const cuando = (d: Date, hoy: Date) => { const n = faltan(d, hoy); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : fechaLarga(d).split(' de ')[0]; };

/** El bimestre más reciente que ya tiene notas. */
export const ultimoConNotas = (now: Date) => CURSOS[0].notas.reduce<number>((m, x, i) => (x !== null && QUIMICA_3A.periods[i].start <= now ? i : m), -1);

function toca(pend: Tarea[], now: Date, familia: boolean, fin: boolean): string {
  const t = pend[0];
  if (!t) return `<section class="ia-toca g-verde libre">${ico('checkc')}<div class="ia-txt"><span class="ia-sello">${fin ? 'Año terminado' : 'Todo al día'}</span><h2>${fin ? '¡Lo lograste!' : 'Nada por entregar'}</h2><p>${fin ? 'Terminaron las clases y no hay entregas pendientes. El aula sigue abierta para repasar.' : 'No hay tareas ni exámenes pendientes. Buen momento para repasar.'}</p>
      <div class="ia-ir"><a class="btn btn-star" href="curso.html">${ico('aula', 'ico-sm')}${familia ? 'Ver el aula' : 'Repasar en el aula'}</a></div></div></section>`;
  const n = t.due ? faltan(t.due, now) : 99, cerrado = !!t.abre && t.abre > now, corrige = t.estado === 'devuelta', color = corrige || n <= 1 ? 'rojo' : n <= 3 ? 'naranja' : 'oro';
  const sello = corrige ? 'Corregir y volver a enviar' : n <= 3 ? (familia ? 'Le toca ahora' : 'Te toca ahora') : 'Lo siguiente por entregar';
  const verbo = familia ? 'Ver la actividad' : corrige ? 'Corregir ahora' : cerrado ? 'Ver indicaciones' : t.tipo === 'Tarea' ? 'Hacer la tarea' : t.tipo === 'Actividad interactiva' ? 'Empezar' : 'Rendir ahora';
  return `<section class="ia-toca g-${color}">${ico(icono(t))}<div class="ia-txt"><span class="ia-sello">${sello}</span><h2>${esc(t.name)}</h2>
      <p>${esc(t.tipo)} · Semana ${t.semana}${t.due ? ` · ${cerrado ? `abre ${fechaHora(t.abre!)}` : `vence ${fechaHora(t.due)}`}` : ''}</p>
      <div class="ia-ir"><a class="btn btn-star" href="${t.href}">${ico(cerrado || familia ? 'eye' : 'edit', 'ico-sm')}${verbo}</a>${pend.length > 1 ? `<a class="btn btn-ghost" href="#tareas">${pend.length - 1} más por entregar</a>` : ''}</div></div>
    ${t.due && n >= 0 ? `<div class="ia-falta"><b>${n === 0 ? 'Hoy' : n}</b><span>${n === 0 ? 'vence' : n === 1 ? 'día' : 'días'}</span></div>` : ''}</section>`;
}

function clase(now: Date, familia: boolean): string {
  let c: Clase | undefined;
  for (let k = 0; k < 45 && !c; k++) c = clasesDe(addDays(dia0(now), k)).find((x) => x.fin > now);
  if (!c) return `<section class="ia-clase g-cielo"><span class="ia-sello">Próxima clase</span><h2>Vacaciones</h2><p>Aquí saldrá la primera clase cuando empiece el nuevo año.</p><a class="btn btn-ghost" href="#horario">${ico('clock', 'ico-sm')}Ver horario</a></section>`;
  const ya = c.ini <= now;
  return `<section class="ia-clase g-${ya ? 'lima' : 'cielo'}"><span class="ia-sello">${ya ? 'En clase ahora' : 'Próxima clase'}</span><h2>${cuando(c.ini, now)} <em>${reloj(c.ini)}</em></h2>
    <p><b>${esc(c.semana.title)}</b>Hasta las ${reloj(c.fin)} · ${ya ? 'ya empezó' : relativo(c.ini, now)}</p><a class="btn btn-ghost" href="curso.html#${c.semana.id}">${ico('book', 'ico-sm')}${familia ? 'Ver el tema' : 'Repasar el tema'}</a></section>`;
}

function semana(ts: Tarea[], now: Date): string {
  const finde = [0, 6].includes(now.getDay()), base = addDays(dia0(now), finde ? (now.getDay() === 6 ? 2 : 1) : 1 - now.getDay());
  return `<section class="ia-sem" aria-label="${finde ? 'La próxima semana' : 'Esta semana'}">${CORTO.map((nombre, i) => {
    const d = addDays(base, i), n = faltan(d, now), cl = clasesDe(d), v = ts.filter((t) => t.due && faltan(t.due, d) === 0 && (t.estado === 'pendiente' || t.estado === 'devuelta'));
    return `<div class="${n === 0 ? 'es-hoy' : n < 0 ? 'fue' : ''}"><b>${nombre} <i>${d.getDate()}</i></b><p>${cl.map((c) => `<span class="g-cielo">${ico('clock', 'ico-sm')}Clase ${reloj(c.ini)}</span>`).join('')}${v.map((t) => `<a class="g-naranja" href="${t.href}" title="${esc(t.name)}">${ico(icono(t), 'ico-sm')}Vence ${t.tipo === 'Tarea' ? 'tarea' : t.tipo === 'Actividad interactiva' ? 'actividad' : 'examen'}</a>`).join('')}${cl.length || v.length ? '' : '<small>Libre</small>'}</p></div>`;
  }).join('')}</section>`;
}

export function inicioAlumno(nombre: string, seccion: string, familia: string, arriba: string): string {
  const now = ahora(), ts = tareas(), fecha = fechaLarga(now), fam = !!familia;
  const pend = ts.filter((t) => (t.estado === 'pendiente' && !(t.abre && faltan(t.abre, now) > 30)) || t.estado === 'devuelta').sort((a, b) => Number(b.estado === 'devuelta') - Number(a.estado === 'devuelta') || (a.due?.getTime() ?? 0) - (b.due?.getTime() ?? 0));
  const notas = ts.filter((t) => t.estado === 'calificada' && t.nota !== undefined).sort((a, b) => (b.puesta?.getTime() ?? 0) - (a.puesta?.getTime() ?? 0)), ult = notas[0];
  const lectivas = allWeeks(QUIMICA_3A).filter((w) => w.number > 0), act = lectivas.find((w) => dia0(w.start) <= dia0(now) && dia0(now) < addDays(dia0(w.end), 3)), fin = dia0(now) > dia0(lectivas[lectivas.length - 1].end);
  const mias = CURSOS[0].notas, k = ultimoConNotas(now), prom = promedio(mias.slice(k, k + 1)), aviso = COMUNICADOS.find((c) => c.nuevo) ?? COMUNICADOS[0];
  const anillo = (n: number) => `<div class="ia-aro g-${tono(n)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" pathLength="100" style="stroke-dasharray:${n * 5} 100"/></svg><b>${n}</b></div>`;

  return `<main class="content stu ia">${arriba}
    <header class="ia-hola"><h1>¡Hola, <em>${esc(nombre)}</em>!</h1><p>${fecha[0].toUpperCase()}${fecha.slice(1)}${act ? ` · Semana ${act.number}` : ''}</p><span>${esc(seccion)}</span></header>
    ${ME_INDEX < 0 ? `<section class="card card-pad"><h2>Tu aula todavía no está abierta</h2><p class="muted">Aquí verás tus clases, tareas y notas cuando el profesor la publique.</p></section>` : `
    <div class="ia-a">${toca(pend, now, fam, fin)}${clase(now, fam)}</div>
    ${fin ? '' : semana(ts, now)}
    <div class="ia-b">
      <section class="card ia-c"><header><h2>Última nota</h2><a href="#notas">Ver todas</a></header>
        ${ult ? `<div class="ia-ult">${anillo(ult.nota!)}<div><b>${esc(ult.name)}</b><p>${ult.comentario ? `«${esc(ult.comentario)}»` : `${esc(ult.tipo)} · Semana ${ult.semana}`}</p><a class="btn btn-ghost" href="${ult.href}">${ico('eye', 'ico-sm')}${fam ? 'Ver sus respuestas' : 'Ver mis respuestas'}</a></div></div>` : '<p class="ia-nada">Aún no hay notas publicadas.</p>'}</section>
      <section class="card ia-c"><header><h2>${k < 0 ? 'Bimestre' : `${BIM[k]} Bimestre`}</h2><span>Promedio</span></header>
        ${prom === null ? '<p class="ia-nada">El promedio saldrá con la primera nota.</p>' : `<div class="ia-prom g-${tono(prom)}"><b>${coma(prom)}</b><i><u style="width:${prom * 5}%"></u></i></div>`}
        ${notas.length > 1 ? `<p class="ia-ants">Antes de la última</p><ul>${notas.slice(1, 6).map((t) => `<li><a class="g-${tono(t.nota!)}" href="${t.href}" title="${esc(t.name)}" aria-label="${esc(t.name)}: ${t.nota}">${t.nota}</a></li>`).join('')}</ul>` : ''}</section>
      <section class="card ia-c ia-com"><header><h2>Comunicado</h2><a href="#comunicados">Ver todos</a></header>
        <a href="#comunicados">${ico('megaphone')}<span><b>${esc(aviso.t)}</b><small>${esc(aviso.when)}${aviso.nuevo && !db.getItem('com-visto') ? ' · <i>Nuevo</i>' : ''}</small></span></a><p>${esc(aviso.body)}</p></section>
    </div>`}
  </main>`;
}
