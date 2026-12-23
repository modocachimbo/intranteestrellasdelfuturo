/* Participantes e Informes en la intranet del profesor. */
import { ico } from '../../core/icons';
import { getEscala } from '../../core/escala';
import { STUDENTS, initials, shortName, submissionsFor } from '../data/students';
import { conNotas, gradedColumns, promedio, vale } from '../notas';
import { esc } from '../render';
import type { Course, Period, Student } from '../types';

const coma = (n: number) => String(Math.round(n * 10) / 10).replace('.', ','), TONOS = ['lima', 'verde', 'oro', 'rojo'];
const NIVEL: Record<string, string> = { AD: 'Destacado', A: 'Logrado', B: 'En proceso', C: 'Necesita apoyo' };
const cual = (n: number) => { const k = getEscala().rangos.findIndex((r) => Math.round(n) >= r.min && Math.round(n) <= r.max); return k < 0 ? 3 : Math.min(k, 3); };
const tono = (n?: number) => (n === undefined ? 'gris' : TONOS[cual(n)]);
/** Nota y trabajos sin entregar de cada estudiante en un bimestre. */
function libreta(p: Period, now: Date) {
  const cols = gradedColumns(p, now), notas = cols.map((x) => conNotas(x.a, now));
  return { cols, notas, de: STUDENTS.map((_, i) => ({ prom: promedio(notas.map((n) => vale(n[i]))), ne: cols.filter((_, k) => notas[k][i].status === 'missing' && notas[k][i].grade === undefined).map((x) => x.a) })) };
}
const mensaje = (c: Course, s: Student, prom: number | undefined, ne: number) => esc(`Buenos días. Le escribo por ${shortName(s)}: en ${c.name} lleva un promedio de ${prom === undefined ? 'todavía sin notas' : coma(prom)}${ne ? ` y le ${ne === 1 ? 'falta 1 trabajo' : `faltan ${ne} trabajos`}` : ''}. ¿Podemos conversar? ${c.teacher}`);
const copiar = (c: Course, s: Student, prom: number | undefined, ne: number, t = 'Copiar mensaje') => `<button class="btn btn-ghost" type="button" data-copy="${mensaje(c, s, prom, ne)}" data-copiado="Mensaje copiado: pégalo en WhatsApp">${ico('copy', 'ico-sm')}${t}</button>`;
const bimestres = (c: Course, p: Period) => `<nav class="cp-bim" aria-label="Bimestre">${c.periods.map((x) => `<button type="button" aria-pressed="${x === p}" data-bim="${x.id}">${x.name}</button>`).join('')}</nav>`;

