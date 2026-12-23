/* Una pregunta: cómo se escribe. La usan el examen, la encuesta y el banco de preguntas de la intranet del profesor.
   Cómo se corrige está en examen/corregir.ts y cómo se responde, en examen/rendir.ts. */
import { enEcuaciones, tieneEcuacion } from './ecuaciones/motor';
import { botonEcuacion } from './ecuaciones/ventana';
import { ico } from '../core/icons';
import { clase, guardarArchivo, urlDe } from './archivos';
import { atomos, balanceada, bonita, calcular, ecuacion, escribir, numero } from './examen/calculo';
import { rico } from './examen/texto';
import { esc } from './render';
import type { Adjunto, BankQuestion, Par, TipoPregunta as Tipo } from './types';

/** Agrupados para encontrarlos rápido, con lo que hace cada uno. */
const GRUPOS: [string, [Tipo, string][]][] = [
  ['Se corrigen solas', [['Opción múltiple', 'Una sola respuesta correcta.'], ['Varias correctas', 'Marcan todas las que correspondan. Marcar de más les resta.'], ['Verdadero / Falso', 'Deciden si la frase es cierta.'], ['Respuesta corta', 'Una palabra o frase. No importan las tildes ni las mayúsculas.'], ['Completar', 'Llenan los espacios en blanco de un texto.'], ['Relacionar', 'Unen cada término con su pareja.'], ['Ordenar', 'Ponen en orden los pasos de un proceso o experimento.'], ['Etiquetar imagen', 'Ponen el nombre a cada parte: una célula, un hueso, un equipo de laboratorio.']]],
  ['Física y Química', [['Numérica', 'Un número, con el margen de error que tú pongas y su unidad.'], ['Calculada', 'Cada estudiante recibe números distintos: copiar el resultado no sirve.'], ['Fórmula química', 'Aceptan H2SO4 y H₂SO₄. Las mayúsculas sí cuentan: Co no es CO.'], ['Balancear ecuación', 'Escriben los coeficientes de cada sustancia.']]],
  ['La calificas tú', [['Respuesta libre', 'Explican con sus palabras o mandan foto de su procedimiento.']]],
];
export const TIPOS: Tipo[] = GRUPOS.flatMap((g) => g[1].map((x) => x[0]));
/** Un signo por tipo: se reconoce antes de leer el nombre. */
const SIGNOS: Record<Tipo, string> = { 'Opción múltiple': 'A·B', 'Varias correctas': '✓✓', 'Verdadero / Falso': 'V·F', 'Respuesta corta': 'abc', Completar: '[ _ ]', Relacionar: '⇄', Ordenar: '1·2·3', 'Etiquetar imagen': ico('pin', 'ico-sm'), Numérica: '9,8', Calculada: '{x}', 'Fórmula química': 'H₂O', 'Balancear ecuación': '2H₂', 'Respuesta libre': ico('pen', 'ico-sm') };
export const signo = (t: Tipo) => SIGNOS[t];
const COLORES = ['g-cielo', 'g-naranja', 'g-rosa'];
/** Lo mínimo para elegir; la explicación completa está en el editor. */
const BREVE: Record<Tipo, string> = { 'Opción múltiple': 'Una correcta', 'Varias correctas': 'Marcan todas', 'Verdadero / Falso': 'Cierto o no', 'Respuesta corta': 'Palabra o frase', Completar: 'Llenan espacios', Relacionar: 'Unen parejas', Ordenar: 'Pasos en orden', 'Etiquetar imagen': 'Nombran partes', Numérica: 'Número y unidad', Calculada: 'Datos distintos', 'Fórmula química': 'Símbolos', 'Balancear ecuación': 'Coeficientes', 'Respuesta libre': 'Texto o foto' };
/** Color del grupo al que pertenece. */
export const familia = (t: Tipo) => COLORES[GRUPOS.findIndex((g) => g[1].some((x) => x[0] === t))];
export const galeria = () => `<div class="pp-tipos">${GRUPOS.map(([g, xs], i) => `<section class="${COLORES[i]}"><h4>${g}</h4><div>${xs.map(([t]) => `<button type="button" data-pp-tipo="${t}"><em>${SIGNOS[t]}</em><span><b>${t}</b><small>${BREVE[t]}</small></span></button>`).join('')}</div></section>`).join('')}</div>`;
const ayuda = (t: Tipo) => GRUPOS.flatMap((g) => g[1]).find((x) => x[0] === t)?.[1] ?? '';
export const plano = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

