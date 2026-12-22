/* Lo que el estudiante hace dentro del aula: rendir un examen, resolver un crucigrama, relacionar, repasar con tarjetas.
   En la intranet del profesor sirve para probarlo; el resultado se ve en el momento y no se guarda. */
import { ico } from '../core/icons';
import { corregir, mezclar, responder, respuesta } from './preguntas';
import { esc } from './render';
import type { Activity, BankQuestion, Juego, Par } from './types';

export const JUEGOS: Record<Juego, [string, string]> = {
  relacionar: ['Relacionar', 'Une cada término con su pista'],
  crucigrama: ['Crucigrama', 'Se arma solo con tus palabras'],
  tarjetas: ['Tarjetas', 'Para repasar: se voltean al tocarlas'],
};

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => r.querySelector(s) as T | null;
let reloj = 0;
/** Avisa el resultado (0 a 20; sin nota en las tarjetas) y los minutos. Vacío cuando solo se prueba o practica. */
export type Fin = (nota: number | undefined, min: number) => void;
let alFin: Fin | undefined, empezo = 0, contado = false;
const listo = (n?: number) => { if (!contado) { contado = true; alFin?.(n, Math.max(1, Math.round((Date.now() - empezo) / 60000))); } };
const nota20 = (x: number) => Math.round(x * 20);
const cierre = (n: number, texto: string) => `<div class="ex-fin" role="status" tabindex="-1"><b class="grade ${n >= 18 ? 'g-ad' : n >= 14 ? 'g-a' : n >= 11 ? 'g-b' : 'g-c'}">${n}</b><div><h2>${n >= 14 ? '¡Muy bien!' : n >= 11 ? 'Vas en camino' : 'Hay que repasar'}</h2><p>${texto}</p></div><button class="btn btn-ghost" type="button" ${alFin ? 'data-seguir' : 'data-otra'}>${alFin ? 'Continuar' : `${ico('undo', 'ico-sm')}Intentar otra vez`}</button></div>`;

/** Pone la actividad en la página y la deja lista para usarse. */
export function iniciar(caja: HTMLElement, a: Activity, preguntas: BankQuestion[], fin?: Fin): void {
  clearInterval(reloj); alFin = fin; empezo = Date.now(); contado = false;
  caja.hidden = false;
  if (a.type === 'quiz') examen(caja, a, preguntas);
  else if (a.juego === 'crucigrama') crucigrama(caja, a.pares ?? []);
  else if (a.juego === 'tarjetas') tarjetas(caja, a.pares ?? []);
  else relacionar(caja, a.pares ?? []);
  caja.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-otra]')) iniciar(caja, a, preguntas, fin); };
  caja.scrollIntoView({ block: 'nearest' });
}

// ---------- Examen ----------
function examen(caja: HTMLElement, a: Activity, qs: BankQuestion[]): void {
  caja.innerHTML = `<form class="card card-pad ex" novalidate><div class="ex-barra"><b>${qs.length} preguntas</b><span class="ex-hechas">0 respondidas</span><span class="ex-reloj">${ico('timer', 'ico-sm')}<span></span></span></div>
    <ol class="ex-lista">${qs.map(responder).join('')}</ol><button class="btn btn-primary" type="submit">${ico('checkc', 'ico-sm')}Terminar</button></form>`;
  const f = $<HTMLFormElement>('form', caja)!, t = $('.ex-reloj span', caja)!, fin = Date.now() + (a.minutes ?? 20) * 60000;
  const pinta = () => { const s = Math.max(0, Math.round((fin - Date.now()) / 1000)); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!f.isConnected) clearInterval(reloj); else if (!s) terminar(); };
  const terminar = () => {
    clearInterval(reloj);
    const d = new FormData(f), r = qs.map((q, i) => corregir(q, i, d)), bien = r.reduce((n, x) => n + x.bien, 0), todas = r.filter((x) => x.bien === 1).length;
    r.forEach((x, i) => {
      const li = $(`[data-q="${i}"]`, caja)!;
      li.classList.add(x.bien === 1 ? 'bien' : 'mal');
      li.insertAdjacentHTML('beforeend', `<p class="ex-res">${ico(x.bien === 1 ? 'checkc' : 'close', 'ico-sm')}<span>${x.bien === 1 ? 'Correcto' : `${x.marcada ? (x.bien ? 'En parte. ' : '') : 'Sin responder. '}Respuesta: <b>${esc(respuesta(qs[i]))}</b>`}</span></p>`);
    });
    f.querySelectorAll('input,select').forEach((x) => { (x as HTMLInputElement).disabled = true; });
    $('[type=submit]', f)!.remove(); $('.ex-barra', f)!.remove();
    caja.insertAdjacentHTML('afterbegin', cierre(nota20(qs.length ? bien / qs.length : 0), `${todas} de ${qs.length} correctas.`));
    listo(nota20(qs.length ? bien / qs.length : 0));
    $('.ex-fin', caja)!.focus(); caja.scrollIntoView({ block: 'start' }); window.scrollBy(0, -140);
  };
  f.addEventListener('input', () => { const d = new FormData(f); $('.ex-hechas', f)!.textContent = `${qs.filter((q, i) => corregir(q, i, d).marcada).length} respondidas`; });
  f.addEventListener('submit', (e) => { e.preventDefault(); terminar(); });
  pinta(); reloj = window.setInterval(pinta, 1000);
}

