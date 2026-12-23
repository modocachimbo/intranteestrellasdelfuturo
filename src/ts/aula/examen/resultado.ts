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
export type Estado = 'bien' | 'medio' | 'mal' | 'vacia' | 'espera' | 'anulada';
const ESTADO: Record<Estado, [texto: string, icono: string]> = { bien: ['Correcta', 'tic'], medio: ['En parte', 'swap'], mal: ['Incorrecta', 'close'], vacia: ['Sin responder', 'raya'], espera: ['Por calificar', 'clock'], anulada: ['Anulada: punto para todos', 'star'] };
const estadoDe = ({ q, bien }: Parte, it: Intento): Estado => (q.anulada ? 'anulada' : bien === null ? 'espera' : !respondida(q, it.resp[q.id] ?? [], it.fotos?.[q.id]?.length ?? 0) ? 'vacia' : bien === 1 ? 'bien' : bien > 0 ? 'medio' : 'mal');
/** Una pregunta (o palabra, o pareja) de la revisión. */
export const pieza = (id: string, est: Estado, nombre: string, cuerpo: string, puntos = '', dice = ESTADO[est][0]) => `<li class="rs ${est}" data-q="${esc(id)}" tabindex="-1"><header><i>${ico(ESTADO[est][1])}</i><div><b>${nombre}</b><span class="rs-e">${dice}</span></div>${puntos && `<span class="rs-p">${puntos}</span>`}</header>${cuerpo}</li>`;
const formal = (q: BankQuestion, t: string) => (['Fórmula química', 'Balancear ecuación'].includes(q.type) ? esc(bonita(t)).replace(/\n/g, '<br>') : rico(t));
const texto = (q: BankQuestion) => (q.type === 'Completar' ? trozos(q.text).join('_____') : q.text);

function una(p: Parte, k: number, it: Intento, v: Ver, mezcla: boolean): string {
  const { q } = p, suya = it.resp[q.id] ?? [], fotos = it.fotos?.[q.id] ?? [], hay = respondida(q, suya, fotos.length), m = it.manual?.[q.id];
  const est = estadoDe(p, it), ok = correcta(q, it.semilla);
  const conOps = ['Opción múltiple', 'Varias correctas', 'Verdadero / Falso'].includes(q.type), buenas = q.type === 'Varias correctas' ? q.correctas ?? [] : q.type === 'Verdadero / Falso' ? [/^v/i.test(q.answer) ? 'Verdadero' : 'Falso'] : [q.answer];
  const cuerpo = conOps ? `<ul class="rs-ops">${opciones(q, it.semilla, mezcla).map((o, i) => { const s = suya.includes(o), b = v.respuestas && buenas.includes(o); return `<li class="${s ? (buenas.includes(o) ? 'si' : 'no') : b ? 'era' : ''}"><i>${String.fromCharCode(65 + i)}</i><span>${rico(o)}</span>${s ? `<small>${v.docente ? 'Su respuesta' : 'Tu respuesta'}${ico(buenas.includes(o) ? 'tic' : 'close', 'ico-sm')}</small>` : b ? `<small>Era esta${ico('tic', 'ico-sm')}</small>` : ''}</li>`; }).join('')}</ul>`
    : `<div class="rs-par"><div class="suya"><small>${v.docente ? 'Respondió' : 'Respondiste'}</small><p>${!hay ? 'Nada' : suya.some((x) => x?.trim()) ? formal(q, enPalabras(q, suya)) : 'Con una foto'}</p></div>${v.respuestas && q.type !== 'Respuesta libre' && est !== 'bien' ? `<div class="ok"><small>Respuesta correcta</small><p>${formal(q, ok)}</p></div>` : ''}${v.docente && q.type === 'Respuesta libre' && q.answer ? `<div class="ok"><small>Debe tener</small><p>${rico(q.answer)}</p></div>` : ''}</div>`;
  return pieza(q.id, est, `Pregunta ${k + 1}`, `<p class="rs-t">${rico(q.type === 'Completar' ? texto(q) : enunciado(q, it.semilla))}</p>${figura(q)}${cuerpo}
    ${fotos.length ? `<div class="rx-fotos">${fotos.map((f) => `<a data-foto-ver><img data-foto="${f.id}" alt="Foto del procedimiento"></a>`).join('')}</div>` : ''}
    ${m?.t ? `<div class="rs-nota">${ico('chat')}<div><b>${v.docente ? 'Tu comentario' : 'Tu docente te dice'}</b><p>${esc(m.t)}</p></div></div>` : ''}${v.respuestas && q.explicacion ? `<div class="rs-exp">${ico('idea')}<div><b>Por qué</b><p>${rico(q.explicacion)}</p></div></div>` : ''}
    ${v.docente ? `<div class="rs-poner"><span>${p.auto ? 'Cambiar puntaje' : 'Puntaje que pusiste'}</span>${[0, 0.5, 1].map((x) => `<button type="button" data-poner="${x}" aria-pressed="${m?.p === x}">${pts(x * p.de)}</button>`).join('')}${m ? `<button type="button" data-poner="">Quitar</button>` : ''}</div>` : ''}`, `<b>${p.bien === null ? '—' : pts(p.puntos)}</b> de ${pts(p.de)} pts`);
}
const RESUMEN: [Estado, string, string][] = [['bien', 'correcta', 'correctas'], ['medio', 'en parte', 'en parte'], ['mal', 'incorrecta', 'incorrectas'], ['vacia', 'sin responder', 'sin responder'], ['espera', 'por calificar', 'por calificar'], ['anulada', 'anulada', 'anuladas']];
/** Cuántas hay de cada resultado. */
export const cuenta = (es: Estado[], otros: Partial<Record<Estado, [uno: string, varias: string]>> = {}) => `<ul class="al-cuenta">${RESUMEN.map(([e, uno, varias]) => { const n = es.filter((x) => x === e).length, t = otros[e] ?? [uno, varias]; return n ? `<li class="${e}">${ico(ESTADO[e][1])}<b>${n}</b><span>${t[n === 1 ? 0 : 1]}</span></li>` : ''; }).join('')}</ul>`;
export const conteo = (r: Corregido, it: Intento) => cuenta(r.partes.map((p) => estadoDe(p, it)));

