/* Resultado de un intento, pregunta por pregunta: qué respondió, cuál era la correcta y por qué. */
import { ico } from '../../core/icons';
import { esc } from '../render';
import type { Activity, BankQuestion, Intento } from '../types';
import { bonita } from './calculo';
import { configDe } from './config';
import { calificar, correcta, enPalabras, enunciado, opciones, respondida, trozos } from './corregir';
import type { Corregido, Parte } from './corregir';
import { figura } from './rendir';
import { pts, rico } from './texto';

export interface Ver { errores: boolean; respuestas: boolean; docente?: boolean }
type Estado = 'bien' | 'medio' | 'mal' | 'vacia' | 'espera' | 'anulada';
const ESTADO: Record<Estado, [texto: string, icono: string]> = { bien: ['Correcta', 'tic'], medio: ['En parte', 'swap'], mal: ['Incorrecta', 'close'], vacia: ['Sin responder', 'raya'], espera: ['Por calificar', 'clock'], anulada: ['Anulada: punto para todos', 'star'] };
const estadoDe = ({ q, bien }: Parte, it: Intento): Estado => (q.anulada ? 'anulada' : bien === null ? 'espera' : !respondida(q, it.resp[q.id] ?? [], it.fotos?.[q.id]?.length ?? 0) ? 'vacia' : bien === 1 ? 'bien' : bien > 0 ? 'medio' : 'mal');
const formal = (q: BankQuestion, t: string) => (['Fórmula química', 'Balancear ecuación'].includes(q.type) ? esc(bonita(t)).replace(/\n/g, '<br>') : rico(t));
const texto = (q: BankQuestion) => (q.type === 'Completar' ? trozos(q.text).join('_____') : q.text);

