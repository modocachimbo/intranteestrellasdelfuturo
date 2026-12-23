/* Ecuaciones con KaTeX. En el texto van entre signos de dólar: $\frac{m}{V}$ en la línea, $$…$$ en su propia línea.
   Quien dibuja una pantalla solo pone la marca (marca()); aquí se convierten todas, y KaTeX se descarga recién con la primera. */
import { esc } from '../render';

// Como un precio ("$5 y $10") también lleva el signo, la ecuación no empieza ni termina con espacio y después no sigue un número
const ECUACION = /\$\$([\s\S]+?)\$\$|\$([^\s$](?:(?:\\.|[^$\\\n])*?[^\s$\\])?)\$(?!\d)/g;
export const marca = (tex: string, grande = false): string => (grande ? `<span class="ec bloque" data-ec="${esc(tex.trim())}">${esc(tex)}</span>` : `<span class="ec" data-ec="${esc(tex)}">${esc(tex)}</span>`);
/** Pasa por `f` el texto común y deja marcadas las ecuaciones. */
export function conEcuaciones(t: string, f: (s: string) => string): string {
  let h = '', i = 0;
  for (const m of t.matchAll(ECUACION)) { h += f(t.slice(i, m.index)) + marca(m[1] ?? m[2], m[1] !== undefined); i = m.index! + m[0].length; }
  return h + f(t.slice(i));
}
export const tieneEcuacion = (t: string): boolean => t.search(ECUACION) >= 0;
/** Cambia solo lo que está dentro de las ecuaciones. */
export const enEcuaciones = (t: string, f: (s: string) => string): string => t.replace(ECUACION, (x) => f(x));
/** Cambia solo lo que está fuera de ellas. */
export function conTexto(t: string, f: (s: string) => string): string {
  let r = '', i = 0;
  for (const m of t.matchAll(ECUACION)) { r += f(t.slice(i, m.index)) + m[0]; i = m.index! + m[0].length; }
  return r + f(t.slice(i));
}
/** La ecuación donde está el cursor, para corregirla. */
export function ecuacionEn(t: string, i: number): { de: number; a: number; tex: string; grande: boolean } | null {
  for (const m of t.matchAll(ECUACION)) if (i > m.index! && i < m.index! + m[0].length) return { de: m.index!, a: m.index! + m[0].length, tex: (m[1] ?? m[2]).trim(), grande: m[1] !== undefined };
  return null;
}

interface Katex { render(tex: string, el: HTMLElement, o: object): void }
const katex = () => (window as unknown as { katex?: Katex }).katex;
const CARPETA = 'assets/vendor/katex/';
let carga: Promise<void> | null = null;
const guion = (n: string) => new Promise<void>((ok, mal) => { const s = document.createElement('script'); s.src = CARPETA + n; s.onload = () => ok(); s.onerror = () => { s.remove(); mal(new Error(n)); }; document.head.append(s); });
export function cargarKatex(): Promise<void> {
  if (!carga) {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${CARPETA}katex.min.css` });
    const estilo = new Promise<void>((ok, mal) => { l.onload = () => ok(); l.onerror = () => { l.remove(); mal(new Error('estilo')); }; });
    document.head.append(l);
    carga = Promise.all([estilo, guion('katex.min.js').then(() => guion('mhchem.min.js'))]).then(() => undefined);
    carga.catch(() => { carga = null; });
  }
  return carga;
}
/** Dibuja una ecuación. Devuelve qué está mal escrito, o vacío. */
export function dibujar(el: HTMLElement, tex: string, grande: boolean): string {
  const o = { displayMode: grande, macros: { '□': '\\square' }, strict: false, maxSize: 20, maxExpand: 500 };
  try { katex()!.render(tex, el, { ...o, throwOnError: true }); return ''; } catch (e) {
    katex()!.render(tex, el, { ...o, throwOnError: false, errorColor: 'currentColor' });
    return e instanceof Error ? e.message : 'error';
  }
}
/** Convierte las marcas que haya. Si no hay internet, queda a la vista lo que se escribió. */
export async function pintarEcuaciones(raiz: ParentNode = document): Promise<void> {
  if (!raiz.querySelector('.ec:not([data-lista])')) return;
  if (!katex()) try { await cargarKatex(); } catch { return; }
  await carga;
  raiz.querySelectorAll<HTMLElement>('.ec:not([data-lista])').forEach((x) => { x.dataset.lista = dibujar(x, x.dataset.ec ?? '', x.classList.contains('bloque')) ? 'mal' : '1'; });
}
// Una sola vigilancia para todas las pantallas: lo que se agregue con ecuaciones se convierte antes de verse
new MutationObserver((xs) => { if (xs.some((x) => x.addedNodes.length)) void pintarEcuaciones(); }).observe(document.documentElement, { childList: true, subtree: true });
void pintarEcuaciones();