/** Filas de dos campos: término y pista, término y significado o parejas. */
export const filas = (xs: Par[], a: string, b: string, min: number) => `<div class="pe-filas" data-min="${min}">${[...xs, ...Array.from({ length: Math.max(0, min - xs.length) }, () => ['', ''] as Par)].map((x) => fila(x, a, b)).join('')}
  <button class="btn btn-ghost" type="button" data-fila-mas data-a="${esc(a)}" data-b="${esc(b)}">${ico('plus', 'ico-sm')}Agregar otra</button></div>`;
const fila = (x: Par, a: string, b: string) => `<div class="pe-fila"><input type="text" value="${esc(x[0])}" placeholder="${esc(a)}" aria-label="${esc(a)}"><input type="text" value="${esc(x[1])}" placeholder="${esc(b)}" aria-label="${esc(b)}"><button class="icon-btn" type="button" data-fila-menos aria-label="Quitar">${ico('trash', 'ico-sm')}</button></div>`;
export const leerFilas = (r: ParentNode): Par[] => [...r.querySelectorAll('.pe-fila')].map((f) => [...f.querySelectorAll('input')].map((i) => i.value.trim()) as Par).filter((x) => x[0] || x[1]);

type Marca = '' | 'radio' | 'checkbox' | 'orden';
const opcion = (o: string, ok: boolean, m: Marca) => `<div class="pe-op">${m === 'radio' || m === 'checkbox' ? `<input type="${m}" name="pe-ok"${ok ? ' checked' : ''} aria-label="Es correcta">` : ''}<input type="text" value="${esc(o)}" placeholder="${m === 'orden' ? 'Paso' : 'Opción'}" aria-label="${m === 'orden' ? 'Paso' : 'Opción'}"><button class="icon-btn" type="button" data-op-menos aria-label="Quitar">${ico('trash', 'ico-sm')}</button></div>`;
const ops = (xs: string[], ok: string[], m: Marca, t: string, mas: string) => `<div class="fld"><span>${t}</span><div class="pe-ops${m === 'orden' ? ' orden' : ''}" data-marca="${m}">${xs.map((o) => opcion(o, !!o && ok.includes(o), m)).join('')}<button class="btn btn-ghost" type="button" data-op-mas>${ico('plus', 'ico-sm')}${mas}</button></div></div>`;
const linea = (cls: string, t: string, v: string, ph: string, extra = '') => `<label class="fld">${t}<input type="text" class="${cls}" value="${esc(v)}" placeholder="${esc(ph)}" ${extra}></label>`;
const NUM = 'inputmode="decimal"';
const margen = (q: BankQuestion | undefined, d: number) => linea('pe-tol', 'Margen de error (%)', String(q?.tolerancia ?? d).replace('.', ','), '0', NUM);
const unidades = (q?: BankQuestion) => linea('pe-uni', 'Unidad', q?.unidad ?? '', 'Ej. g/cm³') + linea('pe-otras', 'Unidades para confundir', (q?.otrasUnidades ?? []).join(', '), 'Opcional: kg/m³, g/L');
const dato = (v?: { n: string; min: number; max: number; paso: number }) => `<div class="pe-dato">${([['n', 'Letra', v?.n], ['min', 'Desde', v?.min], ['max', 'Hasta', v?.max], ['paso', 'De', v?.paso]] as const).map(([k, t, x]) => `<label>${t}<input type="text" data-k="${k}" value="${String(x ?? (k === 'paso' ? 1 : '')).replace('.', k === 'n' ? '.' : ',')}"${k === 'n' ? ' maxlength="6"' : ` ${NUM}`}></label>`).join('')}<button class="icon-btn" type="button" data-dato-menos aria-label="Quitar dato">${ico('trash', 'ico-sm')}</button></div>`;
const etiqueta = (e: { x: number; y: number; t: string }) => `<li data-x="${e.x}" data-y="${e.y}"><input type="text" value="${esc(e.t)}" placeholder="Nombre de esta parte" aria-label="Nombre de esta parte"><button class="icon-btn" type="button" data-et-menos aria-label="Quitar">${ico('trash', 'ico-sm')}</button></li>`;

