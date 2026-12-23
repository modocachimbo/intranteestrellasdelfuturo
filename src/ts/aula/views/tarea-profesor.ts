/* Una tarea como la maneja el profesor: qué falta calificar, la lista del aula por grupos y las notas rápidas. */
import { ico } from '../../core/icons';
import { fechaHora, relativo } from '../calendar';
import { STUDENTS, initials, shortName, submissionsFor, summary } from '../data/students';
import { conEcuaciones } from '../ecuaciones/motor';
import { aro } from '../examen/resultado';
import { esc } from '../render';
import { getReview } from '../reviews';
import type { Activity, Submission } from '../types';
import { adjuntosDe } from './contenido';

type Grupo = 'pend' | 'dev' | 'ok' | 'falta';
interface Fila { x: Submission; i: number; g: Grupo; borrador: boolean }

function filas(a: Activity, now: Date): Fila[] {
  return submissionsFor(a, now).map((s, i) => {
    const r = getReview(a.id, s.student.id), x = r ? { ...s, grade: r.grade ?? undefined } : s, entrego = x.status === 'ontime' || x.status === 'late';
    const borrador = r?.state === 'draft' && r.grade !== null;
    return { x, i, borrador, g: r?.state === 'returned' ? 'dev' : x.grade !== undefined && !borrador ? 'ok' : entrego || borrador ? 'pend' : 'falta' };
  });
}
const tono = (n: number) => (n >= 18 ? 'lima' : n >= 14 ? 'verde' : n >= 11 ? 'oro' : 'rojo');

function ficha(a: Activity, { x, i, g, borrador }: Fila): string {
  const n = x.grade, tarde = x.status === 'late', dice = g === 'falta' ? (x.status === 'missing' ? 'No entregó' : 'Aún no entrega') : g === 'dev' ? 'Espera su corrección' : x.when ?? 'Sin archivo';
  return `<li class="tp-est" data-g="${g}"><span class="avatar" aria-hidden="true">${initials(x.student)}</span>
    <div><a href="#r-${a.id}-${i}"${x.feedback ? ` title="${esc(x.feedback)}"` : ''}>${esc(x.student.name)}</a><small>${tarde ? '<b>Tarde</b> ' : ''}${dice}</small></div>
    <span class="tp-der">${n !== undefined ? `<span class="tp-n g-${tono(n)}">${n}${borrador ? '<small>borrador</small>' : ''}</span>` : g === 'pend' ? `<span class="tp-cal">Calificar</span>` : ico('chevron', 'ico-sm')}</span>
    <input class="nota" type="number" min="0" max="20" inputmode="numeric" value="${n ?? ''}" data-nota-de="${i}" placeholder="–" aria-label="Nota de ${esc(shortName(x.student))}"></li>`;
}

/** Las indicaciones vienen cerradas: el profesor ya las conoce. */
function indicaciones(a: Activity): string {
  const adj = adjuntosDe(a), n = a.adjuntos?.length ?? 0;
  if (!a.description && !adj && !a.restriction) return '';
  return `<details class="card tp-ind"><summary>${ico('page')}<b>Indicaciones</b><span>${esc((a.description ?? '').replace(/\s+/g, ' '))}</span>${n ? `<small>${n} ${n === 1 ? 'archivo' : 'archivos'}</small>` : ''}${ico('chevron', 'ico-sm chev')}</summary>
    <div>${a.description ? `<p class="desc">${conEcuaciones(a.description, esc)}</p>` : ''}${adj}${a.restriction ? `<p class="restrict-box">${ico('lock', 'ico-sm')}<span><b>Restricción de acceso:</b> ${esc(a.restriction)}</span></p>` : ''}</div></details>`;
}

