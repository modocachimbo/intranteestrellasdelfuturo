/* Aulas del profesor: salen de sus colegios y secciones (admin.html#institucion) y de sus estudiantes registrados.
   Aquí están "Mis cursos", "Aula virtual" y el filtro por colegio que comparten con el inicio. */
import { logoColegio } from '../core/colegio';
import { ico } from '../core/icons';
import { getInst, seccionLabel } from '../core/institucion';
import type { Sede } from '../core/institucion';
import { INTRANET, db } from '../core/intranet';
import { cambiarCuenta } from '../core/session';
import { getUsuarios } from '../core/usuarios';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export type Grupo = 'lima' | 'oro' | 'cielo' | 'uva';
export interface AulaProf { id: string; sede: Sede; corto: string; grado: string; largo: string; n: number; revisar: number; notas: number; g: Grupo; lista: boolean }

/** Avance de ejemplo hasta conectar las notas: por revisar y % de notas registradas. */
const EJEMPLO: Record<string, [number, number]> = { 'mazo-s1-A': [2, 82], 'mazo-s2-A': [4, 74], 'mazo-s2-B': [0, 90], 'mazo-s3-A': [3, 61], 'mazo-s4-A': [1, 55], 'mazo-s5-A': [2, 48], 'sanmartin-s3-A': [5, 66], 'sanmartin-s4-B': [0, 71] };
/** Única sección que ya tiene su aula virtual armada. */
const CON_AULA = 'mazo-s3-A';
const GRUPOS: Grupo[] = ['lima', 'lima', 'oro', 'cielo', 'uva', 'oro'];

export function misAulas(): AulaProf[] {
  const inst = getInst(), us = getUsuarios().users.filter((u) => u.tipo === 'estudiante' && u.estado === 'activo');
  const grados = inst.niveles.flatMap((n) => n.grados.map((g, i) => ({ ...g, i })));
  return inst.sedes.flatMap((sede) => inst.secciones.filter((s) => s.sede === sede.id)
    .sort((a, b) => grados.findIndex((g) => g.id === a.grado) - grados.findIndex((g) => g.id === b.grado) || a.name.localeCompare(b.name))
    .map((s): AulaProf => {
      const g = grados.find((x) => x.id === s.grado), num = /^\d+/.exec(g?.name ?? '')?.[0] ?? (g?.name ?? '').slice(0, 1);
      const [revisar, notas] = EJEMPLO[s.id] ?? [0, 0];
      return { id: s.id, sede, corto: `${num}${s.name}`, grado: `${/^\d/.test(g?.name ?? '') ? `${num}.º` : g?.name ?? ''} ${s.name}`, largo: seccionLabel(inst, s), n: us.filter((u) => u.seccion === s.id).length, revisar, notas, g: GRUPOS[(g?.i ?? 0) % GRUPOS.length], lista: s.id === CON_AULA };
    }));
}
export const enlaceAula = (a: AulaProf) => (a.lista ? 'curso.html' : `cursos.html#${a.id}`);

// ---------- Filtro por colegio ----------
const KEY = 'ef-colegio';
export function colegioElegido(): string { const v = db.getItem(KEY) ?? ''; return getInst().sedes.some((s) => s.id === v) ? v : ''; }
export function filtroColegios(): string {
  const { sedes } = getInst(), cur = colegioElegido(), aulas = misAulas();
  if (sedes.length < 2) return '';
  const b = (id: string, nombre: string, n: number, img = '') => `<button type="button" data-colegio="${id}" aria-pressed="${id === cur}">${img}<b>${esc(nombre)}</b><span>${n}</span></button>`;
  return `<div class="pf-colegios" role="group" aria-label="Ver por colegio">${b('', 'Todos', aulas.length)}${sedes.map((s) => b(s.id, s.name, aulas.filter((a) => a.sede.id === s.id).length, `<img src="${logoColegio(s)}" alt="">`)).join('')}</div>`;
}
/** Vuelve a pintar al cambiar de colegio y lleva a los ajustes con la cuenta que administra. */
export function escucharColegios(pintar: () => void): void {
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement, c = t.closest<HTMLElement>('[data-colegio]'), a = t.closest<HTMLAnchorElement>('[data-ajustes]');
    if (c) { db.setItem(KEY, c.dataset.colegio!); pintar(); document.querySelector<HTMLElement>(`[data-colegio="${c.dataset.colegio}"]`)?.focus(); }
    if (a) cambiarCuenta('admin');
  });
}
export const visibles = () => { const c = colegioElegido(); return misAulas().filter((a) => !c || a.sede.id === c); };

export const elemento = (a: AulaProf, conColegio = false) => `<a class="pf-elem g-${a.g}" href="${enlaceAula(a)}" aria-label="${esc(`${INTRANET.lugar} ${a.grado}, ${a.sede.name}: ${a.n} estudiantes, ${a.revisar} por revisar, ${a.notas} % de notas`)}">
  <span class="n">${a.n}</span>${a.revisar ? `<span class="r">${a.revisar} por revisar</span>` : '<span class="r ok">al día</span>'}<b>${esc(a.corto)}</b><span class="t">${esc(conColegio ? a.sede.name : INTRANET.lugar)}</span><span class="p"><i style="width:${a.notas}%"></i></span><small>Notas ${a.notas} %</small></a>`;