function cuerpo(tipo: Tipo, q: BankQuestion | undefined, encuesta: boolean): string {
  if (tipo === 'Opción múltiple') return ops(q?.options?.length ? q.options : ['', '', '', ''].slice(encuesta ? 1 : 0), [q?.answer ?? ''], encuesta ? '' : 'radio', encuesta ? 'Opciones' : 'Opciones. Marca la correcta.', 'Otra opción');
  if (encuesta) return '<p class="hint">Cada estudiante escribe su respuesta.</p>';
  switch (tipo) {
    case 'Varias correctas': return ops(q?.options ?? ['', '', '', ''], q?.correctas ?? [], 'checkbox', 'Opciones. Marca todas las correctas.', 'Otra opción');
    case 'Ordenar': return ops(q?.orden ?? ['', '', ''], [], 'orden', 'Escríbelos en el orden correcto. Al estudiante le salen mezclados.', 'Otro paso');
    case 'Verdadero / Falso': return `<div class="fld"><span>Respuesta correcta</span><div class="pe-vf">${['Verdadero', 'Falso'].map((v) => `<label><input type="radio" name="pe-ok" value="${v}"${q && /^v/i.test(q.answer) === (v === 'Verdadero') ? ' checked' : ''}>${v}</label>`).join('')}</div></div>`;
    case 'Relacionar': return `<div class="fld"><span>Parejas correctas</span>${filas(q?.pares ?? [], 'Término', 'Su pareja', 3)}</div>`;
    case 'Completar': return `<p class="hint">En la pregunta, pon cada respuesta entre corchetes dobles. Ej.: El agua hierve a [[100]] °C. Si aceptas varias: [[calor|energía]].</p><button class="btn btn-ghost" type="button" data-hueco>${ico('plus', 'ico-sm')}Convertir lo elegido en espacio</button>`;
    case 'Numérica': return `<div class="pe-dos">${linea('pe-resp', 'Respuesta correcta', q?.answer ?? '', 'Ej. 9,8 o 6,02×10^23')}${margen(q, 0)}${unidades(q)}</div>`;
    case 'Calculada': return `<p class="hint">En la pregunta, escribe cada dato entre llaves. Ej.: Un cuerpo de {m} kg acelera a {a} m/s^2.</p><div class="fld"><span>Datos que cambian</span><div class="pe-datos">${(q?.vars ?? [undefined, undefined]).map(dato).join('')}<button class="btn btn-ghost" type="button" data-dato-mas>${ico('plus', 'ico-sm')}Otro dato</button></div></div>
      <div class="pe-dos">${linea('pe-resp', 'Fórmula de la respuesta', q?.answer ?? '', 'Ej. m*a   o   raiz(2*9.8*h)')}${margen(q, 2)}${unidades(q)}</div><p class="pe-prueba" aria-live="polite"></p>`;
    case 'Fórmula química': return linea('pe-resp', 'Fórmula correcta', q?.answer ?? '', 'Ej. H2SO4');
    case 'Balancear ecuación': return linea('pe-resp', 'Ecuación ya balanceada', q?.answer ?? '', 'Ej. 2 H2 + O2 -> 2 H2O') + '<p class="pe-prueba" aria-live="polite"></p>';
    case 'Etiquetar imagen': return `<div class="fld"><span>Sube la imagen y toca cada parte que deben nombrar.</span><div class="pe-mapa"></div><ol class="pe-ets">${(q?.etiquetas ?? []).map(etiqueta).join('')}</ol></div>`;
    case 'Respuesta libre': return `<label class="fld">Qué debe tener una buena respuesta<textarea class="pe-guia" rows="2" placeholder="Solo lo ves tú al calificar">${esc(q?.answer ?? '')}</textarea></label><label class="check"><input type="checkbox" class="pe-foto"${q?.foto === false ? '' : ' checked'}>Puede mandar foto de su procedimiento</label>`;
    default: return linea('pe-resp', 'Respuesta correcta', q?.answer ?? '', 'Si aceptas varias, sepáralas con |');
  }
}

