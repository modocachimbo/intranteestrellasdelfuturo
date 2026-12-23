/* Calificaciones en la intranet del profesor: el promedio va fijo junto al nombre y se filtra por nivel. */
import { ico } from '../../core/icons';
import { getEscala } from '../../core/escala';
import { COMPETENCIAS, TYPES } from '../catalog';
import { STUDENTS, initials } from '../data/students';
import { conNotas, gradedColumns, promedio, vale } from '../notas';
import { esc } from '../render';
import type { Course, Period, Submission } from '../types';

const TONOS = ['lima', 'verde', 'oro', 'rojo'];
const NIVEL: Record<string, string> = { AD: 'Destacado', A: 'Logrado', B: 'En proceso', C: 'Necesita apoyo' };
const nombreComp = (cp: string) => COMPETENCIAS.find((x) => x.startsWith(cp.split(' · ')[0]))?.split(' · ').slice(1).join(' · ') ?? '';
const coma = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

export function calificacionesProfesor(c: Course, p: Period, now: Date): string {
  const rangos = getEscala().rangos, tono = (n: number) => { const k = rangos.findIndex((r) => Math.round(n) >= r.min && Math.round(n) <= r.max); return TONOS[k < 0 ? 3 : Math.min(k, 3)]; };
  const cols = gradedColumns(p, now), notas = cols.map((x) => conNotas(x.a, now)), comps = [...new Set(cols.map((x) => x.comp))].sort();
  const suyo = STUDENTS.map((_, i) => promedio(notas.map((n) => vale(n[i]))));
  const nivelDe = (n?: number) => (n === undefined ? '' : tono(n)), aula = promedio(suyo), porComp = (i: number, cp: string) => promedio(cols.map((x, k) => (x.comp === cp ? vale(notas[k][i]) : undefined)));
  const falta = (s: Submission) => s.grade === undefined && (s.status === 'ontime' || s.status === 'late'), faltan = notas.map((n) => n.filter(falta).length), total = faltan.reduce((a, b) => a + b, 0), primera = faltan.findIndex((n) => n);
  const num = (n: number | undefined) => (n === undefined ? '<span class="cp-n nada">–</span>' : `<span class="cp-n g-${tono(n)}" title="${coma(n)}">${Math.round(n)}</span>`);

  const celda = (k: number, i: number) => {
    const s = notas[k][i], a = cols[k].a, quien = esc(STUDENTS[i].name), [cls, t, dice] = s.grade !== undefined ? [`g-${tono(s.grade)}`, String(s.grade), `${s.grade}`] : falta(s) ? ['falta', ico('edit', 'ico-sm'), 'por calificar'] : s.status === 'missing' ? ['ne', 'NE', 'no entregó, cuenta como 0'] : ['nada', '–', 'aún no entrega'];
    return `<td class="act-c"><a class="cp-n ${cls}" ${a.type === 'assign' ? `href="#r-${a.id}-${i}"` : `href="#a-${a.id}" data-cp-abre="${i}"`} aria-label="${quien}, ${esc(a.name)}: ${dice}" title="${esc(a.name)}: ${dice}">${t}</a></td>`;
  };
  const filas = STUDENTS.map((s, i) => `<tr data-nivel="${nivelDe(suyo[i])}" data-orden="${i}" data-prom="${suyo[i] ?? -1}"><th scope="row" class="cp-quien"><span class="avatar" aria-hidden="true">${initials(s)}</span><b>${esc(s.name)}</b></th><td class="cp-prom">${num(suyo[i])}</td>
      ${cols.map((_, k) => celda(k, i)).join('')}${comps.map((cp) => `<td class="comp-c">${num(porComp(i, cp))}</td>`).join('')}</tr>`).join('');
  const cab = cols.map((x, k) => { const m = promedio(notas[k].map((s) => s.grade)); return `<th scope="col" class="act-c"><a href="#a-${x.a.id}" title="${esc(x.a.name)}"><span class="cat-${TYPES[x.a.type].cat}">${ico(TYPES[x.a.type].icon, 'ico-sm')}S${x.week.number}</span><b>${esc(x.a.name)}</b>${faltan[k] ? `<small class="f">${faltan[k]} por calificar</small>` : `<small>Aula ${m === undefined ? '–' : coma(m)}</small>`}</a></th>`; }).join('');
  const niveles = rangos.map((r, k) => { const n = suyo.filter((x) => nivelDe(x) === TONOS[k]).length; return `<button type="button" class="g-${TONOS[k]}" data-cp-nivel="${TONOS[k]}" aria-pressed="false"><b>${n}</b><span>${NIVEL[r.code] ?? esc(r.name)}<small>${r.min} a ${r.max}</small></span></button>`; }).join('');

  return `<section class="cp" data-cp-ver="act">
    <header class="cp-cab"><nav class="cp-bim" aria-label="Bimestre">${c.periods.map((x) => `<button type="button" aria-pressed="${x === p}" data-bim="${x.id}">${x.name}</button>`).join('')}</nav>
      ${total ? `<a class="btn btn-star" href="#a-${cols[primera].a.id}">${ico('edit', 'ico-sm')}${total} por calificar</a>` : ''}<button class="btn btn-ghost" type="button" data-csv="calificaciones">${ico('download', 'ico-sm')}Exportar</button></header>
    ${cols.length ? `<div class="cp-niv tp-tabs" role="group" aria-label="Ver un nivel"><div class="cp-aula g-${nivelDe(aula)}"><b>${aula === undefined ? '–' : coma(aula)}</b><span>Promedio<small>del aula</small></span></div>${niveles}</div>
    <div class="card cp-caja"><div class="cp-ver"><div role="group" aria-label="Columnas"><button type="button" data-cp-cols="act" aria-pressed="true">Actividades</button><button type="button" data-cp-cols="comp" aria-pressed="false">Competencias</button></div>
        <p class="act-c">Toca una nota para abrirla. <b>NE</b>: no entregó, cuenta como 0.</p><p class="comp-c">Promedio de las notas de cada competencia y desempeño.</p><span class="cp-mas" hidden><button type="button" data-cp-mueve="-1" aria-label="Ver columnas anteriores">${ico('arrow', 'ico-sm')}</button><button type="button" data-cp-mueve="1" aria-label="Ver más columnas">${ico('arrow', 'ico-sm')}</button></span></div>
      <div class="cp-tabla" tabindex="0" role="region" aria-label="Notas de ${p.name}"><table><thead><tr><th scope="col" class="cp-quien">Estudiante</th><th scope="col" class="cp-prom" aria-sort="none"><button type="button" data-cp-orden title="Ordenar por promedio">Promedio${ico('chevron', 'ico-sm')}</button></th>${cab}${comps.map((cp) => `<th scope="col" class="comp-c"><span>${esc(cp)}</span><b>${esc(nombreComp(cp))}</b><small>${cols.filter((x) => x.comp === cp).length} ${cols.filter((x) => x.comp === cp).length === 1 ? 'nota' : 'notas'}</small></th>`).join('')}</tr></thead>
        <tbody>${filas}</tbody></table></div></div>` : `<div class="card cp-vacio">${ico('grade')}<h2>Todavía no hay notas</h2><p>Aparecerán cuando califiques las actividades de este bimestre.</p></div>`}
  </section>`;
}

