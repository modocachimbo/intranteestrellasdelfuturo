/* Resultado de un intento, pregunta por pregunta: qué respondió, cuál era la correcta y por qué. */
import { nivel } from '../reviews';
import { esc } from '../render';
import type { Activity, BankQuestion, Intento } from '../types';
import { bonita } from './calculo';
import { configDe } from './config';
import { calificar, correcta, enPalabras, enunciado, opciones, respondida, trozos } from './corregir';
import type { Parte } from './corregir';
import { figura } from './rendir';
import { pts, rico } from './texto';

export interface Ver { errores: boolean; respuestas: boolean; docente?: boolean }
const ESTADO = { bien: 'Correcta', medio: 'En parte', mal: 'Incorrecta', vacia: 'Sin responder', espera: 'Por calificar', anulada: 'Anulada: punto para todos' };
const formal = (q: BankQuestion, t: string) => (['Fórmula química', 'Balancear ecuación'].includes(q.type) ? esc(bonita(t)).replace(/\n/g, '<br>') : rico(t));
const texto = (q: BankQuestion) => (q.type === 'Completar' ? trozos(q.text).join('_____') : q.text);

function una(p: Parte, k: number, it: Intento, v: Ver, mezcla: boolean): string {
  const { q } = p, suya = it.resp[q.id] ?? [], fotos = it.fotos?.[q.id] ?? [], hay = respondida(q, suya, fotos.length), m = it.manual?.[q.id];
  const est = q.anulada ? 'anulada' : p.bien === null ? 'espera' : !hay ? 'vacia' : p.bien === 1 ? 'bien' : p.bien > 0 ? 'medio' : 'mal', ok = correcta(q, it.semilla), t = ESTADO[est];
  const conOps = ['Opción múltiple', 'Varias correctas', 'Verdadero / Falso'].includes(q.type), buenas = q.type === 'Varias correctas' ? q.correctas ?? [] : q.type === 'Verdadero / Falso' ? [/^v/i.test(q.answer) ? 'Verdadero' : 'Falso'] : [q.answer];
  const cuerpo = conOps ? `<ul class="rs-ops">${opciones(q, it.semilla, mezcla).map((o, i) => { const s = suya.includes(o), b = v.respuestas && buenas.includes(o); return `<li class="${s ? (buenas.includes(o) ? 'si' : 'no') : b ? 'era' : ''}"><i>${String.fromCharCode(65 + i)}</i><span>${rico(o)}</span>${s ? `<small>${v.docente ? 'Su respuesta' : 'Tu respuesta'}</small>` : b ? '<small>Era esta</small>' : ''}</li>`; }).join('')}</ul>`
    : `<dl class="rs-par"><div><dt>${v.docente ? 'Respondió' : 'Respondiste'}</dt><dd>${hay ? `${suya.some((x) => x?.trim()) ? formal(q, enPalabras(q, suya)) : ''}` : '—'}</dd></div>${v.respuestas && q.type !== 'Respuesta libre' && est !== 'bien' ? `<div class="ok"><dt>Correcta</dt><dd>${formal(q, ok)}</dd></div>` : ''}${v.docente && q.type === 'Respuesta libre' && q.answer ? `<div class="ok"><dt>Debe tener</dt><dd>${rico(q.answer)}</dd></div>` : ''}</dl>`;
  return `<li class="rs ${est}" data-q="${esc(q.id)}"><header><b>${k + 1}</b><span class="rs-e">${t}</span><span class="rs-p">${p.bien === null ? '—' : pts(p.puntos)} de ${pts(p.de)}</span></header>
    <p class="rs-t">${rico(q.type === 'Completar' ? texto(q) : enunciado(q, it.semilla))}</p>${figura(q)}${cuerpo}
    ${fotos.length ? `<div class="rx-fotos">${fotos.map((f) => `<a data-foto-ver><img data-foto="${f.id}" alt="Foto del procedimiento"></a>`).join('')}</div>` : ''}
    ${m?.t ? `<p class="rs-nota"><b>${v.docente ? 'Tu comentario' : 'Tu docente'}:</b> ${esc(m.t)}</p>` : ''}${v.respuestas && q.explicacion ? `<p class="rs-exp"><b>Por qué:</b> ${rico(q.explicacion)}</p>` : ''}
    ${v.docente ? `<div class="rs-poner"><span>${p.auto ? 'Cambiar puntaje' : 'Puntaje que pusiste'}</span>${[0, 0.5, 1].map((x) => `<button type="button" data-poner="${x}" aria-pressed="${m?.p === x}">${pts(x * p.de)}</button>`).join('')}${m ? `<button type="button" data-poner="">Quitar</button>` : ''}</div>` : ''}</li>`;
}
/** Nota y revisión completa de un intento. */
export function revision(a: Activity, qs: BankQuestion[], it: Intento, v: Ver): string {
  const r = calificar(a, qs, it), mezcla = configDe(a).mezclaOpciones, fallas = r.partes.filter((p) => p.bien !== null && p.bien < 1).length, bien = r.partes.filter((p) => p.bien === 1).length;
  return `<section class="rs-caja">${v.errores ? `<div class="rs-cab"><p><b>${bien}</b> ${bien === 1 ? 'correcta' : 'correctas'}${fallas ? ` · <b>${fallas}</b> para repasar` : ''}${r.pendientes ? ` · <b>${r.pendientes}</b> por calificar` : ''}</p>${fallas && bien ? `<label class="check"><input type="checkbox" data-solo-fallas>Solo lo que ${v.docente ? 'falló' : 'fallé'}</label>` : ''}</div>
    <ol class="rs-lista">${r.partes.map((p, k) => una(p, k, it, v, mezcla)).join('')}</ol>` : ''}</section>`;
}
export const notaGrande = (n: number, extra = '') => `<div class="st-grade ${nivel(n).cls}"><b>${n}</b><span>de 20${extra}</span></div>`;
