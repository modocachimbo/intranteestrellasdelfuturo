/* Banco de preguntas de la intranet del profesor: por unidad, con edición, y con los exámenes que usan cada una. */
import { ico } from '../../core/icons';
import { respuesta } from '../preguntas';
import { esc } from '../render';
import { allWeeks } from '../store';
import type { BankQuestion, Course } from '../types';

const unidades = (c: Course) => c.periods.flatMap((p) => p.units);
export function bancoProfesor(c: Course, banco: BankQuestion[]): string {
  const usos = new Map<string, number>();
  for (const w of allWeeks(c)) for (const a of w.activities) if (a.type === 'quiz') for (const q of a.preguntas ?? []) usos.set(q.id, (usos.get(q.id) ?? 0) + 1);
  const us = unidades(c).filter((u) => banco.some((q) => q.unit === u.number));
  const filtro = (id: string, t: string, on = false) => `<button class="filter" type="button" aria-pressed="${on}" data-unit-filter="${id}">${t}</button>`;
  const fila = (q: BankQuestion) => { const n = usos.get(q.id) ?? 0; return `<article class="card q-card" data-unit="${q.unit}" data-text="${esc(q.text.toLowerCase())}">
    <div class="q-top"><span class="chip blue">${q.type}</span><span class="chip ${q.difficulty === 'Fácil' ? 'green' : q.difficulty === 'Media' ? 'yellow' : 'red'}">${q.difficulty}</span><span class="muted small">Unidad ${q.unit}${n ? ` · En ${n} ${n === 1 ? 'examen' : 'exámenes'}` : ''}</span></div>
    <p class="q-text">${esc(q.text)}</p>${q.options ? `<ul class="q-opts inline">${q.options.map((o) => `<li class="${o === q.answer ? 'ok' : ''}">${esc(o)}</li>`).join('')}</ul>` : `<p class="q-ans">${ico('checkc', 'ico-sm')}<b>${esc(respuesta(q))}</b></p>`}
    <div class="q-actions"><button class="btn btn-ghost" type="button" data-q-editar="${q.id}">${ico('edit', 'ico-sm')}Editar</button><button class="btn btn-ghost" type="button" data-q-borrar="${q.id}">${ico('trash', 'ico-sm')}Eliminar</button></div></article>`; };
  return `<section class="tab-view"><div class="toolbar"><label class="search tab-search">${ico('search', 'ico-sm')}<span class="sr-only">Buscar pregunta</span><input type="search" id="q-search" placeholder="Buscar pregunta…"></label>
      <div class="filters" role="group" aria-label="Unidad">${filtro('all', `Todas · ${banco.length}`, true)}${us.map((u) => filtro(String(u.number), `Unidad ${u.number} · ${banco.filter((q) => q.unit === u.number).length}`)).join('')}</div>
      <button class="btn btn-primary" type="button" data-new-question>${ico('plus', 'ico-sm')}Nueva pregunta</button></div>
    <div class="q-grid" id="q-grid">${[...banco].sort((a, b) => a.unit - b.unit).map(fila).join('')}</div></section>`;
}
export const ventanaPregunta = (c: Course): string => `<dialog class="win corta" id="win-question" aria-labelledby="win-question-t"><form id="q-form" class="win-form">
    <div class="win-head"><span class="ico-tile">${ico('exam')}</span><div class="grow"><h2 id="win-question-t">Nueva pregunta</h2><p>Queda en tu banco para usarla en cualquier examen.</p></div><button class="win-close" type="button" data-close aria-label="Cerrar">${ico('close')}</button></div>
    <div class="win-body"><div class="form-grid" style="padding:0"><label class="fld">Unidad<select id="q-unit">${unidades(c).map((u) => `<option value="${u.number}">Unidad ${u.number} · ${esc(u.name)}</option>`).join('')}</select></label>
      <label class="fld">Dificultad<select id="q-diff"><option>Fácil</option><option>Media</option><option>Difícil</option></select></label><div class="full pp" id="q-editor"></div></div></div>
    <div class="win-foot"><button class="btn btn-ghost" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${ico('save', 'ico-sm')}Guardar pregunta</button></div></form></dialog>`;