// ---------- Participantes ----------
const ausente = (s: Student) => /días|semana/.test(s.lastAccess);
export function participantesProfesor(c: Course, p: Period, now: Date): string {
  const libros = c.periods.map((x) => (x.start <= now ? libreta(x, now) : undefined)), act = libros[c.periods.indexOf(p)] ?? libros[0];
  const apoyo = STUDENTS.map((_, i) => { const x = act?.de[i]; return !!x && x.prom !== undefined && cual(x.prom) === 3; });
  const filtros: [string, string, number][] = [['todos', 'Todos', STUDENTS.length], ['apoyo', 'Necesitan apoyo', apoyo.filter(Boolean).length], ['ausente', 'Sin entrar hace días', STUDENTS.filter(ausente).length], ['A', 'Grupo A', STUDENTS.filter((s) => s.group === 'A').length], ['B', 'Grupo B', STUDENTS.filter((s) => s.group === 'B').length]];
  const ficha = (s: Student, i: number) => {
    const x = act?.de[i], ne = x?.ne ?? [];
    return `<details class="pt-est" name="pt" data-pt-nombre="${esc(s.name.toLowerCase())}" data-pt-de="todos ${s.group}${apoyo[i] ? ' apoyo' : ''}${ausente(s) ? ' ausente' : ''}"><summary><span class="avatar" aria-hidden="true">${initials(s)}</span><span class="n"><b>${esc(s.name)}</b><small class="${ausente(s) ? 'ojo' : ''}">${ausente(s) ? 'Entró ' : ''}${ausente(s) ? s.lastAccess.toLowerCase() : s.lastAccess}</small></span><strong class="g-${tono(x?.prom)}" title="Promedio del ${p.name}">${x?.prom === undefined ? '–' : Math.round(x.prom)}</strong></summary>
      <div class="pt-ficha"><ul>${libros.map((l, k) => `<li class="g-${tono(l?.de[i].prom)}"><b>${l?.de[i].prom === undefined ? '–' : coma(l.de[i].prom!)}</b><small>${c.periods[k].name}</small></li>`).join('')}</ul>
        <div class="d"><p><b>${ne.length ? `${ne.length} sin entregar` : 'Entregó todo'}</b>${ne.length ? ` en el ${p.name}: ${ne.slice(0, 3).map((a) => `<a href="#a-${a.id}">${esc(a.name)}</a>`).join(', ')}${ne.length > 3 ? ` y ${ne.length - 3} más` : ''}` : ` en el ${p.name}.`}</p><p>Código ${s.code} · Grupo ${s.group} · último ingreso: ${s.lastAccess.toLowerCase()}</p>
        ${copiar(c, s, x?.prom, ne.length, 'Copiar mensaje para la familia')}</div></div></details>`;
  };
  return `<section class="pt"><header class="cp-cab"><label class="pt-busca">${ico('search', 'ico-sm')}<span class="sr-only">Buscar estudiante</span><input type="search" id="pt-busca" placeholder="Buscar por nombre…"></label><button class="btn btn-ghost" type="button" data-csv="participantes">${ico('download', 'ico-sm')}Exportar lista</button></header>
    <div class="pt-filtros" role="group" aria-label="Mostrar">${filtros.map(([id, t, n], k) => `<button type="button" data-pt-filtro="${id}" aria-pressed="${!k}"${n ? '' : ' disabled'}>${t} <b>${n}</b></button>`).join('')}</div>
    <div class="pt-lista">${STUDENTS.map(ficha).join('')}</div><p class="pt-nadie" hidden>No hay estudiantes con ese nombre.</p></section>`;
}
function filtrar(): void {
  const sin = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = sin((document.getElementById('pt-busca') as HTMLInputElement).value.trim()), f = document.querySelector<HTMLElement>('[data-pt-filtro][aria-pressed="true"]')!.dataset.ptFiltro!;
  let n = 0;
  document.querySelectorAll<HTMLDetailsElement>('.pt-est').forEach((e) => { const si = sin(e.dataset.ptNombre!).includes(q) && e.dataset.ptDe!.split(' ').includes(f); e.hidden = !si; if (!si) e.open = false; if (si) n++; });
  document.querySelector<HTMLElement>('.pt-nadie')!.hidden = n > 0;
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pt-filtro]');
  if (b) { document.querySelectorAll('[data-pt-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); filtrar(); }
});
document.addEventListener('input', (e) => { if ((e.target as HTMLElement).id === 'pt-busca') filtrar(); });

