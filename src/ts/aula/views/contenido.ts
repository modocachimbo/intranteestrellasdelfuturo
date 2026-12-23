/* Contenido de las actividades en la intranet del profesor: archivos que se abren, videos y simuladores dentro del aula,
   páginas con formato, exámenes, juegos, encuestas, foros y glosarios que se guardan.
   `est` = así lo ve el estudiante. Los colegios siguen usando las vistas de activity.ts. */
import { conEcuaciones } from '../ecuaciones/motor';
import { botonEcuacion } from '../ecuaciones/ventana';
import { ico } from '../../core/icons';
import { clase, formato, peso, urlDe } from '../archivos';
import { cuantosVieron, entregaDe, entregasDe, guardarEntrega } from '../entregas';
import { GLOSARIO, forumPosts } from '../data/extras';
import { STUDENTS, esPropia, rng, shortName } from '../data/personas';
import { JUEGOS, iniciar } from '../jugar';
import { iconoArchivo } from '../formatos';
import { InkViewer } from '../pdfink';
import { hojasDe, vestir } from '../pizarra/hoja';
import { abrirExamen } from '../examen/alumno';
import { preguntasDe } from '../examen/preguntas-de';
import { clicProfe, preguntasProfe, resumenConfig } from '../examen/profesor';
import { hidratarFotos } from '../examen/rendir';
import { rico } from '../examen/texto';
import { esc } from '../render';
import type { Activity, Adjunto, ForumPost, Student, Submission } from '../types';

const PROFE = 'Prof. Javier Rojas';
const caja = (icono: string, titulo: string, h: string, extra = '') => `<section class="card card-pad"><div class="co-cab"><h2 class="sec-t">${ico(icono, 'ico-sm')}${titulo}</h2>${extra}</div>${h}</section>`;
const editar = (a: Activity, t: string) => `<button class="btn btn-ghost" type="button" data-edit-activity="${a.id}">${ico('edit', 'ico-sm')}${t}</button>`;
const falta = (a: Activity, est: boolean, t: string, b: string) => `<section class="card card-pad co-falta"><p>${est ? 'Tu docente todavía no lo publica.' : t}</p>${est ? '' : editar(a, b)}</section>`;
const https = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : '');

// ---------- Archivos ----------
const lista = (xs: Adjunto[]) => `<ul class="file-list co-arch">${xs.map((x) => `<li><span class="ic con-fm">${iconoArchivo(x)}</span><span class="grow">${esc(x.name)}<small>${formato(x)} · ${peso(x.size)}</small></span>${clase(x) !== 'otro' && xs.length > 1 ? `<button class="btn btn-ghost" type="button" data-ver="${x.id}">${ico('eye', 'ico-sm')}Ver</button>` : ''}<button class="btn btn-ghost" type="button" data-bajar="${x.id}">${ico('download', 'ico-sm')}Descargar</button></li>`).join('')}</ul>`;
export const adjuntosDe = (a: Activity): string => (a.adjuntos?.length ? `<div class="co-adj">${lista(a.adjuntos)}<div class="co-visor" hidden></div></div>` : '');
function archivos(a: Activity, est: boolean): string {
  const xs = a.adjuntos ?? [], url = https(a.url);
  if (!xs.length && !url) return falta(a, est, 'Todavía no tiene archivo.', 'Subir archivo');
  return `<section class="card card-pad co-adj">${xs.length ? lista(xs) : ''}${url ? enlace(a.name, url) : ''}<div class="co-visor"${a.type === 'file' && xs[0] && clase(xs[0]) !== 'otro' ? ` data-abre="${xs[0].id}"` : ' hidden'}></div></section>`;
}
const enlace = (t: string, u: string) => `<div class="file-card"><span class="ic">${ico('link', 'ico-lg')}</span><div class="grow"><b>${esc(t)}</b><small>${esc(u)}</small></div><a class="btn btn-primary" href="${esc(u)}" target="_blank" rel="noopener">${ico('link', 'ico-sm')}Abrir</a></div>`;

