/* Calificar una entrega en la intranet del profesor: el trabajo ocupa la pantalla y al costado van rúbrica, comentario y nota. */
import { ico } from '../../core/icons';
import { fechaHora } from '../calendar';
import { initials, shortName } from '../data/students';
import { esc } from '../render';
import { COMENTARIOS_RAPIDOS, RUBRICA, rubricTotal } from '../reviews';
import type { Submission } from '../types';
import type { ReviewCtx } from './review';

const COLOR: Record<number, string> = { 5: 'lima', 4: 'verde', 3: 'oro', 1: 'rojo' };
const entrego = (s: Submission) => s.status === 'ontime' || s.status === 'late';
const claseNota = (g: number | null) => (g === null ? 'g-x' : g >= 18 ? 'g-ad' : g >= 14 ? 'g-a' : g >= 11 ? 'g-b' : 'g-c');

export function revisionProfesor(c: ReviewCtx): string {
  const { a, index, review: rv, subs, reviews } = c, sub = subs[index], saved = reviews[index];
  const notaDe = (i: number) => (reviews[i] ? reviews[i]!.grade : subs[i].grade ?? null), van = subs.filter(entrego).length, listas = subs.filter((s, i) => entrego(s) && notaDe(i) !== null && reviews[i]?.state !== 'draft').length;
  const estado = (i: number) => { const r = reviews[i], n = notaDe(i); return r?.state === 'returned' ? 'devuelta' : n !== null ? `${n}${r?.state === 'draft' ? ' en borrador' : ''}` : entrego(subs[i]) ? 'por calificar' : 'sin entregar'; };
  const llego = sub.status === 'late' ? `<b class="tarde">Tarde</b> ${sub.when ?? ''}` : sub.when ?? (sub.status === 'missing' ? 'No entregó' : 'Aún no entrega'), sinArchivo = !sub.file && !sub.texto;
  const obra = sinArchivo ? `<div class="rq-vacio">${ico(entrego(sub) ? 'checkc' : 'folder')}<h3>Sin archivo</h3><p>Si te lo entregó en clase, ponle la nota aquí al lado.</p>
      ${sub.status === 'missing' && notaDe(index) === null ? `<div><button class="btn btn-ghost" type="button" data-grade-zero>${ico('grade', 'ico-sm')}Poner 0 por no entregar</button><button class="btn btn-ghost" type="button" data-copy="${esc(`Hola, ${shortName(sub.student).split(' ')[0]}. Todavía falta tu tarea «${a.name}», que venció: ${fechaHora(a.due!)}.`)}" data-copiado="Mensaje copiado: pégalo en WhatsApp">${ico('copy', 'ico-sm')}Copiar recordatorio</button></div>` : ''}</div>`
    : `${sub.texto ? `<p class="rv-texto">${ico('chat', 'ico-sm')}<span>${esc(sub.texto)}</span></p>` : ''}${sub.adjuntos && sub.adjuntos.length > 1 ? `<div class="rv-arch" role="group" aria-label="Archivos">${sub.adjuntos.map((x, i) => `<button class="filter" type="button" data-rv-archivo="${i}" aria-pressed="${i === 0}">${esc(x.name)}</button>`).join('')}</div>` : ''}${sub.file ? '<div class="pdf-host" id="pdf-host"></div>' : ''}`;
  const puntos = rubricTotal(rv.rubric), guardar = (que: string, icono: string, t: string, ayuda: string) => `<button class="btn btn-ghost" type="button" data-rv-save="${que}" title="${ayuda}">${ico(icono, 'ico-sm')}${t}</button>`;

  return `<div class="rq">
    <header class="rq-bar">
      <a class="rq-ico" href="#a-${a.id}" aria-label="Volver a ${esc(a.name)}" title="Volver a la tarea">${ico('arrow')}</a>
      <span class="avatar" aria-hidden="true">${initials(sub.student)}</span>
      <div class="rq-quien"><label class="sr-only" for="rv-select">Estudiante</label><select id="rv-select">${subs.map((s, i) => `<option value="${i}"${i === index ? ' selected' : ''}>${esc(s.student.name)}${i === index ? '' : ` · ${estado(i)}`}</option>`).join('')}</select><small>${llego} · ${esc(a.name)}</small></div>
      <div class="rq-pasa"><button class="rq-ico" type="button" data-rv-step="-1" aria-label="Estudiante anterior" title="Anterior (Alt + ←)">${ico('arrow')}</button><button class="rq-ico" type="button" data-rv-step="1" aria-label="Estudiante siguiente" title="Siguiente (Alt + →)">${ico('arrow')}</button></div>
      <label class="rq-solo"><input type="checkbox" role="switch" id="rv-pending"${c.onlyPending ? ' checked' : ''}>Solo los que faltan</label>
      <div class="rq-van"><span><b>${listas}</b> de ${van}</span><i style="--p:${van ? (listas / van) * 100 : 0}%"></i></div>
      <a class="rq-ico" href="#e-${a.id}-${index}" data-rv-preview aria-label="Ver como estudiante" title="Ver como estudiante">${ico('eye')}</a>
    </header>
    <section class="rq-obra" aria-label="Trabajo del estudiante">${obra}</section>
    <aside class="rq-panel" aria-label="Calificación">
      <div class="rq-cuerpo">
        <section class="rq-rub"><h2>Rúbrica <small>${puntos === null ? 'Toca un puntaje en cada criterio' : `Suma ${puntos} de 20`}</small></h2>
          ${RUBRICA.map((cr, k) => { const p = rv.rubric[k]; return `<div class="rq-cr"><span title="${cr.desc}"><b>${cr.name}</b>${p === null ? '' : `<small>${cr.levels.find((x) => x[1] === p)?.[0] ?? ''}</small>`}</span><div role="radiogroup" aria-label="${cr.name}">${cr.levels.map(([n, v, d]) => `<button type="button" class="lvl g-${COLOR[v]}" role="radio" aria-checked="${p === v}" data-crit="${k}" data-pts="${v}" title="${n}: ${d}" aria-label="${v}, ${n}">${v}</button>`).join('')}</div></div>`; }).join('')}</section>
        <section><h2><label for="rv-feedback">Comentario</label> <small>Lo ve el estudiante</small></h2>
          <textarea id="rv-feedback" placeholder="Qué hizo bien y qué debe mejorar">${esc(rv.feedback)}</textarea>
          <details class="rq-mas"><summary>${ico('chat', 'ico-sm')}Comentarios rápidos${ico('chevron', 'ico-sm chev')}</summary><div class="rq-rapidos">${COMENTARIOS_RAPIDOS.map((q) => `<button type="button" data-quick="${esc(q)}">${esc(q)}</button>`).join('')}</div></details>
          <details class="rq-mas"${rv.privateNote ? ' open' : ''}><summary>${ico('lock', 'ico-sm')}Nota privada, solo para ti${ico('chevron', 'ico-sm chev')}</summary><textarea id="rv-private" aria-label="Nota privada" placeholder="Por ejemplo: conversar con su familia">${esc(rv.privateNote)}</textarea></details></section>
      </div>
      <footer class="rq-pie">
        <div class="rq-nota"><label for="rv-grade"><b>Nota final</b><small>${rv.manual && puntos !== null && puntos !== rv.grade ? `<button type="button" class="link-btn" data-use-rubric>Usar ${puntos} de la rúbrica</button>` : saved?.state === 'returned' ? 'Devuelta para corregir' : saved?.state === 'draft' && saved.grade !== null ? 'En borrador: no la ve' : notaDe(index) !== null ? 'Publicada' : 'De 0 a 20'}</small></label>
          <input id="rv-grade" class="grade-big ${claseNota(rv.grade)}" type="number" min="0" max="20" inputmode="numeric" placeholder="–" value="${rv.grade ?? ''}"></div>
        <button class="btn btn-primary" type="button" data-rv-save="next" title="Ctrl + Enter">Publicar y siguiente${ico('arrow', 'ico-sm')}</button>
        <div class="rq-otros">${guardar('publish', 'checkc', 'Publicar', 'Publica la nota y te quedas aquí')}${guardar('draft', 'save', 'Borrador', 'El estudiante todavía no ve la nota')}${guardar('returned', 'undo', 'Devolver', 'Ve tus comentarios y vuelve a entregar')}</div>
      </footer>
    </aside>
  </div>`;
}