// ---------- Relacionar ----------
function relacionar(caja: HTMLElement, pares: Par[]): void {
  const boton = (t: string, k: number, lado: string) => `<button type="button" data-${lado}="${k}" aria-pressed="false">${esc(t)}</button>`;
  caja.innerHTML = `<section class="card card-pad ju"><p class="ju-ayuda">Toca un término y después su pareja.</p><div class="ju-rel"><div>${pares.map((p, k) => boton(p[0], k, 'izq')).join('')}</div><div>${mezclar(pares.map((p, k) => ({ p, k }))).map(({ p, k }) => boton(p[1], k, 'der')).join('')}</div></div><p class="sr-only" role="status"></p></section>`;
  let izq: HTMLElement | null = null, der: HTMLElement | null = null, bien = 0, mal = 0;
  $('.ju-rel', caja)!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b || b.classList.contains('bien')) return;
    const esIzq = 'izq' in b.dataset, antes = esIzq ? izq : der;
    antes?.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true');
    if (esIzq) izq = b; else der = b;
    if (!izq || !der) return;
    const par = [izq, der], ok = izq.dataset.izq === der.dataset.der, est = $('[role=status]', caja)!;
    izq = der = null;
    par.forEach((x) => { x.setAttribute('aria-pressed', 'false'); x.classList.add(ok ? 'bien' : 'mal'); });
    if (ok) bien++; else { mal++; setTimeout(() => par.forEach((x) => x.classList.remove('mal')), 700); }
    est.textContent = ok ? 'Correcto' : 'No es su pareja';
    if (bien === pares.length) { listo(nota20(bien / (bien + mal))); $('.ju-ayuda', caja)!.remove(); caja.insertAdjacentHTML('afterbegin', cierre(nota20(bien / (bien + mal)), mal ? `Las uniste todas con ${mal} ${mal === 1 ? 'error' : 'errores'}.` : 'Las uniste todas sin errores.')); $('.ex-fin', caja)!.focus(); }
  });
}

// ---------- Tarjetas ----------
function tarjetas(caja: HTMLElement, pares: Par[]): void {
  let i = 0, vuelta = false;
  const pinta = (foco = '') => {
    if (i === pares.length - 1) listo();
    caja.innerHTML = `<section class="card card-pad ju"><button class="ju-tarjeta${vuelta ? ' vuelta' : ''}" type="button" aria-live="polite"><small>${vuelta ? 'Significado' : 'Término'}</small><b>${esc(pares[i][vuelta ? 1 : 0])}</b><span>Toca para ${vuelta ? 'ver el término' : 'ver el significado'}</span></button>
      <div class="ju-pie"><button class="btn btn-ghost" type="button" data-ir="-1"${i ? '' : ' disabled'}>Anterior</button><b>${i + 1} de ${pares.length}</b><button class="btn btn-primary" type="button" data-ir="1"${i < pares.length - 1 ? '' : ' disabled'}>Siguiente</button></div></section>`;
    $('.ju-tarjeta', caja)!.onclick = () => { vuelta = !vuelta; pinta('.ju-tarjeta'); };
    caja.querySelectorAll<HTMLElement>('[data-ir]').forEach((b) => { b.onclick = () => { i += Number(b.dataset.ir); vuelta = false; pinta(`[data-ir="${b.dataset.ir}"]`); }; });
    if (foco) $(foco, caja)?.focus();
  };
  pinta();
}

