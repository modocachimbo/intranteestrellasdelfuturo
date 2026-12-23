/* Una hoja de la pizarra: tres columnas de texto (o una página de PDF) y lo escrito a mano encima.
   El texto se guarda limpio: solo las etiquetas y clases de esta lista. */
import { urlDe } from '../archivos';
import { loadPdfjs } from '../pdfink';
import { pintarEcuaciones } from '../ecuaciones/motor';
import { esc } from '../render';
import type { Activity, Adjunto, Hoja, Trazo } from '../types';
import { DIBUJOS } from './dibujos';

/** Medidas de la hoja, para los trazos. */
export const ANCHO = 1600, ALTO = 900;
/** Letra que guarda cada color, su tono (el de _pizarra.scss) y su nombre. */
export const COLORES: [string, string, string][] = [['n', '#F4F1FF', 'Blanco'], ['r', '#FF8A8A', 'Rojo'], ['a', '#8CC4FF', 'Celeste'], ['v', '#C6E000', 'Lima'], ['o', '#FFC800', 'Dorado']];
/** Lo que va al pie de cada hoja. */
export interface Pie { profe: string; curso: string; grado: string }

const TAGS = new Set(['H1', 'H2', 'H3', 'P', 'UL', 'LI', 'B', 'U', 'I', 'SUP', 'SUB', 'BR', 'SPAN', 'DIV', 'FIGURE']);
const CLASES = new Set(['n', 'r', 'a', 'v', 'o', 'caja', 'nu', 'nu-i', 'nu-d', 'fr']);
const aHex = (c: string) => { const m = /rgba?\((\d+), ?(\d+), ?(\d+)/.exec(c); return (m ? '#' + m.slice(1, 4).map((x) => Number(x).toString(16).padStart(2, '0')).join('') : c).toLowerCase(); };
function limpiarNodo(n: Node): string {
  if (n.nodeType === 3) return esc(n.textContent ?? '');
  if (!(n instanceof HTMLElement)) return '';
  if (n.tagName === 'FIGURE') {
    const d = n.dataset.dibujo, i = n.dataset.img;
    return d && Object.keys(DIBUJOS).includes(d) ? `<figure data-dibujo="${d}"></figure>` : i ? `<figure data-img="${esc(i)}"></figure>` : '';
  }
  if (n.dataset.ec) { const g = n.classList.contains('bloque'), t = g ? 'div' : 'span'; return `<${t} class="ec${g ? ' bloque' : ''}" data-ec="${esc(n.dataset.ec)}">${esc(n.dataset.ec)}</${t}>`; }
  const dentro = [...n.childNodes].map(limpiarNodo).join('');
  if (n.tagName === 'FONT') { const c = COLORES.find((x) => x[1].toLowerCase() === aHex(n.getAttribute('color') ?? '')); return c ? `<span class="${c[0]}">${dentro}</span>` : dentro; }
  const tag = { STRONG: 'B', EM: 'I' }[n.tagName] ?? n.tagName;
  if (!TAGS.has(tag)) return dentro;
  if (tag === 'BR') return '<br>';
  const cl = [...n.classList].filter((c) => CLASES.has(c)).join(' '), t = tag.toLowerCase();
  if ((tag === 'SPAN' && !cl) || (tag === 'P' && !dentro)) return dentro;
  return `<${t}${cl ? ` class="${cl}"` : ''}>${dentro}</${t}>`;
}
/** Deja solo el texto y el formato permitidos. */
export function limpiar(html: string): string {
  const d = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  return [...d.body.childNodes].map(limpiarNodo).join('');
}

export const hojaNueva = (titulo = ''): Hoja => ({ id: `h${Date.now()}${Math.random().toString(36).slice(2, 5)}`, cols: [titulo ? `<h1>${esc(titulo.toUpperCase())}</h1><p><br></p>` : '<p><br></p>', '<p><br></p>', '<p><br></p>'] });
export const hojasDe = (a: Activity): Hoja[] => (a.pizarra?.length ? a.pizarra : [hojaNueva(a.name)]);

export function trazoSvg(t: Trazo): string {
  const p = t.p; if (p.length < 2) return '';
  let d = `M${p[0]} ${p[1]}`;
  if (p.length === 2) d += 'l.1 0';
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  if (p.length > 2) d += `L${p[p.length - 2]} ${p[p.length - 1]}`;
  return `<path d="${d}" style="stroke:var(--pz-${COLORES.some((x) => x[0] === t.c) ? t.c : 'n'})" stroke-width="${Number(t.g) || 5}"${t.marca ? ' class="marca"' : ''}/>`;
}
export const tinta = (h: Hoja) => `<svg class="pz-tinta" viewBox="0 0 ${ANCHO} ${ALTO}" aria-hidden="true">${(h.trazos ?? []).map(trazoSvg).join('')}</svg>`;

/** La hoja completa. Con `editar`, sus columnas se pueden escribir. */
export function hojaHtml(h: Hoja, pie: Pie, editar = false): string {
  const dentro = h.fondo ? `<div class="pz-fondo" data-fondo="${esc(h.fondo.adj.id)}" data-pag="${h.fondo.pag}"></div>`
    : `<div class="pz-cols">${h.cols.map((c, i) => `<div class="pz-col"${editar ? ` contenteditable="true" role="textbox" aria-multiline="true" aria-label="Columna ${i + 1}" spellcheck="false"` : ''} data-col="${i}">${limpiar(c)}</div>`).join('')}</div>
      <footer class="pz-pie"><span>${esc(pie.profe)}</span><span>${esc(pie.curso)}</span><span>${esc(pie.grado)}</span></footer>`;
  return `<div class="pz-hoja" data-hoja="${esc(h.id)}"><div class="pz-dentro">${dentro}${tinta(h)}</div></div>`;
}

const paginas = new Map<string, Promise<string>>();
/** Página de un PDF (o una foto) como imagen de fondo. */
function pagina(adj: Adjunto, pag: number): Promise<string> {
  const k = `${adj.id}-${pag}`;
  if (!paginas.has(k)) paginas.set(k, (async () => {
    const u = await urlDe(adj); if (!u) throw new Error('otro equipo');
    if (adj.type !== 'application/pdf') return u;
    const lib = await loadPdfjs(), doc = await lib.getDocument({ url: u }).promise, p = await doc.getPage(pag), v = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: Math.min(1920 / v.width, 1920 / v.height) });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await p.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); void doc.destroy();
    if (!b) throw new Error('sin imagen');
    return URL.createObjectURL(b);
  })().catch((e) => { paginas.delete(k); throw e; }));
  return paginas.get(k)!;
}
export async function contarPaginas(adj: Adjunto): Promise<number> {
  if (adj.type !== 'application/pdf') return 1;
  const u = await urlDe(adj); if (!u) return 0;
  const doc = await (await loadPdfjs()).getDocument({ url: u }).promise, n = doc.numPages as number; void doc.destroy(); return n;
}