function una(p: Parte, k: number, it: Intento, v: Ver, mezcla: boolean): string {
  const { q } = p, suya = it.resp[q.id] ?? [], fotos = it.fotos?.[q.id] ?? [], hay = respondida(q, suya, fotos.length), m = it.manual?.[q.id];
  const est = estadoDe(p, it), ok = correcta(q, it.semilla), [t, icono] = ESTADO[est];
  const conOps = ['Opción múltiple', 'Varias correctas', 'Verdadero / Falso'].includes(q.type), buenas = q.type === 'Varias correctas' ? q.correctas ?? [] : q.type === 'Verdadero / Falso' ? [/^v/i.test(q.answer) ? 'Verdadero' : 'Falso'] : [q.answer];
  const cuerpo = conOps ? `<ul class="rs-ops">${opciones(q, it.semilla, mezcla).map((o, i) => { const s = suya.includes(o), b = v.respuestas && buenas.includes(o); return `<li class="${s ? (buenas.includes(o) ? 'si' : 'no') : b ? 'era' : ''}"><i>${String.fromCharCode(65 + i)}</i><span>${rico(o)}</span>${s ? `<small>${v.docente ? 'Su respuesta' : 'Tu respuesta'}${ico(buenas.includes(o) ? 'tic' : 'close', 'ico-sm')}</small>` : b ? `<small>Era esta${ico('tic', 'ico-sm')}</small>` : ''}</li>`; }).join('')}</ul>`
    : `<div class="rs-par"><div class="suya"><small>${v.docente ? 'Respondió' : 'Respondiste'}</small><p>${!hay ? 'Nada' : suya.some((x) => x?.trim()) ? formal(q, enPalabras(q, suya)) : 'Con una foto'}</p></div>${v.respuestas && q.type !== 'Respuesta libre' && est !== 'bien' ? `<div class="ok"><small>Respuesta correcta</small><p>${formal(q, ok)}</p></div>` : ''}${v.docente && q.type === 'Respuesta libre' && q.answer ? `<div class="ok"><small>Debe tener</small><p>${rico(q.answer)}</p></div>` : ''}</div>`;
  return `<li class="rs ${est}" data-q="${esc(q.id)}" tabindex="-1"><header><i>${ico(icono)}</i><div><b>Pregunta ${k + 1}</b><span class="rs-e">${t}</span></div><span class="rs-p"><b>${p.bien === null ? '—' : pts(p.puntos)}</b> de ${pts(p.de)} pts</span></header>
    <p class="rs-t">${rico(q.type === 'Completar' ? texto(q) : enunciado(q, it.semilla))}</p>${figura(q)}${cuerpo}
    ${fotos.length ? `<div class="rx-fotos">${fotos.map((f) => `<a data-foto-ver><img data-foto="${f.id}" alt="Foto del procedimiento"></a>`).join('')}</div>` : ''}
    ${m?.t ? `<div class="rs-nota">${ico('chat')}<div><b>${v.docente ? 'Tu comentario' : 'Tu docente te dice'}</b><p>${esc(m.t)}</p></div></div>` : ''}${v.respuestas && q.explicacion ? `<div class="rs-exp">${ico('idea')}<div><b>Por qué</b><p>${rico(q.explicacion)}</p></div></div>` : ''}
    ${v.docente ? `<div class="rs-poner"><span>${p.auto ? 'Cambiar puntaje' : 'Puntaje que pusiste'}</span>${[0, 0.5, 1].map((x) => `<button type="button" data-poner="${x}" aria-pressed="${m?.p === x}">${pts(x * p.de)}</button>`).join('')}${m ? `<button type="button" data-poner="">Quitar</button>` : ''}</div>` : ''}</li>`;
}
const RESUMEN: [Estado, string, string][] = [['bien', 'correcta', 'correctas'], ['medio', 'en parte', 'en parte'], ['mal', 'incorrecta', 'incorrectas'], ['vacia', 'sin responder', 'sin responder'], ['espera', 'por calificar', 'por calificar'], ['anulada', 'anulada', 'anuladas']];
/** Cuántas hay de cada resultado. */
export function conteo(r: Corregido, it: Intento): string {
  const es = r.partes.map((p) => estadoDe(p, it));
  return `<ul class="al-cuenta">${RESUMEN.map(([e, uno, varias]) => { const n = es.filter((x) => x === e).length; return n ? `<li class="${e}">${ico(ESTADO[e][1])}<b>${n}</b><span>${n === 1 ? uno : varias}</span></li>` : ''; }).join('')}</ul>`;
}
/** Nota y revisión completa de un intento. */
export function revision(a: Activity, qs: BankQuestion[], it: Intento, v: Ver): string {
  const r = calificar(a, qs, it), mezcla = configDe(a).mezclaOpciones, es = r.partes.map((p) => estadoDe(p, it)), fallas = es.filter((e) => ['medio', 'mal', 'vacia'].includes(e)).length;
  if (!v.errores) return '';
  const ver = (que: string, t: string) => `<button type="button" class="rs-ver" data-rs-ver="${que}" aria-pressed="false">${t}</button>`, algunas = fallas > 0 && fallas < es.length;
  const cab = v.docente ? (algunas ? `<label class="rs-solo"><input type="checkbox" role="switch" data-solo-fallas>Solo lo que falló <b>${fallas}</b></label>` : '') : `${algunas ? ver('fallas', `Lo que fallé <b>${fallas}</b>`) : ''}${ver('todas', 'Ver todas')}`;
  // Al docente se le muestra todo, porque califica; al estudiante, cerrado: abre la que quiera
  return `<section class="rs-caja${v.docente ? '' : ' mini'}"${v.docente ? '' : ' id="mis-respuestas" hidden'}><div class="rs-cab"><div><h2>${v.docente ? 'Sus respuestas' : 'Revisa tus respuestas'}</h2>${v.docente ? '' : '<p>Toca un número para ver esa pregunta.</p>'}</div>${cab}
      <nav class="rs-mapa" aria-label="Preguntas">${es.map((e, k) => `<button type="button" class="${e}" data-rs-ir="${esc(r.partes[k].q.id)}"${v.docente ? '' : ' aria-expanded="false"'} aria-label="Pregunta ${k + 1}: ${ESTADO[e][0].toLowerCase()}" title="${ESTADO[e][0]}">${k + 1}</button>`).join('')}</nav></div>
    <ol class="rs-lista">${r.partes.map((p, k) => una(p, k, it, v, mezcla)).join('')}</ol>${v.docente ? '' : `<div class="rs-pasa" hidden><button class="btn btn-ghost" type="button" data-rs-pasa="-1">${ico('arrow', 'ico-sm')}Anterior</button><button class="btn btn-ghost" type="button" data-rs-pasa="0">${ico('close', 'ico-sm')}Cerrar</button><button class="btn btn-ghost" type="button" data-rs-pasa="1">Siguiente${ico('arrow', 'ico-sm')}</button></div>`}</section>`;
}
/** Botón de la tarjeta de la nota: las respuestas se abren dentro del mismo cuadro. */
export const verRespuestas = (cls = 'btn-primary') => `<button class="btn ${cls}" type="button" data-rs-abre aria-expanded="false" aria-controls="mis-respuestas">${ico('eye', 'ico-sm')}<span>Ver mis respuestas</span></button>`;
/** Abre las preguntas indicadas y cierra las demás. */
function abrirSolo(caja: HTMLElement, cuales: (li: HTMLElement) => boolean, que = ''): void {
  const lis = [...caja.querySelectorAll<HTMLElement>('.rs')], bs = [...caja.querySelectorAll<HTMLElement>('[data-rs-ir]')];
  lis.forEach((li, k) => { const si = cuales(li); li.classList.toggle('abierta', si); bs[k].setAttribute('aria-expanded', String(si)); });
  caja.querySelectorAll<HTMLElement>('[data-rs-ver]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rsVer === que)));
  const n = lis.filter((li) => li.classList.contains('abierta')), k = lis.indexOf(n[0]), pasa = caja.querySelector<HTMLElement>('.rs-pasa')!, [a, , z] = pasa.querySelectorAll('button');
  pasa.hidden = !n.length; a.hidden = z.hidden = n.length !== 1; a.disabled = k === 0; z.disabled = k === lis.length - 1;
}
/** Si al cambiar de pregunta el comienzo quedó arriba de la pantalla, vuelve a él. */
const alComienzo = (caja: HTMLElement) => { if (caja.getBoundingClientRect().top < 70) caja.scrollIntoView({ block: 'start' }); };
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, abre = el.closest<HTMLElement>('[data-rs-abre]');
  if (abre) {
    const c = abre.closest('.al')!.querySelector<HTMLElement>('.rs-caja')!, si = c.hidden, xs = [...c.querySelectorAll('.rs')];
    c.hidden = !si; abre.setAttribute('aria-expanded', String(si)); abre.querySelector('span')!.textContent = si ? 'Ocultar mis respuestas' : 'Ver mis respuestas';
    // Empieza por la primera que falló
    if (si) { const una = xs.find((x) => x.matches('.mal, .medio, .vacia')) ?? xs[0]; abrirSolo(c, (x) => x === una); if (c.getBoundingClientRect().top > innerHeight - 260) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return;
  }
  const caja = el.closest<HTMLElement>('.rs-caja'), ir = el.closest<HTMLElement>('[data-rs-ir]'), ver = el.closest<HTMLElement>('[data-rs-ver]'), pasa = el.closest<HTMLElement>('[data-rs-pasa]');
  if (!caja || !(ir || ver || pasa)) return;
  if (pasa?.dataset.rsPasa === '0') { const b = caja.closest('.al')!.querySelector<HTMLElement>('[data-rs-abre]')!; b.click(); b.focus({ preventScroll: true }); b.closest('.al')!.scrollIntoView({ block: 'nearest' }); return; }
  const lis = [...caja.querySelectorAll<HTMLElement>('.rs')], li = ir && lis.find((x) => x.dataset.q === ir.dataset.rsIr);
  if (li && !caja.classList.contains('mini')) {
    // Si está escondida por el filtro, se quita el filtro
    const solo = caja.querySelector<HTMLInputElement>('[data-solo-fallas]');
    if (solo?.checked && !li.offsetParent) solo.click();
    li.focus({ preventScroll: true }); li.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } else if (li) { const sola = lis.filter((x) => x.classList.contains('abierta')).length === 1 && li.classList.contains('abierta'); abrirSolo(caja, (x) => x === li && !sola); }
  else if (ver) { const ya = ver.getAttribute('aria-pressed') === 'true', que = ya ? '' : ver.dataset.rsVer!; abrirSolo(caja, (x) => (que === 'todas' || (que === 'fallas' && !x.matches('.bien, .anulada, .espera'))), que); }
  else {
    const paso = Number(pasa!.dataset.rsPasa), k = lis.findIndex((x) => x.classList.contains('abierta')) + paso;
    abrirSolo(caja, (x) => x === lis[k]); alComienzo(caja);
    caja.querySelectorAll<HTMLElement>('[data-rs-ir]')[k]?.focus({ preventScroll: true });
  }
});