let visor: InkViewer | null = null, turno = 0;
export function soltarVisor(): void { visor?.destroy(); visor = null; turno++; }
/** Lleva la vista previa debajo de su archivo y cambia los botones: el abierto dice «Cerrar». Sin archivo, la cierra. */
function ubicar(v: HTMLElement, id?: string): void {
  v.closest('.co-adj')?.querySelectorAll<HTMLElement>('.co-arch > li').forEach((li) => {
    const b = li.querySelector<HTMLElement>('[data-ver]'), si = !!id && li.querySelector<HTMLElement>('[data-bajar]')?.dataset.bajar === id;
    li.classList.toggle('abierto', si && !!b);
    if (b) { b.innerHTML = si ? `${ico('close', 'ico-sm')}Cerrar` : `${ico('eye', 'ico-sm')}Ver`; b.setAttribute('aria-expanded', String(si)); }
    if (si) li.append(v);
  });
  if (!id) { soltarVisor(); v.hidden = true; v.innerHTML = ''; }
}
async function mostrar(donde: HTMLElement, x: Adjunto): Promise<void> {
  const t = ++turno, u = await urlDe(x);
  if (!donde.isConnected || t !== turno) return;   // ya se abrió otro o se cerró
  soltarVisor(); donde.hidden = false; donde.innerHTML = '';
  if (!u) { donde.innerHTML = '<p class="co-aviso">Este archivo se subió en otro equipo. Se verá en todos cuando el aula tenga servidor.</p>'; return; }
  const c = clase(x);
  if (c === 'pdf') { visor = new InkViewer({ url: u, fallbackUrl: u, fileName: x.name, ink: [], readOnly: true, onChange: () => { /* solo lectura */ }, onInfo: () => { /* sin avisos */ } }); donde.appendChild(visor.el); }
  else if (c === 'imagen') donde.innerHTML = `<img src="${esc(u)}" alt="${esc(x.name)}">`;
  else if (c === 'video') donde.innerHTML = `<video src="${esc(u)}" controls playsinline></video>`;
  else if (c === 'audio') donde.innerHTML = `<audio src="${esc(u)}" controls></audio>`;
}
/** Después de dibujar: abre la vista previa, pone las imágenes de la página y los videos subidos. */
export function hidratar(raiz: ParentNode, a: Activity): void {
  const abre = raiz.querySelector<HTMLElement>('[data-abre]'), x = a.adjuntos?.find((y) => y.id === abre?.dataset.abre);
  if (abre && x) { ubicar(abre, x.id); void mostrar(abre, x); }
  if (a.type === 'quiz') { hidratarFotos(raiz, preguntasDe(a), entregasDe(a.id).flatMap((e) => e.examen ?? [])); }
  if (a.type === 'pizarra') void vestir(raiz, hojasDe(a), a.adjuntos);
  raiz.querySelectorAll<HTMLImageElement>('img[data-adj]').forEach((img) => { const y = a.adjuntos?.find((z) => z.id === img.dataset.adj); if (y) void urlDe(y).then((u) => { if (u) img.src = u; else img.replaceWith('Imagen subida en otro equipo.'); }); });
}

// ---------- Video y enlace ----------
/** Dirección para ver el video dentro del aula: YouTube, Vimeo o Drive. */
export function incrustar(u: string): string {
  const y = /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/i.exec(u), v = /vimeo\.com\/(\d+)/i.exec(u), d = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/i.exec(u);
  return y ? `https://www.youtube-nocookie.com/embed/${y[1]}` : v ? `https://player.vimeo.com/video/${v[1]}` : d ? `https://drive.google.com/file/d/${d[1]}/preview` : '';
}
const marco = (src: string, t: string, cls = '') => `<iframe class="co-marco ${cls}" src="${esc(src)}" title="${esc(t)}" loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"></iframe>`;
export function video(u: string, t: string): string {
  const src = incrustar(u);
  return src ? `${marco(src, t)}<p class="co-pie">¿No se ve? <a href="${esc(u)}" target="_blank" rel="noopener">Ábrelo en otra pestaña</a></p>` : enlace(t, u);
}
const ajeno = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' && x.host !== location.host; } catch { return false; } };

// ---------- Página ----------
/** Texto con títulos (##), listas (-) y negrita (**). */
export function texto(ps: string[]): string {
  const fino = (s: string) => conEcuaciones(s, esc).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  let h = '', enLista = false;
  for (const p of ps) {
    const li = /^[-•]\s+(.*)/.exec(p);
    if (enLista !== !!li) { h += li ? '<ul>' : '</ul>'; enLista = !!li; }
    h += li ? `<li>${fino(li[1])}</li>` : /^#{1,3}\s+/.test(p) ? `<h2>${fino(p.replace(/^#+\s+/, ''))}</h2>` : `<p>${fino(p)}</p>`;
  }
  return h + (enLista ? '</ul>' : '');
}