export function editorPregunta(q?: BankQuestion, encuesta = false, nuevo: Tipo = 'Opción múltiple'): string {
  const tipo = q?.type ?? nuevo, op = ([v, t]: [string, string]) => `<option value="${v}"${v === tipo ? ' selected' : ''}>${t}</option>`;
  const tipos = encuesta ? ([['Opción múltiple', 'Elegir una opción'], ['Respuesta corta', 'Respuesta libre']] as [string, string][]).map(op).join('') : GRUPOS.map(([g, xs]) => `<optgroup label="${g}">${xs.map((x) => op([x[0], x[0]])).join('')}</optgroup>`).join('');
  const img = q?.imagen, elegirTipo = `<label class="fld">Tipo de pregunta<select class="pe-tipo">${tipos}</select>${encuesta ? '' : `<span class="hint pe-ayuda">${ayuda(tipo)}</span>`}</label>`;
  return `<div class="pe${encuesta ? '' : ' pe-2'}" data-id="${q?.id ?? ''}" data-encuesta="${encuesta ? 1 : ''}"${img ? ` data-img="${esc(JSON.stringify(img))}"` : ''}>
    <div class="pe-l">${encuesta ? elegirTipo : ''}<label class="fld">Pregunta<textarea class="pe-texto" rows="2" placeholder="Escribe la pregunta…">${esc(q?.text ?? '')}</textarea></label>
    ${encuesta ? '' : `<span class="pp-fmt"><button type="button" data-indice="_">X<sub>2</sub></button><button type="button" data-indice="^">X<sup>2</sup></button>${botonEcuacion()}${['°', 'Δ', '→', '⇌', 'µ', 'Ω', '±'].map((s) => `<button type="button" data-simbolo="${s}">${s}</button>`).join('')}</span><div class="pe-ve" hidden></div>`}
    <div class="pe-cuerpo">${cuerpo(tipo, q, encuesta)}</div></div>
    ${encuesta ? '' : `<div class="pe-r">${elegirTipo}${linea('pe-pts', 'Puntaje', String(q?.puntos ?? 1).replace('.', ','), '1', NUM)}
    <div class="fld"><span>Imagen</span><div class="pe-imagen"><label class="btn btn-ghost">${ico('foto', 'ico-sm')}<span>${img ? 'Cambiar imagen' : 'Agregar imagen'}</span><input type="file" class="pe-img" accept="image/*"></label><span class="pe-img-n">${esc(img?.name ?? '')}</span><button class="icon-btn" type="button" data-img-menos aria-label="Quitar imagen"${img ? '' : ' hidden'}>${ico('trash', 'ico-sm')}</button></div></div>
    <label class="fld">Explicación<textarea class="pe-exp" rows="3" placeholder="La ven con sus resultados: por qué es así">${esc(q?.explicacion ?? '')}</textarea></label>
    ${q ? `<label class="check"><input type="checkbox" class="pe-anula"${q.anulada ? ' checked' : ''}>Anular: todos reciben el puntaje</label>` : ''}</div>`}
    <p class="pa-error" role="alert" hidden></p></div>`;
}