// ---------- Crucigrama ----------
const letras = (s: string) => s.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ0-9]/g, '');
interface Puesta { w: string; pista: string; f: number; c: number; v: boolean; n: number }
/** Cruza las palabras por sus letras; la que no cruza con ninguna va suelta debajo. */
export function armar(pares: Par[]): Puesta[] {
  const xs = pares.map(([t, pista]) => ({ w: letras(t), pista })).filter((x) => x.w.length > 1).sort((a, b) => b.w.length - a.w.length);
  const m = new Map<string, string>(), out: Puesta[] = [], k = (f: number, c: number) => `${f},${c}`;
  const cabe = (w: string, f: number, c: number, v: boolean): number => {
    const [df, dc] = v ? [1, 0] : [0, 1];
    if (m.has(k(f - df, c - dc)) || m.has(k(f + df * w.length, c + dc * w.length))) return 0;
    let cruces = 0;
    for (let i = 0; i < w.length; i++) {
      const y = f + df * i, x = c + dc * i, ya = m.get(k(y, x));
      if (ya) { if (ya !== w[i]) return 0; cruces++; } else if (m.has(k(y + dc, x + df)) || m.has(k(y - dc, x - df))) return 0;
    }
    return cruces === w.length ? 0 : cruces;
  };
  const poner = (x: { w: string; pista: string }, f: number, c: number, v: boolean) => { [...x.w].forEach((l, i) => m.set(k(f + (v ? i : 0), c + (v ? 0 : i)), l)); out.push({ ...x, f, c, v, n: 0 }); };
  const lados = () => { const p = [...m.keys()].map((s) => s.split(',').map(Number)); return { f0: Math.min(...p.map((q) => q[0])), f1: Math.max(...p.map((q) => q[0])), c0: Math.min(...p.map((q) => q[1])), c1: Math.max(...p.map((q) => q[1])) }; };
  let cola = xs;
  while (cola.length) {
    const quedan: typeof xs = [];
    for (const x of cola) {
      if (!out.length) { poner(x, 0, 0, false); continue; }
      let mejor: { f: number; c: number; v: boolean; p: number } | null = null;
      for (const [s, l] of [...m]) for (let i = 0; i < x.w.length; i++) if (x.w[i] === l) for (const v of [true, false]) {
        const [y, z] = s.split(',').map(Number), f = v ? y - i : y, c = v ? z : z - i, n = cabe(x.w, f, c, v);
        if (!n) continue;
        const b = lados(), alto = Math.max(b.f1, v ? f + x.w.length - 1 : f) - Math.min(b.f0, f), ancho = Math.max(b.c1, v ? c : c + x.w.length - 1) - Math.min(b.c0, c), p = n * 20 - alto - ancho - Math.max(0, ancho - 13) * 5;
        if (!mejor || p > mejor.p) mejor = { f, c, v, p };
      }
      if (mejor) poner(x, mejor.f, mejor.c, mejor.v); else quedan.push(x);
    }
    if (quedan.length === cola.length) { const b = lados(); poner(quedan.shift()!, b.f1 + 2, b.c0, false); }
    cola = quedan;
  }
  if (!out.length) return out;
  const b = lados(), nums = new Map<string, number>();
  out.forEach((x) => { x.f -= b.f0; x.c -= b.c0; });
  out.sort((x, y) => x.f - y.f || x.c - y.c || Number(x.v) - Number(y.v));
  out.forEach((x) => { const s = k(x.f, x.c); if (!nums.has(s)) nums.set(s, nums.size + 1); x.n = nums.get(s)!; });
  return out;
}
function crucigrama(caja: HTMLElement, pares: Par[]): void {
  const ps = armar(pares), alto = Math.max(...ps.map((p) => (p.v ? p.f + p.w.length : p.f + 1))), ancho = Math.max(...ps.map((p) => (p.v ? p.c + 1 : p.c + p.w.length)));
  const casillas = new Map<string, { l: string; n?: number }>();
  for (const p of ps) [...p.w].forEach((l, i) => { const s = `${p.f + (p.v ? i : 0)},${p.c + (p.v ? 0 : i)}`, x = casillas.get(s) ?? { l }; if (!i) x.n = p.n; casillas.set(s, x); });
  const pistas = (v: boolean, t: string) => { const xs = ps.filter((p) => p.v === v); return xs.length ? `<div><h3>${t}</h3><ol>${xs.map((p) => `<li value="${p.n}" data-p="${ps.indexOf(p)}"><button type="button">${esc(p.pista)} <small>(${p.w.length})</small></button></li>`).join('')}</ol></div>` : ''; };
  caja.innerHTML = `<section class="card card-pad ju"><div class="ju-cruz"><div class="ju-reja" style="--c:${ancho};--f:${alto}">${[...casillas].map(([s, x]) => { const [f, c] = s.split(',').map(Number); return `<span style="grid-area:${f + 1}/${c + 1}">${x.n ? `<i>${x.n}</i>` : ''}<input type="text" maxlength="1" data-s="${s}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Fila ${f + 1}, columna ${c + 1}"></span>`; }).join('')}</div>
    <div class="ju-pistas">${pistas(false, 'Horizontales')}${pistas(true, 'Verticales')}</div></div><button class="btn btn-primary" type="button" data-revisar>${ico('checkc', 'ico-sm')}Comprobar</button></section>`;
  const en = (f: number, c: number) => $<HTMLInputElement>(`[data-s="${f},${c}"]`, caja);
  let vertical = false;
  const casilla = (p: Puesta, i: number) => en(p.f + (p.v ? i : 0), p.c + (p.v ? 0 : i));
  const deCelda = (el: HTMLElement) => { const [f, c] = el.dataset.s!.split(',').map(Number); const son = ps.filter((p) => (p.v ? p.c === c && f >= p.f && f < p.f + p.w.length : p.f === f && c >= p.c && c < p.c + p.w.length)); return { f, c, p: son.find((p) => p.v === vertical) ?? son[0] }; };
  const marca = (el: HTMLElement) => { const { p } = deCelda(el); vertical = p.v; caja.querySelectorAll('.en').forEach((x) => x.classList.remove('en')); for (let i = 0; i < p.w.length; i++) casilla(p, i)!.classList.add('en'); $(`[data-p="${ps.indexOf(p)}"]`, caja)!.classList.add('en'); };
  const reja = $('.ju-reja', caja)!;
  reja.addEventListener('focusin', (e) => { marca(e.target as HTMLElement); (e.target as HTMLInputElement).select(); });
  reja.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement; el.value = letras(el.value).slice(-1); el.classList.remove('bien', 'mal');
    if (el.value) { const { f, c } = deCelda(el); en(f + (vertical ? 1 : 0), c + (vertical ? 0 : 1))?.focus(); }
  });
  reja.addEventListener('keydown', (e) => {
    const el = e.target as HTMLInputElement, { f, c } = deCelda(el), d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, number[]>)[e.key];
    if (d) { e.preventDefault(); vertical = d[0] !== 0; en(f + d[0], c + d[1])?.focus(); }
    if (e.key === 'Backspace' && !el.value) { e.preventDefault(); const x = en(f - (vertical ? 1 : 0), c - (vertical ? 0 : 1)); if (x) { x.value = ''; x.focus(); } }
  });
  $('.ju-pistas', caja)!.addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li) { const p = ps[Number(li.dataset.p)]; vertical = p.v; casilla(p, 0)!.focus(); marca(casilla(p, 0)!); } });
  $('[data-revisar]', caja)!.addEventListener('click', () => {
    casillas.forEach((x, s) => { const i = $<HTMLInputElement>(`[data-s="${s}"]`, caja)!; i.classList.toggle('bien', i.value === x.l); i.classList.toggle('mal', !!i.value && i.value !== x.l); });
    const ok = ps.filter((p) => [...p.w].every((l, i) => casilla(p, i)!.value === l)).length;
    contado = false; listo(nota20(ok / ps.length));   // se puede corregir y volver a comprobar: vale la mejor
    $('.ex-fin', caja)?.remove();
    caja.insertAdjacentHTML('afterbegin', cierre(nota20(ok / ps.length), `${ok} de ${ps.length} palabras correctas.${ok < ps.length ? ' Corrige las casillas en rojo.' : ''}`)); $('.ex-fin', caja)!.focus();
  });
}