// ---------- Preguntas y encuesta ----------
const terminosDe = (a: Activity) => a.terminos ?? (esPropia(a) ? [] : GLOSARIO.map((g) => ({ t: g.term, d: g.def, por: g.by })));

/** Las preguntas o el juego, con botón para probarlo, en la vista del profesor. */
export function interior(a: Activity, subs?: Submission[]): string {
  const qs = preguntasDe(a), n = a.type === 'quiz' ? qs.length : a.pares?.length ?? 0;
  if (a.type === 'h5p' && !a.pares && !esPropia(a)) return '';
  if (!n) return falta(a, false, a.type === 'quiz' ? 'Todavía no tiene preguntas.' : 'Todavía no tiene palabras.', a.type === 'quiz' ? 'Agregar preguntas' : 'Agregar palabras');
  const botones = `<span class="co-bot">${editar(a, 'Editar')}<button class="btn btn-soft" type="button" data-jugar>${ico('eye', 'ico-sm')}Probar</button></span>`;
  const dentro = a.type === 'quiz' ? resumenConfig(a) + preguntasProfe(a, subs)
    : `<dl class="co-pares">${a.pares!.map((p) => `<div><dt>${rico(p[0])}</dt><dd>${rico(p[1])}</dd></div>`).join('')}</dl>`;
  return `<div class="co-jugar" id="jugar" hidden></div>${caja(a.type === 'quiz' ? 'exam' : 'puzzle', a.type === 'quiz' ? `${n} preguntas` : `${JUEGOS[a.juego ?? 'relacionar'][0]} · ${n} palabras`, dentro, botones)}`;
}
export const tieneJuego = (a: Activity) => (a.type === 'quiz' ? preguntasDe(a).length > 0 : !!a.pares?.length);