const ORDEN = ['none', 'ascending', 'descending'];
/** Las flechas solo aparecen si hay columnas fuera de la vista. */
const flechas = (t: HTMLElement) => { const m = t.closest('.cp')!.querySelector<HTMLElement>('.cp-mas')!, [a, b] = m.querySelectorAll('button'); m.hidden = t.scrollWidth <= t.clientWidth + 2; a.disabled = t.scrollLeft < 2; b.disabled = t.scrollLeft + t.clientWidth > t.scrollWidth - 2; };
export function alMostrarNotas(): void { const t = document.querySelector<HTMLElement>('.cp-tabla'); if (!t) return; flechas(t); t.addEventListener('scroll', () => flechas(t), { passive: true }); }
addEventListener('resize', () => { const t = document.querySelector<HTMLElement>('.cp-tabla'); if (t) flechas(t); });

document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, cp = el.closest<HTMLElement>('.cp');
  if (!cp) return;
  const niv = el.closest<HTMLElement>('[data-cp-nivel]'), cols = el.closest<HTMLElement>('[data-cp-cols]'), abre = el.closest<HTMLElement>('[data-cp-abre]'), mueve = el.closest<HTMLElement>('[data-cp-mueve]'), t = cp.querySelector<HTMLElement>('.cp-tabla');
  if (niv) {
    const si = niv.getAttribute('aria-pressed') !== 'true';   // otro toque vuelve a mostrar a todos
    cp.querySelectorAll('[data-cp-nivel]').forEach((b) => b.setAttribute('aria-pressed', String(si && b === niv)));
    cp.querySelectorAll<HTMLElement>('tbody tr').forEach((r) => { r.hidden = si && r.dataset.nivel !== niv.dataset.cpNivel; });
  }
  if (cols) { cp.dataset.cpVer = cols.dataset.cpCols; cp.querySelectorAll('[data-cp-cols]').forEach((b) => b.setAttribute('aria-pressed', String(b === cols))); t!.scrollLeft = 0; flechas(t!); }
  if (mueve) t!.scrollBy({ left: Number(mueve.dataset.cpMueve) * t!.clientWidth * 0.6, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (el.closest('[data-cp-orden]')) {
    const th = el.closest('th')!, sig = ORDEN[(ORDEN.indexOf(th.getAttribute('aria-sort')!) + 1) % 3], cuerpo = cp.querySelector('tbody')!, v = (r: HTMLElement, k: 'prom' | 'orden') => Number(r.dataset[k]);
    th.setAttribute('aria-sort', sig);
    cuerpo.append(...[...cuerpo.querySelectorAll<HTMLElement>('tr')].sort((a, b) => (sig === 'none' ? 0 : (v(a, 'prom') - v(b, 'prom')) * (sig === 'ascending' ? 1 : -1)) || v(a, 'orden') - v(b, 'orden')));
  }
  // La nota de un examen o un juego abre la ventana de ese estudiante en la página de la actividad
  if (abre) { const i = abre.dataset.cpAbre; let k = 0; const id = setInterval(() => { const b = document.querySelector<HTMLElement>(`[data-intento="${i}"], [data-juego-de="${i}"]`); if (b || ++k > 20) { clearInterval(id); b?.click(); } }, 50); }
});
