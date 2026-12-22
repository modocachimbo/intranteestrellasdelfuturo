/* Una pregunta: cómo se escribe, cómo se responde y cómo se corrige sola.
   La usan el examen, la encuesta y el banco de preguntas de la intranet del profesor. */
import { ico } from '../core/icons';
import { esc } from './render';
import type { BankQuestion, Par } from './types';

type Tipo = BankQuestion['type'];
export const TIPOS: Tipo[] = ['Opción múltiple', 'Verdadero / Falso', 'Respuesta corta', 'Numérica', 'Relacionar'];
export const plano = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const numero = (s: string) => Number(s.trim().replace(',', '.'));
export const esVerdadero = (q: BankQuestion) => /^v/i.test(q.answer);
/** Las de relacionar antiguas no tienen parejas: no se pueden corregir solas. */
export const sirve = (q: BankQuestion) => q.type !== 'Relacionar' || !!q.pares?.length;
export const respuesta = (q: BankQuestion) => (q.type === 'Relacionar' && q.pares ? q.pares.map((p) => p.join(' → ')).join(' · ') : q.answer);

/** Filas de dos campos: término y pista, término y significado o parejas. */
export const filas = (xs: Par[], a: string, b: string, min: number) => `<div class="pe-filas" data-min="${min}">${[...xs, ...Array.from({ length: Math.max(0, min - xs.length) }, () => ['', ''] as Par)].map((x) => fila(x, a, b)).join('')}
  <button class="btn btn-ghost" type="button" data-fila-mas data-a="${esc(a)}" data-b="${esc(b)}">${ico('plus', 'ico-sm')}Agregar otra</button></div>`;
const fila = (x: Par, a: string, b: string) => `<div class="pe-fila"><input type="text" value="${esc(x[0])}" placeholder="${esc(a)}" aria-label="${esc(a)}"><input type="text" value="${esc(x[1])}" placeholder="${esc(b)}" aria-label="${esc(b)}"><button class="icon-btn" type="button" data-fila-menos aria-label="Quitar">${ico('trash', 'ico-sm')}</button></div>`;
export const leerFilas = (r: ParentNode): Par[] => [...r.querySelectorAll('.pe-fila')].map((f) => [...f.querySelectorAll('input')].map((i) => i.value.trim()) as Par).filter((x) => x[0] || x[1]);

function cuerpo(tipo: Tipo, q: BankQuestion | undefined, encuesta: boolean): string {
  if (tipo === 'Opción múltiple') {
    const ops = q?.options?.length ? q.options : ['', '', '', ''].slice(encuesta ? 1 : 0);
    return `<div class="fld"><span>${encuesta ? 'Opciones' : 'Opciones. Marca la correcta.'}</span><div class="pe-ops">${ops.map((o) => opcion(o, !!o && o === q?.answer, encuesta)).join('')}<button class="btn btn-ghost" type="button" data-op-mas>${ico('plus', 'ico-sm')}Otra opción</button></div></div>`;
  }
  if (encuesta) return '<p class="hint">Cada estudiante escribe su respuesta.</p>';
  if (tipo === 'Verdadero / Falso') return `<div class="fld"><span>Respuesta correcta</span><div class="pe-vf">${['Verdadero', 'Falso'].map((v) => `<label><input type="radio" name="pe-ok" value="${v}"${q && esVerdadero(q) === (v === 'Verdadero') ? ' checked' : ''}>${v}</label>`).join('')}</div></div>`;
  if (tipo === 'Relacionar') return `<div class="fld"><span>Parejas correctas</span>${filas(q?.pares ?? [], 'Término', 'Su pareja', 3)}</div>`;
  return `<label class="fld">Respuesta correcta<input type="text" class="pe-resp" value="${esc(q?.answer ?? '')}" ${tipo === 'Numérica' ? 'inputmode="decimal" placeholder="Ej. 100"' : 'placeholder="No importan las tildes ni las mayúsculas"'}></label>`;
}
const opcion = (o: string, ok: boolean, encuesta: boolean) => `<div class="pe-op">${encuesta ? '' : `<input type="radio" name="pe-ok"${ok ? ' checked' : ''} aria-label="Es la correcta">`}<input type="text" value="${esc(o)}" placeholder="Opción" aria-label="Opción"><button class="icon-btn" type="button" data-op-menos aria-label="Quitar opción">${ico('trash', 'ico-sm')}</button></div>`;