// ---------- Informes ----------
export function informesProfesor(c: Course, p: Period, now: Date): string {
  const cab = `<header class="cp-cab">${bimestres(c, p)}<button class="btn btn-ghost" type="button" data-print>${ico('print', 'ico-sm')}Imprimir</button></header>`;
  const semanas = p.units.flatMap((u) => u.weeks).filter((w) => w.end < now).map((w) => {
    const n = { ok: 0, tarde: 0, no: 0 };
    for (const a of w.activities) {
      if (a.hidden || (a.type !== 'assign' && a.type !== 'quiz' && !(a.type === 'h5p' && a.juego !== 'tarjetas'))) continue;
      for (const s of submissionsFor({ ...a, due: a.due ?? a.close }, now)) if (s.status === 'ontime') n.ok++; else if (s.status === 'late') n.tarde++; else if (s.status === 'missing') n.no++;
    }
    return { w, ...n, tot: n.ok + n.tarde + n.no };
  }).filter((x) => x.tot);
  const { cols, notas, de } = libreta(p, now), aula = promedio(de.map((x) => x.prom));
  if (!semanas.length && aula === undefined) return `<section class="cp in">${cab}<div class="card cp-vacio">${ico('survey')}<h2>Todavía no hay datos</h2><p>El informe aparecerá cuando termine la primera semana del bimestre.</p></div></section>`;
  const sum = (k: 'ok' | 'tarde' | 'no' | 'tot') => semanas.reduce((n, x) => n + x[k], 0), pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const riesgo = STUDENTS.map((s, i) => ({ s, ...de[i] })).filter((x) => x.prom !== undefined && (cual(x.prom) === 3 || x.ne.length > 1)).sort((a, b) => a.prom! - b.prom!);
  const rangos = getEscala().rangos, porNivel = rangos.map((_, k) => de.filter((x) => x.prom !== undefined && cual(x.prom) === k).length);
  const dificil = cols.map((x, k) => ({ a: x.a, w: x.week, m: promedio(notas[k].map((s) => s.grade)) })).filter((x): x is typeof x & { m: number } => x.m !== undefined).sort((a, b) => a.m - b.m).slice(0, 3);
  const kpi = (icono: string, g: string, v: string, t: string, s: string) => `<div class="g-${g}">${ico(icono)}<b>${v}</b><span>${t}<small>${s}</small></span></div>`;
  const persona = (x: (typeof riesgo)[number]) => `<li><strong class="g-${tono(x.prom)}">${Math.round(x.prom!)}</strong><span><b>${esc(shortName(x.s))}</b><small>${x.ne.length ? `${x.ne.length} sin entregar` : 'entregó todo'}</small></span>${copiar(c, x.s, x.prom, x.ne.length)}</li>`;
  return `<section class="cp in">${cab}
    <div class="in-kpis">${kpi('checkc', 'verde', `${pct(sum('ok'), sum('tot'))} %`, 'Entregas a tiempo', `${sum('ok')} de ${sum('tot')}`)}${kpi('grade', tono(aula), aula === undefined ? '–' : coma(aula), 'Promedio del aula', 'de 0 a 20')}${kpi('tasks', 'cielo', String(cols.length), 'Actividades', 'con nota en el bimestre')}${kpi('heart', 'rojo', String(riesgo.length), 'Necesitan apoyo', 'nota baja o 2 sin entregar')}</div>
    <div class="in-a"><section class="card in-c"><header><h2>¿Entregan a tiempo?</h2><p class="in-ley"><span class="g-verde">A tiempo</span><span class="g-oro">Tarde</span><span class="g-rojo">No entregó</span></p></header>
        <div class="in-graf" role="group" aria-label="Entregas por semana">${semanas.map((x) => { const d = `Semana ${x.w.number}: ${x.ok} a tiempo, ${x.tarde} tarde y ${x.no} sin entregar`; return `<a href="#${x.w.id}" aria-label="${d}"><b>${pct(x.ok, x.tot)} %</b><span class="col">${x.no ? `<i class="g-rojo" style="flex:${x.no}"></i>` : ''}${x.tarde ? `<i class="g-oro" style="flex:${x.tarde}"></i>` : ''}<i class="g-verde" style="flex:${x.ok}"></i></span><small><i>Sem. </i>${x.w.number}</small><span class="dato"><b>${esc(x.w.title)}</b>${x.ok} a tiempo<br>${x.tarde} tarde<br>${x.no} sin entregar</span></a>`; }).join('')}</div>
        <details class="in-tabla"><summary>Ver en números</summary><table><thead><tr><th>Semana</th><th>A tiempo</th><th>Tarde</th><th>No entregó</th></tr></thead><tbody>${semanas.map((x) => `<tr><th scope="row">${x.w.number}. ${esc(x.w.title)}</th><td>${x.ok}</td><td>${x.tarde}</td><td>${x.no}</td></tr>`).join('')}</tbody></table></details></section>
      <section class="card in-c"><header><h2>Necesitan apoyo</h2><span>${riesgo.length} de ${STUDENTS.length}</span></header>
        ${riesgo.length ? `<ul class="in-gente">${riesgo.slice(0, 5).map(persona).join('')}</ul>${riesgo.length > 5 ? `<details><summary>Ver ${riesgo.length - 5} más</summary><ul class="in-gente">${riesgo.slice(5).map(persona).join('')}</ul></details>` : ''}` : '<p class="in-bien">Todo el aula va bien en este bimestre.</p>'}</section></div>
    <div class="in-a"><section class="card in-c"><header><h2>¿Cómo va el aula?</h2><span>${STUDENTS.length} estudiantes</span></header>
        <div class="in-niv" role="img" aria-label="${rangos.map((r, k) => `${NIVEL[r.code] ?? r.name}: ${porNivel[k]}`).join(', ')}">${porNivel.map((n, k) => (n ? `<i class="g-${TONOS[k]}" style="flex:${n}"></i>` : '')).join('')}</div>
        <ul class="in-niv-l">${rangos.map((r, k) => `<li class="g-${TONOS[k]}"><b>${porNivel[k]}</b><span>${NIVEL[r.code] ?? esc(r.name)}<small>${r.min} a ${r.max}</small></span></li>`).join('')}</ul></section>
      <section class="card in-c"><header><h2>Lo que más costó</h2><span>Promedio del aula</span></header>
        ${dificil.length ? `<ul class="in-dif">${dificil.map((x) => `<li><a href="#a-${x.a.id}"><span><b>${esc(x.a.name)}</b><small>Semana ${x.w.number}</small></span><i><u style="width:${x.m * 5}%"></u></i><strong>${coma(x.m)}</strong></a></li>`).join('')}</ul>` : '<p class="in-bien">Aún no hay actividades calificadas.</p>'}</section></div>
  </section>`;
}