// ---------- Tarjeta de arriba: la nota o en qué estado está ----------
export type Tono = 'lima' | 'oro' | 'verde' | 'cielo' | 'naranja' | 'rojo' | 'gris';
export const tonoNota = (n: number): Tono => (n >= 18 ? 'lima' : n >= 14 ? 'verde' : n >= 11 ? 'oro' : 'rojo');
export const redondo = (i: string) => `<div class="st-icon">${ico(i)}</div>`;
/** La nota dentro de un anillo que se llena según cuánto sacó de 20. */
export const notaGrande = (n: number) => `<div class="st-grade al-aro" style="--n:${Math.max(0, Math.min(1, n / 20))}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" pathLength="100"/></svg><p><b>${n}</b><span>de 20</span></p></div>`;
export const animo = (n: number) => (n >= 18 ? '¡Excelente!' : n >= 14 ? '¡Buen trabajo!' : n >= 11 ? 'Vas bien, falta un poco' : 'Toca repasar');
export const tarjeta = (icono: string, h2: string, p: string, resto = '', tono: Tono = 'gris', sobre = '') => `<section class="card st-result al g-${tono}">${icono}<div class="st-grade-info">${sobre ? `<span class="al-sobre">${sobre}</span>` : ''}<h2>${h2}</h2>${p ? `<p>${p}</p>` : ''}</div>${resto}</section>`;