export function editorPregunta(q?: BankQuestion, encuesta = false): string {
  const tipos = encuesta ? [['Opción múltiple', 'Elegir una opción'], ['Respuesta corta', 'Respuesta libre']] : TIPOS.map((t) => [t, t]), tipo = q?.type ?? 'Opción múltiple';
  return `<div class="pe" data-id="${q?.id ?? ''}" data-encuesta="${encuesta ? 1 : ''}">
    <label class="fld">Tipo de pregunta<select class="pe-tipo">${tipos.map(([v, t]) => `<option value="${v}"${v === tipo ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="fld">Pregunta<textarea class="pe-texto" rows="2" placeholder="Escribe la pregunta…">${esc(q?.text ?? '')}</textarea></label>
    <div class="pe-cuerpo">${cuerpo(tipo, q, encuesta)}</div><p class="pa-error" role="alert" hidden></p></div>`;
}

/** Lo escrito, o null si falta algo (con el aviso a la vista). */
export function leerPregunta(raiz: ParentNode, previa?: BankQuestion): BankQuestion | null {
  const pe = raiz.querySelector<HTMLElement>('.pe')!, encuesta = !!pe.dataset.encuesta;
  const mal = (t: string) => { const e = pe.querySelector<HTMLElement>('.pa-error')!; e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); return null; };
  const type = pe.querySelector<HTMLSelectElement>('.pe-tipo')!.value as Tipo, text = pe.querySelector<HTMLTextAreaElement>('.pe-texto')!.value.trim();
  if (!text) return mal('Escribe la pregunta.');
  const q: BankQuestion = { id: previa?.id ?? `q${Date.now()}`, unit: previa?.unit ?? 1, type, text, answer: '', difficulty: previa?.difficulty ?? 'Media', usedIn: 0 };
  if (type === 'Opción múltiple') {
    const ops = [...pe.querySelectorAll('.pe-op')].map((o) => ({ t: o.querySelector<HTMLInputElement>('input[type=text]')!.value.trim(), ok: !!o.querySelector<HTMLInputElement>('input[type=radio]')?.checked }));
    q.options = ops.map((o) => o.t).filter(Boolean);
    if (q.options.length < 2) return mal('Escribe al menos dos opciones.');
    if (new Set(q.options.map(plano)).size < q.options.length) return mal('Hay dos opciones iguales.');
    q.answer = ops.find((o) => o.ok && o.t)?.t ?? '';
    if (!encuesta && !q.answer) return mal('Marca cuál es la opción correcta.');
  } else if (!encuesta) {
    if (type === 'Relacionar') {
      q.pares = leerFilas(pe);
      if (q.pares.length < 2 || q.pares.some((p) => !p[0] || !p[1])) return mal('Completa al menos dos parejas.');
      if (new Set(q.pares.map((p) => plano(p[1]))).size < q.pares.length) return mal('Hay dos parejas iguales.');
    } else {
      q.answer = type === 'Verdadero / Falso' ? pe.querySelector<HTMLInputElement>('[name=pe-ok]:checked')?.value ?? '' : pe.querySelector<HTMLInputElement>('.pe-resp')!.value.trim();
      if (!q.answer) return mal('Falta la respuesta correcta.');
      if (type === 'Numérica' && isNaN(numero(q.answer))) return mal('La respuesta debe ser un número.');
    }
  }
  return q;
}

// Botones del editor, valen en cualquier ventana
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, mas = el.closest<HTMLElement>('[data-fila-mas]'), menos = el.closest('[data-fila-menos]'), om = el.closest('[data-op-mas]'), on = el.closest('[data-op-menos]');
  if (mas) { mas.insertAdjacentHTML('beforebegin', fila(['', ''], mas.dataset.a!, mas.dataset.b!)); (mas.previousElementSibling!.querySelector('input') as HTMLInputElement).focus(); }
  if (menos) menos.closest('.pe-fila')!.remove();
  if (om) { om.insertAdjacentHTML('beforebegin', opcion('', false, !!om.closest<HTMLElement>('.pe')!.dataset.encuesta)); (om.previousElementSibling!.querySelector('input[type=text]') as HTMLInputElement).focus(); }
  if (on) on.closest('.pe-op')!.remove();
});
document.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement;
  if (!el.classList.contains('pe-tipo')) return;
  const pe = el.closest<HTMLElement>('.pe')!;
  pe.querySelector('.pe-cuerpo')!.innerHTML = cuerpo(el.value as Tipo, undefined, !!pe.dataset.encuesta);
});

// ---------- Responder ----------
/** Orden mezclado pero estable, para que la pareja correcta no quede enfrente. */
export const mezclar = <T,>(xs: T[]): T[] => { const r = xs.map((x, i) => ({ x, k: (i * 7 + 3) % (xs.length || 1), i })).sort((a, b) => a.k - b.k || b.i - a.i).map((y) => y.x); return r.every((x, i) => x === xs[i]) ? [...r.slice(1), ...r.slice(0, 1)] : r; };
export function responder(q: BankQuestion, i: number): string {
  const n = `r${i}`, ops = q.type === 'Verdadero / Falso' ? ['Verdadero', 'Falso'] : q.type === 'Opción múltiple' ? q.options ?? [] : [];
  const campo = ops.length ? `<div class="ex-ops">${ops.map((o) => `<label><input type="radio" name="${n}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')}</div>`
    : q.type === 'Relacionar' ? `<div class="ex-pares">${(q.pares ?? []).map((p, k) => `<label><span>${esc(p[0])}</span><select name="${n}-${k}"><option value="">Elige…</option>${mezclar(q.pares!).map((x) => `<option>${esc(x[1])}</option>`).join('')}</select></label>`).join('')}</div>`
      : `<input class="ex-texto" type="text" name="${n}" ${q.type === 'Numérica' ? 'inputmode="decimal" placeholder="Escribe un número"' : 'placeholder="Escribe tu respuesta"'} aria-label="Respuesta" autocomplete="off">`;
  return `<li data-q="${i}"><p>${esc(q.text)}</p>${campo}</li>`;
}
export interface Corregida { bien: number; marcada: boolean }
/** Cuánto acertó en una pregunta, de 0 a 1. */
export function corregir(q: BankQuestion, i: number, f: FormData): Corregida {
  const v = String(f.get(`r${i}`) ?? '');
  if (q.type === 'Relacionar') { const ps = q.pares ?? [], xs = ps.map((_, k) => String(f.get(`r${i}-${k}`) ?? '')); return { bien: ps.length ? xs.filter((x, k) => x === ps[k][1]).length / ps.length : 0, marcada: xs.some(Boolean) }; }
  const ok = q.type === 'Verdadero / Falso' ? v !== '' && (v === 'Verdadero') === esVerdadero(q) : q.type === 'Numérica' ? v.trim() !== '' && Math.abs(numero(v) - numero(q.answer)) < 1e-9 : plano(v) !== '' && plano(v) === plano(q.answer);
  return { bien: ok ? 1 : 0, marcada: v.trim() !== '' };
}