/** Lo escrito, o null si falta algo (con el aviso a la vista). */
export function leerPregunta(raiz: ParentNode, previa?: BankQuestion): BankQuestion | null {
  const pe = raiz.querySelector<HTMLElement>('.pe')!, encuesta = !!pe.dataset.encuesta;
  const mal = (t: string) => { const e = pe.querySelector<HTMLElement>('.pa-error')!; e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); return null; };
  const v = (s: string) => pe.querySelector<HTMLInputElement>(s)?.value.trim() ?? '';
  const type = v('.pe-tipo') as Tipo, text = v('.pe-texto');
  if (!text) return mal('Escribe la pregunta.');
  const q: BankQuestion = { id: previa?.id ?? `q${Date.now()}`, unit: previa?.unit ?? 1, type, text, answer: '', difficulty: previa?.difficulty ?? 'Media', usedIn: 0 };
  const xs = [...pe.querySelectorAll('.pe-op')].map((o) => ({ t: o.querySelector<HTMLInputElement>('input[type=text]')!.value.trim(), ok: !!o.querySelector<HTMLInputElement>('[name=pe-ok]')?.checked })).filter((o) => o.t), repetidas = new Set(xs.map((o) => o.t)).size < xs.length;
  if (type === 'Opción múltiple' || type === 'Varias correctas') {
    q.options = xs.map((o) => o.t);
    if (xs.length < 2) return mal('Escribe al menos dos opciones.');
    if (repetidas) return mal('Hay dos opciones iguales.');
    if (type === 'Varias correctas') { q.correctas = xs.filter((o) => o.ok).map((o) => o.t); if (!q.correctas.length) return mal('Marca cuáles son las correctas.'); } else {
      q.answer = xs.find((o) => o.ok)?.t ?? '';
      if (!encuesta && !q.answer) return mal('Marca cuál es la opción correcta.');
    }
  }
  if (encuesta) return q;
  if (pe.dataset.img) q.imagen = JSON.parse(pe.dataset.img) as Adjunto;
  if (type === 'Ordenar') { q.orden = xs.map((o) => o.t); if (xs.length < 3) return mal('Escribe al menos tres pasos.'); if (repetidas) return mal('Hay dos pasos iguales.'); }
  if (type === 'Relacionar') {
    q.pares = leerFilas(pe);
    if (q.pares.length < 2 || q.pares.some((p) => !p[0] || !p[1])) return mal('Completa al menos dos parejas.');
    if (new Set(q.pares.map((p) => plano(p[1]))).size < q.pares.length) return mal('Hay dos parejas iguales.');
  }
  if (type === 'Completar' && enEcuaciones(text, (x) => (x.includes('[[') ? '\0' : x)).includes('\0')) return mal('Deja el espacio [[ ]] fuera de la ecuación.');
  if (type === 'Completar' && !/\[\[.+?\]\]/.test(text)) return mal('Falta marcar al menos un espacio con [[ ]].');
  if (type === 'Verdadero / Falso') { q.answer = pe.querySelector<HTMLInputElement>('[name=pe-ok]:checked')?.value ?? ''; if (!q.answer) return mal('Marca si es verdadero o falso.'); }
  if (type === 'Respuesta libre') { q.answer = v('.pe-guia'); q.foto = pe.querySelector<HTMLInputElement>('.pe-foto')!.checked; }
  if (['Respuesta corta', 'Numérica', 'Calculada', 'Fórmula química', 'Balancear ecuación'].includes(type)) { q.answer = v('.pe-resp'); if (!q.answer) return mal(type === 'Calculada' ? 'Falta la fórmula.' : 'Falta la respuesta correcta.'); }
  if (type === 'Numérica' && isNaN(numero(q.answer))) return mal('La respuesta debe ser un número.');
  if (type === 'Balancear ecuación') { const m = revisarEcuacion(q.answer); if (m) return mal(m); }
  if (type === 'Fórmula química' && !Object.keys(atomos(q.answer.split('|')[0])).length) return mal('Escribe la fórmula con sus mayúsculas, por ejemplo H2SO4.');
  if (type === 'Numérica' || type === 'Calculada') {
    q.tolerancia = numero(v('.pe-tol') || '0'); q.unidad = v('.pe-uni') || undefined; q.otrasUnidades = v('.pe-otras').split(',').map((x) => x.trim()).filter((x) => x && x !== q.unidad);
    if (!(q.tolerancia >= 0 && q.tolerancia <= 50)) return mal('El margen de error va de 0 a 50 %.');
    if (q.otrasUnidades.length && !q.unidad) return mal('Escribe cuál es la unidad correcta.');
  }
  if (type === 'Calculada') {
    q.vars = leerDatos(pe);
    const llaves = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), suelto = enEcuaciones(text, () => ''), usados = [...new Set([...llaves(suelto), ...llaves(text).filter((n) => q.vars!.some((x) => x.n === n))])], falta = usados.find((n) => !q.vars!.some((x) => x.n === n));
    if (!q.vars.length || q.vars.some((x) => !(x.max >= x.min && x.paso > 0))) return mal('Revisa los datos: “Hasta” no puede ser menor que “Desde”, y “De” debe ser mayor que cero.');
    if (!usados.length) return mal('Escribe los datos en la pregunta entre llaves, por ejemplo {m}.');
    if (falta) return mal(`Falta decir entre qué valores va {${falta}}.`);
    if (!probar(q)) return mal('La fórmula no se entiende o da un resultado imposible con algunos datos.');
  }
  if (type === 'Etiquetar imagen') {
    if (!q.imagen) return mal('Agrega la imagen.');
    q.etiquetas = [...pe.querySelectorAll<HTMLElement>('.pe-ets li')].map((l) => ({ x: Number(l.dataset.x), y: Number(l.dataset.y), t: l.querySelector('input')!.value.trim() }));
    if (q.etiquetas.length < 2 || q.etiquetas.some((e) => !e.t)) return mal('Toca al menos dos partes de la imagen y escribe su nombre.');
    if (new Set(q.etiquetas.map((e) => plano(e.t))).size < q.etiquetas.length) return mal('Hay dos partes con el mismo nombre.');
  }
  const puntos = numero(v('.pe-pts') || '1');
  if (!(puntos > 0 && puntos <= 20)) return mal('El puntaje va de más de 0 hasta 20.');
  if (puntos !== 1) q.puntos = puntos;
  if (v('.pe-exp')) q.explicacion = v('.pe-exp');
  if (pe.querySelector<HTMLInputElement>('.pe-anula')?.checked) q.anulada = true;
  return q;
}
const leerDatos = (pe: ParentNode) => [...pe.querySelectorAll('.pe-dato')].map((d) => { const x = (k: string) => d.querySelector<HTMLInputElement>(`[data-k=${k}]`)!.value.trim(); return { n: x('n'), min: numero(x('min')), max: numero(x('max')), paso: numero(x('paso')) }; }).filter((x) => x.n);
/** Prueba la fórmula en los extremos y al medio de cada dato: si alguno falla, un estudiante recibiría una pregunta sin respuesta. */
function probar(q: Pick<BankQuestion, 'answer' | 'vars'>): { d: Record<string, number>; r: number } | null {
  const en = (f: number) => Object.fromEntries((q.vars ?? []).map((x) => [x.n, x.min + x.paso * Math.round(((x.max - x.min) * f) / x.paso)]));
  const ok = [0, 0.5, 1].every((f) => isFinite(calcular(q.answer, en(f))));
  return ok ? { d: en(0.5), r: calcular(q.answer, en(0.5)) } : null;
}
const revisarEcuacion = (t: string): string => { const e = ecuacion(t); return !e ? 'Escribe la ecuación con una flecha: 2 H2 + O2 -> 2 H2O' : balanceada(e) ? '' : 'Esta ecuación todavía no está balanceada.'; };