/** Revisión que viene cerrada dentro de la tarjeta de la nota: se abre con `verRespuestas` y muestra una por una. */
export function cajaRevision(xs: { id: string; est: Estado; nombre: string; html: string }[], o: { docente?: boolean; cosa: string; nota?: string }): string {
  const fallas = xs.filter((x) => FALLA.includes(x.est)).length, ver = (que: string, t: string) => `<button type="button" class="rs-ver" data-rs-ver="${que}" aria-pressed="false">${t}</button>`;
  const paso = (n: number, t: string) => `<button class="btn btn-ghost" type="button" data-rs-pasa="${n}">${t}</button>`;
  return `<section class="rs-caja" id="${o.docente ? 'sus' : 'mis'}-respuestas" hidden><div class="rs-cab"><div><h2>${o.docente ? 'Sus respuestas' : 'Revisa tus respuestas'}</h2><p>Toca un número para ver esa ${o.cosa}.${o.nota ?? ''}</p></div>${fallas && fallas < xs.length ? ver('fallas', `Lo que ${o.docente ? 'falló' : 'fallé'} <b>${fallas}</b>`) : ''}${ver('todas', 'Ver todas')}
      <nav class="rs-mapa" aria-label="Respuestas">${xs.map((x, k) => `<button type="button" class="${x.est}" data-rs-ir="${esc(x.id)}" aria-expanded="false" aria-label="${x.nombre}: ${ESTADO[x.est][0].toLowerCase()}" title="${ESTADO[x.est][0]}">${k + 1}</button>`).join('')}</nav></div>
    <ol class="rs-lista">${xs.map((x) => x.html).join('')}</ol><div class="rs-pasa" hidden>${paso(-1, `${ico('arrow', 'ico-sm')}Anterior`)}${paso(0, `${ico('close', 'ico-sm')}Cerrar`)}${paso(1, `Siguiente${ico('arrow', 'ico-sm')}`)}</div></section>`;
}
const FALLA: Estado[] = ['medio', 'mal', 'vacia'];
/** Revisión de un intento de cuestionario o examen. */
export function revision(a: Activity, qs: BankQuestion[], it: Intento, v: Ver): string {
  const r = calificar(a, qs, it), mezcla = configDe(a).mezclaOpciones;
  return v.errores ? cajaRevision(r.partes.map((p, k) => ({ id: p.q.id, est: estadoDe(p, it), nombre: `Pregunta ${k + 1}`, html: una(p, k, it, v, mezcla) })), { docente: v.docente, cosa: 'pregunta' }) : '';
}
/** Botón de la tarjeta de la nota: lo que falta ver se abre dentro del mismo cuadro. */
export const verRespuestas = (cls = 'btn-primary', que = 'mis respuestas', id = 'mis-respuestas') => `<button class="btn ${cls}" type="button" data-rs-abre aria-expanded="false" aria-controls="${id}">${ico('eye', 'ico-sm')}<span>Ver ${que}</span></button>`;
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
/** Abre o cierra la revisión de una tarjeta. Sin `ids`, empieza por la que espera nota o la primera que falló. */
export function mostrarRevision(tarjeta: Element, si: boolean, ids?: string[]): void {
  const c = tarjeta.querySelector<HTMLElement>('.rs-caja'), b = tarjeta.querySelector<HTMLElement>('[data-rs-abre]');
  if (!c || !b) return;
  c.hidden = !si; b.setAttribute('aria-expanded', String(si));
  const t = b.querySelector('span')!; t.textContent = t.textContent!.replace(/^(Ver|Ocultar)/, si ? 'Ocultar' : 'Ver');
  const xs = [...c.querySelectorAll<HTMLElement>('.rs')];
  if (!si || !xs.length) return;
  const una = (c.id === 'sus-respuestas' ? xs.find((x) => x.matches('.espera')) : undefined) ?? xs.find((x) => x.matches('.mal, .medio, .vacia')) ?? xs[0];
  abrirSolo(c, (x) => (ids ? ids.includes(x.dataset.q!) : x === una));
}
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, abre = el.closest<HTMLElement>('[data-rs-abre]');
  if (abre) {
    const t = abre.closest('.al')!, c = t.querySelector<HTMLElement>('.rs-caja')!;
    mostrarRevision(t, c.hidden);
    if (!c.hidden && c.getBoundingClientRect().top > innerHeight - 260) c.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  const caja = el.closest<HTMLElement>('.rs-caja'), ir = el.closest<HTMLElement>('[data-rs-ir]'), ver = el.closest<HTMLElement>('[data-rs-ver]'), pasa = el.closest<HTMLElement>('[data-rs-pasa]');
  if (!caja || !(ir || ver || pasa)) return;
  const lis = [...caja.querySelectorAll<HTMLElement>('.rs')], li = ir && lis.find((x) => x.dataset.q === ir.dataset.rsIr);
  if (li) { const sola = lis.filter((x) => x.classList.contains('abierta')).length === 1 && li.classList.contains('abierta'); abrirSolo(caja, (x) => x === li && !sola); }
  else if (ver) { const ya = ver.getAttribute('aria-pressed') === 'true', que = ya ? '' : ver.dataset.rsVer!; abrirSolo(caja, (x) => (que === 'todas' || (que === 'fallas' && x.matches('.mal, .medio, .vacia'))), que); }
  else if (pasa!.dataset.rsPasa === '0') { const t = caja.closest('.al')!; mostrarRevision(t, false); t.querySelector<HTMLElement>('[data-rs-abre]')!.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); }
  else {
    const k = lis.findIndex((x) => x.classList.contains('abierta')) + Number(pasa!.dataset.rsPasa);
    abrirSolo(caja, (x) => x === lis[k]); alComienzo(caja);
    caja.querySelectorAll<HTMLElement>('[data-rs-ir]')[k]?.focus({ preventScroll: true });
  }
});