export function tareaProfesor(a: Activity, now: Date): string {
  const fs = filas(a, now), de = (g: Grupo) => fs.filter((f) => f.g === g), n = { pend: de('pend').length, dev: de('dev').length, ok: de('ok').length, falta: de('falta').length };
  const s = summary(fs.map((f) => f.x)), due = a.due!, abierta = now <= due, van = n.pend + n.dev + n.ok, notas = de('ok').map((f) => f.x.grade!);
  const media = notas.length ? Math.round((notas.reduce((t, x) => t + x, 0) / notas.length) * 10) / 10 : 0;
  const rangos = ([['rojo', 0, 10], ['oro', 11, 13], ['verde', 14, 17], ['lima', 18, 20]] as const).map(([c, lo, hi]) => [c, notas.filter((x) => x >= lo && x <= hi).length, `${lo} a ${hi}`] as const).filter((r) => r[1]);
  const inicial: Grupo = n.pend ? 'pend' : n.ok ? 'ok' : n.dev ? 'dev' : 'falta', primera = de(n.pend ? 'pend' : n.ok ? 'ok' : 'falta')[0];
  const pestana = (g: Grupo, icono: string, color: string, t: string) => (n[g] || g === 'pend' || (g === 'ok' && van) ? `<button type="button" class="g-${color}" data-tp-ver="${g}" aria-pressed="${g === inicial}">${ico(icono)}<b>${n[g]}</b><span>${t}</span></button>` : '');
  const faltan = de('falta').map((f) => shortName(f.x.student)).join(', ');
  return `${indicaciones(a)}
  <section class="card tp" data-tp-grupo="${inicial}">
    <header class="g-${n.pend ? 'oro' : van ? 'verde' : 'cielo'}">${van ? aro(n.ok, van, 'listas') : `<span class="tp-ic">${ico('clock')}</span>`}
      <div class="tp-tit"><small>${abierta ? 'Vence' : 'Venció'} ${relativo(due, now)}</small><h2>${n.pend ? `${n.pend} por calificar` : van ? (n.dev ? 'Al día' : 'Todo calificado') : abierta ? 'Todavía nadie entrega' : 'Nadie entregó en línea'}</h2>
        <p>Entregaron <b>${s.sent} de ${STUDENTS.length}</b>${s.late ? `, ${s.late} ${s.late === 1 ? 'llegó' : 'llegaron'} tarde` : ''}.</p></div>
      ${notas.length ? `<div class="tp-prom"><span class="g-${tono(Math.round(media))}"><small>Promedio</small><b>${String(media).replace('.', ',')}</b></span><ul aria-label="Cuántos sacaron cada nota">${rangos.map(([c, k, t]) => `<li class="g-${c}" style="flex-grow:${k}" title="${k} con ${t}"><i></i><b>${k}</b><small>${t}</small></li>`).join('')}</ul></div>` : ''}</header>
    <nav class="tp-tabs" aria-label="Qué estudiantes ver">${pestana('pend', 'edit', 'oro', 'Por calificar')}${pestana('ok', 'tic', 'verde', n.ok === 1 ? 'Calificada' : 'Calificadas')}${pestana('dev', 'undo', 'naranja', n.dev === 1 ? 'Devuelta' : 'Devueltas')}${pestana('falta', abierta ? 'clock' : 'close', abierta ? 'cielo' : 'rojo', abierta ? 'Aún no entregan' : 'Sin entregar')}<button type="button" class="g-gris" data-tp-ver="todos" aria-pressed="false">${ico('users')}<b>${fs.length}</b><span>Todos</span></button></nav>
    <ul class="tp-lista">${fs.map((f) => ficha(a, f)).join('')}<li class="tp-nada">${ico('checkc')}No queda ninguna por calificar.</li></ul>
    <footer class="tp-pie"><button class="btn btn-ghost" type="button" data-tp-anota>${ico('edit', 'ico-sm')}Notas rápidas</button>
      ${faltan ? `<button class="btn btn-ghost" type="button" data-copy="${esc(`${a.name} (${abierta ? 'vence' : 'venció'}: ${fechaHora(due)}) Todavía falta que entreguen: ${faltan}.`)}" data-copiado="Lista copiada: pégala en el WhatsApp del aula">${ico('copy', 'ico-sm')}Copiar quiénes faltan</button>` : ''}
      <button class="btn btn-ghost" type="button" data-csv="resultados">${ico('download', 'ico-sm')}Exportar notas</button>
      ${primera ? `<a class="btn ${n.pend ? 'btn-primary' : 'btn-ghost'} tp-ir" href="#r-${a.id}-${primera.i}">${n.pend ? `Calificar${n.pend > 1 ? ` las ${n.pend}` : ''}` : n.ok ? 'Revisar entregas' : 'Poner notas'}${ico('arrow', 'ico-sm')}</a>` : ''}
      <p class="tp-anota">Escribe las notas y pasa a la siguiente con Enter.</p><button class="btn btn-ghost tp-anota" type="button" data-tp-deja>Cancelar</button><button class="btn btn-primary tp-anota" type="button" data-save-grades>${ico('save', 'ico-sm')}Guardar notas</button></footer>
  </section>`;
}

const anotar = (t: HTMLElement, si: boolean) => { t.classList.toggle('anota', si); const x = t.querySelector<HTMLElement>(si ? 'input.nota' : '[data-tp-anota]')!; x.focus(); if (x instanceof HTMLInputElement) x.select(); };
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, t = el.closest<HTMLElement>('.tp'), ver = el.closest<HTMLElement>('[data-tp-ver]');
  if (!t) return;
  if (ver) { t.dataset.tpGrupo = ver.dataset.tpVer; t.querySelectorAll('[data-tp-ver]').forEach((b) => b.setAttribute('aria-pressed', String(b === ver))); }
  // Al anotar se ve el aula completa y en orden, como en el registro
  if (el.closest('[data-tp-anota]')) { t.querySelector<HTMLElement>('[data-tp-ver=todos]')!.click(); anotar(t, true); }
  if (el.closest('[data-tp-deja]')) { t.querySelectorAll<HTMLInputElement>('input.nota').forEach((i) => { i.value = i.defaultValue; }); anotar(t, false); }
});
document.addEventListener('keydown', (e) => {
  const i = (e.target as HTMLElement).closest?.<HTMLInputElement>('.tp input.nota');
  if (!i || e.key !== 'Enter') return;
  e.preventDefault();
  const xs = [...i.closest('.tp')!.querySelectorAll<HTMLInputElement>('input.nota')], sig = xs[xs.indexOf(i) + 1];
  if (sig) { sig.focus(); sig.select(); } else i.closest('.tp')!.querySelector<HTMLElement>('[data-save-grades]')!.focus();
});