// ---------- Botones del editor: valen en cualquier ventana ----------
function pintarMapa(pe: HTMLElement): void {
  const m = pe.querySelector('.pe-mapa');
  if (!m) return;
  if (!pe.dataset.img) { m.innerHTML = '<p class="hint">Todavía no hay imagen.</p>'; return; }
  const puntos = [...pe.querySelectorAll<HTMLElement>('.pe-ets li')].map((l, i) => `<i style="left:${l.dataset.x}%;top:${l.dataset.y}%">${i + 1}</i>`).join('');
  void urlDe(JSON.parse(pe.dataset.img) as Adjunto).then((u) => { m.innerHTML = u ? `<img src="${esc(u)}" alt="Toca una parte para numerarla" draggable="false">${puntos}` : '<p class="hint">Esta imagen se subió en otro equipo.</p>'; });
}
/** Después de dibujar el editor. */
export const vestirEditor = (raiz: ParentNode): void => { const pe = raiz.querySelector<HTMLElement>('.pe'); if (pe) { pintarMapa(pe); vistaPrevia(pe); } };
/** Con ecuaciones, la pregunta escrita no se entiende a simple vista: se muestra cómo le saldrá al estudiante. */
function comoQueda(pe: HTMLElement): void {
  const ve = pe.querySelector<HTMLElement>('.pe-ve');
  if (!ve) return;
  const t = pe.querySelector<HTMLTextAreaElement>('.pe-texto')!.value, xs = [...pe.querySelectorAll<HTMLInputElement>('.pe-op input[type=text], .pe-fila input[type=text]')].map((x) => x.value).filter(tieneEcuacion), exp = pe.querySelector<HTMLTextAreaElement>('.pe-exp')?.value ?? '';
  const h = [t, exp].filter(tieneEcuacion).map((x) => `<p>${rico(x)}</p>`).concat(xs.map((x) => `<p class="op">${rico(x)}</p>`)).join('');
  ve.hidden = !h; if (ve.dataset.h !== h) { ve.dataset.h = h; ve.innerHTML = h && `<small>Así se verá</small>${h}`; }
}
function vistaPrevia(pe: HTMLElement): void {
  comoQueda(pe);
  const p = pe.querySelector('.pe-prueba'), tipo = pe.querySelector<HTMLSelectElement>('.pe-tipo')!.value, t = pe.querySelector<HTMLInputElement>('.pe-resp')?.value.trim() ?? '';
  if (!p) return;
  if (!t) { p.textContent = ''; return; }
  if (tipo === 'Balancear ecuación') { p.textContent = revisarEcuacion(t) || `Balanceada: ${bonita(t).replace(/->/g, '→')}`; return; }
  const r = probar({ answer: t, vars: leerDatos(pe) });
  p.textContent = r ? `Ejemplo: con ${Object.entries(r.d).map(([n, x]) => `${n} = ${escribir(x, 6)}`).join(', ')}, la respuesta es ${escribir(r.r)}.` : 'Completa los datos para probar la fórmula.';
}
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement, b = (s: string) => el.closest<HTMLElement>(`[data-${s}]`), pe = el.closest<HTMLElement>('.pe');
  const mas = b('fila-mas'), om = b('op-mas'), dm = b('dato-mas'), foco = (x: Element) => x.previousElementSibling!.querySelector<HTMLInputElement>('input[type=text]')!.focus();
  if (mas) { mas.insertAdjacentHTML('beforebegin', fila(['', ''], mas.dataset.a!, mas.dataset.b!)); foco(mas); }
  b('fila-menos')?.closest('.pe-fila')!.remove();
  if (om) { om.insertAdjacentHTML('beforebegin', opcion('', false, om.parentElement!.dataset.marca as Marca)); foco(om); }
  b('op-menos')?.closest('.pe-op')!.remove();
  if (!pe) return;
  if (dm) { dm.insertAdjacentHTML('beforebegin', dato()); foco(dm); }
  if (b('dato-menos')) { el.closest('.pe-dato')!.remove(); vistaPrevia(pe); }
  if (b('et-menos')) { el.closest('li')!.remove(); pintarMapa(pe); }
  if (b('img-menos')) { delete pe.dataset.img; pe.querySelector('.pe-img-n')!.textContent = ''; b('img-menos')!.hidden = true; pintarMapa(pe); }
  if (el.matches('.pe-mapa img')) {
    const r = el.getBoundingClientRect(), n = (x: number) => Math.round(x * 1000) / 10;
    pe.querySelector('.pe-ets')!.insertAdjacentHTML('beforeend', etiqueta({ x: n((e.clientX - r.left) / r.width), y: n((e.clientY - r.top) / r.height), t: '' }));
    pintarMapa(pe); pe.querySelector<HTMLInputElement>('.pe-ets li:last-child input')!.focus();
  }
  const t = pe.querySelector<HTMLTextAreaElement>('.pe-texto')!, s = b('simbolo'), ind = b('indice'), sel = t.value.slice(t.selectionStart, t.selectionEnd);
  if (s) { t.setRangeText(s.dataset.simbolo!, t.selectionStart, t.selectionEnd, 'end'); t.focus(); }
  if (ind) { t.setRangeText(`${ind.dataset.indice}{${sel || '2'}}`, t.selectionStart, t.selectionEnd, 'end'); t.focus(); }
  if (b('hueco')) { if (sel.trim()) t.setRangeText(`[[${sel.trim()}]]`, t.selectionStart, t.selectionEnd, 'end'); t.focus(); }
});
document.addEventListener('input', (e) => { const pe = (e.target as HTMLElement).closest<HTMLElement>('.pe'); if (pe) vistaPrevia(pe); });
document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement, pe = el.closest<HTMLElement>('.pe');
  if (!pe) return;
  if (el.classList.contains('pe-tipo')) {
    pe.querySelector('.pe-cuerpo')!.innerHTML = cuerpo(el.value as Tipo, undefined, !!pe.dataset.encuesta);
    const h = pe.querySelector('.pe-ayuda'); if (h) h.textContent = ayuda(el.value as Tipo);
    vestirEditor(pe.parentElement!);
  }
  const f = el.classList.contains('pe-img') ? el.files?.[0] : undefined;
  if (f) {
    el.value = '';
    const err = pe.querySelector<HTMLElement>('.pa-error')!, di = (t: string) => { err.textContent = t; err.hidden = !t; };
    if (clase({ id: '', name: f.name, size: f.size, type: f.type }) !== 'imagen') { di('Elige una foto o imagen JPG, PNG o WebP.'); return; }
    guardarArchivo(f).then((a) => { di(''); pe.dataset.img = JSON.stringify(a); pe.querySelector('.pe-img-n')!.textContent = a.name; pe.querySelector<HTMLElement>('[data-img-menos]')!.hidden = false; pintarMapa(pe); }, () => di('No se pudo guardar la imagen: el navegador no tiene espacio.'));
  }
});

/** Orden mezclado pero estable, para que la pareja correcta no quede enfrente. */
export const mezclar = <T,>(xs: T[]): T[] => { const r = xs.map((x, i) => ({ x, k: (i * 7 + 3) % (xs.length || 1), i })).sort((a, b) => a.k - b.k || b.i - a.i).map((y) => y.x); return r.every((x, i) => x === xs[i]) ? [...r.slice(1), ...r.slice(0, 1)] : r; };