// ---------- Tarjeta de arriba: la nota o en qué estado está ----------
export type Tono = 'lima' | 'oro' | 'verde' | 'cielo' | 'naranja' | 'rojo' | 'gris';
export const tonoNota = (n: number): Tono => (n >= 18 ? 'lima' : n >= 14 ? 'verde' : n >= 11 ? 'oro' : 'rojo');
export const redondo = (i: string) => `<div class="st-icon">${ico(i)}</div>`;
/** La nota dentro de un anillo que se llena según cuánto sacó de 20. */
export const aro = (n: number, de: number, que = '') => `<div class="st-grade al-aro" style="--n:${Math.max(0, Math.min(1, n / de))}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" pathLength="100"/></svg><p><b>${n}</b><span>de ${de}</span>${que && `<span>${que}</span>`}</p></div>`;
export const notaGrande = (n: number) => aro(n, 20);
export const animo = (n: number) => (n >= 18 ? '¡Excelente!' : n >= 14 ? '¡Buen trabajo!' : n >= 11 ? 'Vas bien, falta un poco' : 'Toca repasar');
export const tarjeta = (icono: string, h2: string, p: string, resto = '', tono: Tono = 'gris', sobre = '') => `<section class="card st-result al g-${tono}">${icono}<div class="st-grade-info">${sobre ? `<span class="al-sobre">${sobre}</span>` : ''}<h2>${h2}</h2>${p ? `<p>${p}</p>` : ''}</div>${resto}</section>`;