function encuesta(a: Activity, est: boolean, yo?: Student): string {
  const qs = preguntasDe(a);
  const mia = yo && entregaDe(a.id, yo.id);
  if (mia) return `<section class="en-gracias">${ico('checkc')}<div><h2>¡Gracias por responder!</h2><p>Ya respondiste esta encuesta y cuenta en el resultado del aula.</p>
    ${mia.respuestas?.length ? `<details><summary class="btn btn-ghost">${ico('eye', 'ico-sm')}Ver mis respuestas</summary><dl>${qs.map((q, i) => `<div><dt>${rico(q.text)}</dt><dd>${esc(mia.respuestas![i] ?? '–')}</dd></div>`).join('')}</dl></details>` : ''}</div></section>`;
  if (!qs.length) return falta(a, est, 'Todavía no tiene preguntas.', 'Agregar preguntas');
  if (est) return `<form class="en-form" id="encuesta"><ol>${qs.map((q, i) => `<li><h2>${rico(q.text)}</h2>${q.type === 'Opción múltiple' ? `<div class="en-ops">${q.options!.map((o, k) => `<label class="g-${COLORES[k % COLORES.length]}"><input type="radio" name="e${i}" value="${esc(o)}" required><i>${String.fromCharCode(65 + k)}</i><span>${rico(o)}</span></label>`).join('')}</div>` : `<textarea name="e${i}" rows="2" required aria-label="Tu respuesta" placeholder="Escribe tu respuesta"></textarea>`}</li>`).join('')}</ol><button class="btn btn-star" type="submit">${ico('checkc', 'ico-sm')}Enviar respuestas</button></form>`;
  const { reales, base, total } = respuestasDe(a), r = rng(a.id + 'enc');
  const filas = qs.map((q, i) => {
    if (q.type !== 'Opción múltiple') {
      const libres = [...reales.map((x) => x[i]).filter(Boolean), ...(base ? ['Los experimentos en grupo', 'Hacer jabón', 'Ver cómo cambian los colores'] : [])], li = (xs: string[]) => `<ul>${xs.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
      return `<section class="card en-q"><header><i>${i + 1}</i><h2>${rico(q.text)}</h2><small>Respuesta libre</small></header>${libres.length ? li(libres.slice(0, 4)) : '<p class="muted">Sin respuestas todavía.</p>'}${libres.length > 4 ? `<details><summary>Ver ${libres.length - 4} más</summary>${li(libres.slice(4))}</details>` : ''}</section>`;
    }
    const pesos = q.options!.map(() => 0.3 + r()), suma = pesos.reduce((x, y) => x + y, 0), v = pesos.map((p) => Math.floor((p / suma) * base));
    if (base) v[v.indexOf(Math.max(...v))] += base - v.reduce((x, y) => x + y, 0);
    reales.forEach((x) => { const k = q.options!.indexOf(x[i]); if (k >= 0) v[k]++; });
    const mayor = Math.max(...v), pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
    return `<section class="card en-q"><header><i>${i + 1}</i><h2>${rico(q.text)}</h2></header>${q.options!.map((o, k) => `<div class="en-barra g-${COLORES[k % COLORES.length]}${v[k] === mayor && mayor ? ' gana' : ''}"><u style="width:${pct(v[k])}%"></u><span>${rico(o)}</span><small>${v[k]}</small><b>${pct(v[k])} %</b></div>`).join('')}</section>`;
  }).join('');
  return `<div class="en-total"><b>${total}</b><span>${total === 1 ? 'respuesta' : 'respuestas'}<small>${total ? `de ${STUDENTS.length} estudiantes` : 'Sin respuestas todavía'}</small></span><i><u style="width:${Math.min(100, (total / STUDENTS.length) * 100)}%"></u></i>${editar(a, 'Editar preguntas')}</div><div class="en-res">${filas}</div>`;
}
const COLORES = ['cielo', 'oro', 'uva', 'verde', 'rosa', 'naranja'];
/** Las respuestas de verdad y, en las encuestas de ejemplo, cuántas inventadas se suman. */
export function respuestasDe(a: Activity) { const reales = entregasDe(a.id).map((e) => e.respuestas ?? []), base = esPropia(a) ? 0 : 29; return { reales, base, total: base + reales.length }; }

function glosario(a: Activity, est: boolean): string {
  const xs = terminosDe(a).map((x, i) => ({ ...x, i })).sort((x, y) => x.t.localeCompare(y.t, 'es'));
  return `<form class="card card-pad co-glos" id="glos-form"><h2 class="sec-t">${ico('plus', 'ico-sm')}Agregar un término</h2><input type="text" id="glos-t" placeholder="Término" aria-label="Término" required><input type="text" id="glos-d" placeholder="Significado" aria-label="Significado" required><button class="btn btn-primary" type="submit">Agregar</button></form>
    ${xs.length ? caja('book', `${xs.length} ${xs.length === 1 ? 'término' : 'términos'}`, `<dl class="glossary">${xs.map((x) => `<div><dt>${esc(x.t)}${est ? '' : `<button class="icon-btn" type="button" data-glos-quitar="${x.i}" aria-label="Quitar ${esc(x.t)}">${ico('trash', 'ico-sm')}</button>`}</dt><dd>${esc(x.d)}<small>${esc(x.por)}</small></dd></div>`).join('')}</dl>`) : ''}`;
}

// ---------- Foro ----------
export const soloDocente = (a: Activity) => a.soloDocente ?? (!esPropia(a) && a.name.toLowerCase().includes('aviso'));
export const hilosDe = (a: Activity): ForumPost[] => a.hilos ?? forumPosts(a);
const siglas = (n: string) => (n === PROFE ? 'JR' : n.split(' ').map((x) => x[0]).slice(0, 2).join(''));
const colorDe = (n: string) => COLORES[[...n].reduce((x, c) => x + c.charCodeAt(0), 0) % COLORES.length];
function mensaje(p: ForumPost, ruta: string, est: boolean, cerrado: boolean, yo?: Student): string {
  const rs = (p.replies ?? []).map((r, i) => mensaje(r, `${ruta}.${i}`, est, cerrado, yo)), antes = rs.length > 3 ? rs.length - 2 : 0;   // de una conversación larga se ven las dos últimas
  return `<article class="post ${p.role}${ruta.includes('.') ? ' reply' : ''}" data-ruta="${ruta}"><header><span class="avatar sm g-${colorDe(p.author)}">${siglas(p.author)}</span><div><b>${esc(p.author)}</b>${p.role === 'docente' ? '<span class="chip blue">Docente</span>' : ''}<small>${esc(p.when)}</small></div></header><p>${conEcuaciones(p.text, esc)}</p>
    <div class="post-actions">${ruta.includes('.') || (est && cerrado) ? '' : `<button class="link-btn" type="button" data-foro-responder>${ico('chat', 'ico-sm')}Responder</button>`}${est && !(yo && p.role === 'estudiante' && p.author === shortName(yo) && !p.replies?.length) ? '' : `<button class="link-btn" type="button" data-foro-quitar>${ico('trash', 'ico-sm')}Eliminar</button>`}</div>
    ${antes ? `<details class="fo-antes"><summary>Ver ${antes} respuestas anteriores</summary>${rs.slice(0, antes).join('')}</details>` : ''}${rs.slice(antes).join('')}</article>`;
}
export function foro(a: Activity, est: boolean, yo?: Student): string {
  const xs = hilosDe(a), solo = soloDocente(a), ms = xs.map((p, i) => mensaje(p, String(i), est, solo, yo));
  return `${est && solo ? '' : `<form class="composer fo-nuevo" id="foro-form"><span class="avatar sm">${yo ? siglas(shortName(yo)) : est ? ico('user', 'ico-sm') : 'JR'}</span><textarea id="foro-t" rows="1" aria-label="${solo ? 'Nuevo aviso' : 'Nuevo tema'}" placeholder="${solo ? 'Escribe un aviso para el aula…' : 'Escribe tu opinión o una pregunta…'}" required></textarea><div class="composer-foot">${botonEcuacion('btn btn-ghost')}<button class="btn btn-star" type="submit">${ico('chat', 'ico-sm')}Publicar</button></div></form>`}
    ${ms.length ? `<div class="posts">${ms.slice(0, 6).join('')}${ms.length > 6 ? `<details class="fo-antes"><summary>Ver ${ms.length - 6} temas más</summary>${ms.slice(6).join('')}</details>` : ''}</div>` : `<section class="card card-pad co-falta"><p>${solo ? 'Todavía no hay avisos.' : 'Todavía nadie escribe. El primer mensaje anima a los demás.'}</p></section>`}`;
}

// ---------- Recurso según su tipo ----------
export function recurso(a: Activity, est: boolean, yo?: Student): string {
  const url = https(a.url);
  if (a.type === 'survey') return encuesta(a, est, yo);
  if (a.type === 'glossary') return glosario(a, est);
  if (a.type === 'page') return a.body?.length || a.adjuntos?.length ? `<article class="card card-pad reading">${texto(a.body ?? [])}${(a.adjuntos ?? []).map((x) => `<img data-adj="${x.id}" alt="${esc(x.name.replace(/\.[^.]+$/, ''))}">`).join('')}</article>` : falta(a, est, 'La página está en blanco.', 'Escribir');
  if (a.type === 'video') return a.adjuntos?.length ? `<section class="card card-pad"><div class="co-visor" data-abre="${a.adjuntos[0].id}"></div></section>` : url && !/youtube\.com\/?$/.test(url) ? `<section class="card card-pad">${video(url, a.name)}</section>` : falta(a, est, 'Todavía no tiene video.', 'Poner video');
  if (a.type === 'url') return !url ? falta(a, est, 'Todavía no tiene enlace.', 'Poner enlace') : a.dentro && ajeno(url) ? `<section class="card card-pad">${marco(url, a.name, 'alto')}<p class="co-pie">¿No se ve? <a href="${esc(url)}" target="_blank" rel="noopener">Ábrelo en otra pestaña</a></p></section>` : `<section class="card card-pad">${enlace(a.name, url)}</section>`;
  return archivos(a, est);
}
/** Los archivos de ejemplo de otras semanas solo tienen nombre: siguen con su vista de muestra. */
/** Cuántos lo vieron: los de ejemplo tienen un número inventado. */
export const vistoPor = (a: Activity) => `Visto por ${esPropia(a) ? cuantosVieron(a.id) : Math.max(cuantosVieron(a.id), 18 + Math.floor(rng(a.id)() * 13))}`;
export const deMuestraFija = (a: Activity) => !esPropia(a) && !a.adjuntos && !https(a.url) && (a.type === 'file' || a.type === 'folder');

export function grabacion(a: Activity, est: boolean): string {
  const u = https(a.grabacion);
  return u ? caja('video', 'Grabación de la clase', video(u, a.name)) : est ? '' : `<section class="card card-pad co-falta"><p>¿Grabaste la clase? Pega el enlace para quien faltó.</p>${editar(a, 'Poner grabación')}</section>`;
}
export const plataforma = (u?: string) => (/zoom\.us/i.test(u ?? '') ? 'Zoom' : /teams\./i.test(u ?? '') ? 'Teams' : /meet\.google/i.test(u ?? '') ? 'Google Meet' : u ? 'Enlace' : 'Sin sala');

/** Texto breve de la lista. */
export function resumen(a: Activity): string | undefined {
  const n = (x: number, uno: string, varios: string) => `${x} ${x === 1 ? uno : varios}`, u = https(a.url), xs = a.adjuntos ?? [];
  switch (a.type) {
    case 'file': return xs[0] ? `${formato(xs[0])} · ${peso(xs[0].size)}` : u ? new URL(u).host : a.size;
    case 'pizarra': return n(hojasDe(a).length, 'hoja', 'hojas');
    case 'folder': return n(xs.length || (a.files?.length ?? 0), 'archivo', 'archivos');
    case 'video': return xs[0] ? `Video · ${peso(xs[0].size)}` : /youtu/.test(u) ? 'YouTube' : /drive\.google/.test(u) ? 'Drive' : 'Video';
    case 'url': return u ? `${new URL(u).host.replace(/^www\./, '')}${a.dentro ? ' · se abre aquí' : ''}` : 'Sin enlace';
    case 'survey': return n(preguntasDe(a).length, 'pregunta', 'preguntas');
    case 'glossary': return n(terminosDe(a).length, 'término', 'términos');
    case 'forum': return soloDocente(a) ? 'Solo el docente publica' : n(hilosDe(a).length, 'tema', 'temas');
    default: return undefined;
  }
}

// ---------- Acciones ----------
/** `yo`: el estudiante que usa su cuenta. Con `est` y sin `yo`, es la vista previa del profesor o la de la familia. */
export interface Mano { a: Activity; est: boolean; yo?: Student; familia?: boolean; ahora: Date; dibujar: () => void; guardar: (c: Partial<Activity>, aviso: string) => void; aviso: (t: string) => void }
const PREVIA = 'Es una vista previa: el estudiante lo hace desde su cuenta.';
const ahora = (d: Date) => d.toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const copia = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** Botones de estas vistas. Devuelve true si atendió el toque. */
export function clicContenido(el: HTMLElement, m: Mano): boolean {
  const { a } = m, b = (s: string) => el.closest<HTMLElement>(`[data-${s}]`);
  if (b('seguir')) { m.dibujar(); return true; }
  const rx = b('rendir') ?? (a.type === 'quiz' ? b('jugar') : null);
  if (rx) { if (!m.familia) abrirExamen(rx.dataset.rendir ?? 'practica', m); return true; }
  if (b('cerrar-prueba')) { const j = document.getElementById('jugar')!; j.hidden = true; j.innerHTML = ''; return true; }
  if (!m.est && (a.type === 'quiz' || a.type === 'h5p') && clicProfe(el, m)) return true;
  if (b('jugar')) {
    const j = document.getElementById('jugar'), yo = m.yo, cuenta = yo && b('jugar')!.dataset.jugar !== 'practica';
    if (j) {
      iniciar(j, a, cuenta ? (nota, min, detalle) => {
        const e = entregaDe(a.id, yo.id), mejor = nota === undefined ? undefined : Math.max(nota, e?.nota ?? 0), sirve = nota !== undefined && nota === mejor;
        const ok = guardarEntrega(a.id, yo.id, { at: e && !sirve && mejor !== undefined ? e.at : m.ahora.toISOString(), nota: mejor, min: sirve || !e ? min : e.min, detalle: sirve ? detalle : e?.detalle, intentos: (e?.intentos ?? 0) + 1 });
        m.aviso(!ok ? 'No se pudo guardar: el navegador no tiene espacio.' : nota === undefined ? 'Repaso completado' : 'Tu nota quedó guardada');
      } : undefined);
      j.scrollIntoView({ block: 'center' }); if (m.est) b('jugar')!.closest('.st-result')?.remove();
    }
    return true;
  }
  const bajar = b('bajar'), ver = b('ver'), de = (id?: string) => a.adjuntos?.find((x) => x.id === id);
  if (bajar) { const x = de(bajar.dataset.bajar); if (x) void urlDe(x).then((u) => { if (!u) { m.aviso('Este archivo se subió en otro equipo.'); return; } const l = Object.assign(document.createElement('a'), { href: u, download: x.name }); document.body.append(l); l.click(); l.remove(); }); return true; }
  if (ver) { const x = de(ver.dataset.ver), v = ver.closest('.co-adj')?.querySelector<HTMLElement>('.co-visor'); if (x && v) { const li = ver.closest('li')!; if (li.classList.contains('abierto')) ubicar(v); else { ubicar(v, x.id); void mostrar(v, x).then(() => li.scrollIntoView({ block: 'start' })); } } return true; }
  const gq = b('glos-quitar');
  if (gq) { m.guardar({ terminos: terminosDe(a).filter((_, i) => i !== Number(gq.dataset.glosQuitar)) }, 'Término quitado'); return true; }
  const fq = b('foro-quitar'), fr = b('foro-responder');
  if (fq) {
    const [i, j] = fq.closest<HTMLElement>('.post')!.dataset.ruta!.split('.').map(Number), hs = copia(hilosDe(a));
    if (j === undefined) hs.splice(i, 1); else hs[i].replies!.splice(j, 1);
    m.guardar({ hilos: hs }, 'Mensaje eliminado'); return true;
  }
  if (fr) {
    const art = fr.closest('.post')!;
    if (!art.querySelector(':scope > .reply-box')) fr.parentElement!.insertAdjacentHTML('afterend', `<form class="reply-box" id="foro-resp"><textarea aria-label="Respuesta" placeholder="Escribe tu respuesta…" required></textarea><div class="composer-foot">${botonEcuacion('btn btn-ghost')}<button class="btn btn-ghost" type="button" data-foro-cancelar>Cancelar</button><button class="btn btn-primary" type="submit">Responder</button></div></form>`);
    art.querySelector<HTMLElement>(':scope > .reply-box textarea')!.focus(); return true;
  }
  if (b('foro-cancelar')) { el.closest('.reply-box')!.remove(); return true; }
  return false;
}
export function envioContenido(f: HTMLFormElement, m: Mano): boolean {
  if (!['encuesta', 'glos-form', 'foro-form', 'foro-resp', 'entrega-form'].includes(f.id)) return false;
  if (m.yo && f.id === 'entrega-form') return true;   // lo guarda entregar.ts
  if (m.yo && f.id === 'encuesta') {
    const d = new FormData(f), ok = guardarEntrega(m.a.id, m.yo.id, { at: m.ahora.toISOString(), respuestas: preguntasDe(m.a).map((_, i) => String(d.get(`e${i}`) ?? '').trim()) });
    m.dibujar(); m.aviso(ok ? 'Respuestas enviadas' : 'No se pudo guardar: el navegador no tiene espacio.'); return true;
  }
  if (m.est && !m.yo) { if (f.id === 'encuesta') f.outerHTML = `<section class="card card-pad co-falta"><p><b>¡Gracias!</b> Así termina la encuesta para el estudiante.</p></section>`; m.aviso(m.familia ? 'Aquí solo puedes mirar: escribe tu hijo o hija desde su cuenta.' : PREVIA); return true; }
  const quien = m.yo ? shortName(m.yo) : PROFE;
  const v = (s: string) => f.querySelector<HTMLInputElement>(s)!.value.trim(), a = m.a, yo = (text: string): ForumPost => ({ author: quien, role: m.yo ? 'estudiante' : 'docente', when: ahora(m.ahora), text });
  if (f.id === 'glos-form') {
    const t = v('#glos-t'), d = v('#glos-d'), xs = terminosDe(a);
    if (!t || !d) return true;
    if (xs.some((x) => x.t.toLowerCase() === t.toLowerCase())) { m.aviso(`“${t}” ya está en el glosario`); return true; }
    m.guardar({ terminos: [...xs, { t, d, por: quien }] }, `Término agregado: ${t}`); document.getElementById('glos-t')?.focus();
  } else {
    const t = v('textarea'); if (!t) return true;
    const hs = copia(hilosDe(a));
    if (f.id === 'foro-form') hs.unshift(yo(t)); else (hs[Number(f.closest<HTMLElement>('.post')!.dataset.ruta)].replies ??= []).push(yo(t));
    m.guardar({ hilos: hs }, f.id === 'foro-form' ? 'Mensaje publicado' : 'Respuesta publicada');
  }
  return true;
}
