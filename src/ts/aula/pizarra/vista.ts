/* La pizarra dentro de su página del aula: la hoja, las demás hojas en chico y los botones. */
import { ico } from '../../core/icons';
import type { Activity, Course } from '../types';
import { hojaHtml, hojasDe } from './hoja';
import type { Pie } from './hoja';

export const pieDe = (c: Pick<Course, 'teacher' | 'name' | 'grade' | 'section' | 'level'>): Pie => ({ profe: c.teacher, curso: c.name.toUpperCase(), grado: `${c.grade} ${c.section} DE ${c.level.toUpperCase()}` });
export function pizarraVista(a: Activity, est: boolean, pie: Pie, sel = 0): string {
  const hs = hojasDe(a), i = Math.min(sel, hs.length - 1);
  return `<section class="pz-vista"><div class="pz-acc"><button class="btn btn-primary" type="button" data-pz-abrir="presentar">${ico('expand', 'ico-sm')}${est ? 'Ver en grande' : 'Presentar'}</button>
      ${est ? '' : `<button class="btn btn-ghost" type="button" data-pz-abrir="armar">${ico('edit', 'ico-sm')}Editar pizarra</button>`}<button class="btn btn-ghost" type="button" data-pz-imprimir>${ico('print', 'ico-sm')}Imprimir o PDF</button></div>
    <div class="pz-marco">${hojaHtml(hs[i], pie)}</div>
    ${hs.length > 1 ? `<div class="pz-minis" role="group" aria-label="Hojas">${hs.map((h, k) => `<button type="button" data-pz-hoja="${k}" aria-pressed="${k === i}" aria-label="Hoja ${k + 1}"><span inert aria-hidden="true">${hojaHtml(h, pie)}</span><b>${k + 1}</b></button>`).join('')}</div>` : ''}</section>`;
}