// ---------- Páginas ----------
const grupos = (pinta: (a: AulaProf) => string, clase: string) => {
  const vis = visibles(), cur = colegioElegido();
  return getInst().sedes.filter((s) => !cur || s.id === cur).map((s) => { const xs = vis.filter((a) => a.sede.id === s.id); return `<section class="pf-col" aria-label="${esc(s.name)}">
    <header><img src="${logoColegio(s)}" alt=""><div><h2>${esc(s.name)}</h2><p>${xs.length} ${xs.length === 1 ? 'sección' : 'secciones'} · ${xs.reduce((t, a) => t + a.n, 0)} estudiantes</p></div></header>
    ${xs.length ? `<div class="${clase}">${xs.map(pinta).join('')}</div>` : `<p class="pf-nada">Todavía no tiene secciones. <a href="admin.html#institucion-secciones-${s.id}" data-ajustes>Agregar grado y sección</a></p>`}</section>`; }).join('');
};
const barra = (acciones = '') => `<div class="pf-barra-col">${filtroColegios()}${acciones}</div>`;
const agregar = `<a class="btn btn-ghost" href="admin.html#institucion-sedes" data-ajustes>${ico('plus', 'ico-sm')}Agregar colegio</a>`;

const tarjeta = (a: AulaProf) => `<article class="card pf-aula g-${a.g}"><a class="pf-elem g-${a.g}" href="#${a.id}" aria-label="Estudiantes de ${esc(a.grado)}"><span class="n">${a.n}</span><b>${esc(a.corto)}</b></a>
  <div><h3>${esc(INTRANET.lugar)} ${esc(a.grado)}</h3><p>${a.n} estudiantes · notas ${a.notas} %</p>
  <div class="pf-acc"><a href="#${a.id}">${ico('users', 'ico-sm')}Estudiantes</a>${a.lista ? `<a href="notas.html">${ico('grade', 'ico-sm')}Notas</a><a href="curso.html">${ico('star', 'ico-sm')}Aula virtual</a>` : ''}</div></div></article>`;

function detalle(a: AulaProf): string {
  const us = getUsuarios().users.filter((u) => u.tipo === 'estudiante' && u.seccion === a.id && u.estado === 'activo').sort((x, y) => x.apellidos.localeCompare(y.apellidos, 'es'));
  return `<a class="btn btn-ghost pf-volver" href="#">${ico('arrow', 'ico-sm')}Mis cursos</a>
  <section class="pf-col"><header><img src="${logoColegio(a.sede)}" alt=""><div><h2>${esc(INTRANET.lugar)} ${esc(a.grado)}</h2><p>${esc(a.sede.name)} · ${us.length} estudiantes</p></div>
    <a class="btn btn-primary" href="admin.html#usuarios" data-ajustes>${ico('plus', 'ico-sm')}Registrar estudiantes</a></header>
    ${a.lista ? '' : '<p class="pf-nada">El aula virtual de esta sección todavía no está armada. Por ahora solo la tiene Química 3.º A de ejemplo.</p>'}
    ${us.length ? `<div class="card table-wrap"><table class="data"><thead><tr><th>N.º</th><th>Estudiante</th><th>Usuario</th></tr></thead><tbody>${us.map((u, i) => `<tr><td>${i + 1}</td><td><b>${esc(`${u.apellidos}, ${u.nombres}`)}</b></td><td>${INTRANET.codigo.toUpperCase()}${esc(u.dni)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pf-nada">Todavía no hay estudiantes en esta sección.</p>'}</section>`;
}

export function cursosProfesor(): void {
  const main = document.querySelector<HTMLElement>('main.content')!, sub = document.querySelector('.page-band p');
  main.classList.remove('overlap');
  const pintar = () => {
    const a = misAulas().find((x) => x.id === decodeURIComponent(location.hash.slice(1)));
    if (sub) sub.textContent = `${getInst().sedes.length} colegios · ${misAulas().length} secciones a tu cargo`;
    main.innerHTML = a ? detalle(a) : barra(agregar) + grupos(tarjeta, 'pf-aulas');
  };
  escucharColegios(pintar);
  window.addEventListener('hashchange', () => { pintar(); window.scrollTo(0, 0); });
  pintar();
}
export function aulaVirtualProfesor(): void {
  const main = document.querySelector<HTMLElement>('main.content')!, sub = document.querySelector('.page-band p');
  main.classList.remove('overlap');
  const pintar = () => {
    if (sub) sub.textContent = 'Material, tareas, exámenes y foros de cada sección';
    main.innerHTML = barra() + grupos((a) => elemento(a), 'pf-tabla');
  };
  escucharColegios(pintar); pintar();
}