/** Achica la letra de una columna hasta que quepa todo. */
export function ajustar(col: HTMLElement): void {
  let f = 1; col.style.setProperty('--f', '1');
  while (f > 0.5 && (col.scrollHeight > col.clientHeight + 1 || col.scrollWidth > col.clientWidth + 1)) { f -= 0.04; col.style.setProperty('--f', f.toFixed(2)); }
}
/** Pone los dibujos, las imágenes y los fondos, y ajusta la letra. Espera a que todo esté listo. */
export async function vestir(raiz: ParentNode, hojas: Hoja[], fotos: Adjunto[] = []): Promise<void> {
  raiz.querySelectorAll<HTMLElement>('figure[data-dibujo]').forEach((f) => { f.contentEditable = 'false'; f.innerHTML = DIBUJOS[f.dataset.dibujo!][1]; });
  raiz.querySelectorAll<HTMLElement>('.pz-col .ec').forEach((x) => { x.contentEditable = 'false'; });
  const espera: Promise<unknown>[] = [pintarEcuaciones(raiz).then(() => document.fonts?.ready)];
  const poner = (d: HTMLElement, p: Promise<string | null>, mal: string) => espera.push(p.then((u) => { if (!u) throw new Error(); const i = new Image(); i.alt = ''; i.src = u; d.replaceChildren(i); return i.decode(); }).catch(() => { d.textContent = mal; }));
  raiz.querySelectorAll<HTMLElement>('figure[data-img]').forEach((f) => { f.contentEditable = 'false'; const x = fotos.find((y) => y.id === f.dataset.img); poner(f, x ? urlDe(x) : Promise.resolve(null), 'Imagen subida en otro equipo.'); });
  raiz.querySelectorAll<HTMLElement>('[data-fondo]').forEach((d) => { const h = hojas.find((x) => x.fondo?.adj.id === d.dataset.fondo && x.fondo?.pag === Number(d.dataset.pag)); if (h) poner(d, pagina(h.fondo!.adj, h.fondo!.pag), 'Esta hoja se subió en otro equipo. Se verá en todos cuando el aula tenga servidor.'); });
  await Promise.all(espera);
  raiz.querySelectorAll<HTMLElement>('.pz-col').forEach(ajustar);
}

/** Imprime todas las hojas (o las guarda como PDF desde el navegador). */
export async function imprimir(hojas: Hoja[], pie: Pie, fotos?: Adjunto[]): Promise<void> {
  document.getElementById('pz-papel')?.remove();
  const d = document.createElement('div'), st = document.createElement('style');
  d.id = 'pz-papel'; d.innerHTML = hojas.map((h) => hojaHtml(h, pie)).join('');
  st.textContent = '@page { size: 338mm 190mm; margin: 0 }'; d.prepend(st);
  document.body.append(d);
  await vestir(d, hojas, fotos);
  document.body.classList.add('pz-imprime');
  addEventListener('afterprint', () => { document.body.classList.remove('pz-imprime'); d.remove(); }, { once: true });
  window.print();
}
