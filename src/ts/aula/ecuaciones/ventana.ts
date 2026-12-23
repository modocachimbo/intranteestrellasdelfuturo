/* La ventana para armar una ecuación: plantillas con un toque y cómo queda mientras se escribe. */
import { ico } from '../../core/icons';
import { esc } from '../render';
import { cargarKatex, dibujar, ecuacionEn, marca } from './motor';
import { PLANTILLAS } from './plantillas';

export interface Ecuacion { tex: string; grande: boolean }
/** Pide una ecuación. Null si se cierra sin ponerla. Sin `linea`, no ofrece ponerla en su propia línea. */
export function pedirEcuacion(previa?: Ecuacion, linea = true): Promise<Ecuacion | null> {
  return new Promise((listo) => {
    const d = document.createElement('dialog'), vuelve = document.activeElement as HTMLElement | null;
    let sale: Ecuacion | null = null, grupo = 0;
    d.className = 'win corta ecu'; d.setAttribute('aria-label', 'Ecuación');
    d.innerHTML = `<div class="win-form"><div class="win-head"><div class="grow"><h2>${previa ? 'Corregir ecuación' : 'Ecuación'}</h2><p>Toca una plantilla y llena los cuadritos.</p></div><button class="win-close" type="button" data-ecu="cierra" aria-label="Cerrar">${ico('close')}</button></div>
      <div class="win-body"><div class="ecu-ve" aria-live="polite"></div><p class="ecu-mal" role="status"></p>
        <label class="fld">Lo que se escribe<textarea rows="2" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><span class="hint">Elige un cuadrito □ y escribe encima.</span></label>
        ${linea ? `<label class="check"><input type="checkbox"${previa?.grande ? ' checked' : ''}>Ponerla sola en su línea, más grande</label>` : ''}
        <div class="ecu-grupos" role="group" aria-label="Plantillas">${PLANTILLAS.map(([t], i) => `<button type="button" data-ecu-g="${i}" aria-pressed="${!i}">${t}</button>`).join('')}</div><div class="ecu-ps"></div></div>
      <div class="win-foot"><button class="btn btn-ghost" type="button" data-ecu="cierra">Cancelar</button><button class="btn btn-primary" type="button" data-ecu="pone">${previa ? 'Guardar' : 'Poner'}</button></div></div>`;
    document.body.append(d); d.showModal();
    const $ = <T extends HTMLElement>(s: string) => d.querySelector<T>(s)!, t = $<HTMLTextAreaElement>('textarea'), ve = $('.ecu-ve'), mal = $('.ecu-mal'), pone = $<HTMLButtonElement>('[data-ecu=pone]');
    let hay = false;
    const ver = () => {
      const x = t.value.trim(), faltan = x.includes('□'); let error = '';
      if (!x) ve.innerHTML = '<span class="hint">Aquí verás cómo queda.</span>';
      else if (hay) { error = dibujar(ve, x, true); if (error) ve.textContent = x; }
      mal.textContent = error ? 'Falta algo: revisa que cada llave { tenga su }.' : faltan ? 'Todavía hay cuadritos vacíos.' : '';
      pone.disabled = !x || !!error || faltan;
    };
    const plantillas = () => { $('.ecu-ps').className = `ecu-ps${PLANTILLAS[grupo][0] === 'Símbolos' ? ' chicas' : ''}`; $('.ecu-ps').innerHTML = PLANTILLAS[grupo][1].map(([x, n]) => `<button type="button"${x.length > 26 && x.startsWith("\\ce") ? " class=\"ancha\"" : ""} data-ecu-p="${esc(x)}" title="${esc(n)}" aria-label="${esc(n)}">${marca(x)}${grupo < PLANTILLAS.length - 1 ? `<small>${esc(n)}</small>` : ''}</button>`).join(''); };
    /** Marca el siguiente cuadrito. */
    const sigue = (de: number): boolean => { let i = t.value.indexOf('□', de); if (i < 0) i = t.value.indexOf('□'); if (i < 0) return false; t.focus(); t.setSelectionRange(i, i + 1); return true; };
    d.addEventListener('click', (e) => {
      const el = e.target as HTMLElement, a = el.closest<HTMLElement>('[data-ecu]')?.dataset.ecu, g = el.closest<HTMLElement>('[data-ecu-g]'), p = el.closest<HTMLElement>('[data-ecu-p]');
      if (a === 'cierra') d.close();
      if (a === 'pone') { sale = { tex: t.value.trim().replace(/\s*\n\s*/g, ' '), grande: !!d.querySelector<HTMLInputElement>('[type=checkbox]')?.checked }; d.close(); }
      if (g) { grupo = Number(g.dataset.ecuG); d.querySelectorAll('[data-ecu-g]').forEach((x) => x.setAttribute('aria-pressed', String(x === g))); plantillas(); }
      if (p) {
        // Lo que estaba elegido entra en el primer cuadrito
        const i = t.selectionStart, sel = t.value.slice(i, t.selectionEnd), tex = p.dataset.ecuP!, y = sel && sel !== '□' ? tex.replace('□', () => sel) : tex, sep = /\\[a-zA-Z]+$/.test(t.value.slice(0, i)) && /^[a-zA-Z]/.test(y) ? ' ' : '', fin = /\\[a-zA-Z]+$/.test(y) ? ' ' : '';
        t.setRangeText(sep + y + fin, i, t.selectionEnd, 'end'); t.focus(); if (y.includes('□')) sigue(i); ver();
      }
    });
    t.addEventListener('input', ver);
    d.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Tab' && !e.shiftKey && e.target === t && t.value.includes('□')) { e.preventDefault(); sigue(t.selectionEnd); }
      if (e.key === 'Enter' && e.target === t && !e.shiftKey) { e.preventDefault(); if (!pone.disabled) pone.click(); }
    });
    d.addEventListener('close', () => { d.remove(); if (vuelve?.isConnected) vuelve.focus({ preventScroll: true }); listo(sale); });
    t.value = previa?.tex ?? ''; plantillas(); ver(); t.focus();
    cargarKatex().then(() => { hay = true; ver(); }, () => { mal.textContent = 'No hay internet para mostrarla. Puedes escribirla igual.'; });
  });
}

type Campo = HTMLTextAreaElement | HTMLInputElement;
const ESCRIBE = 'textarea, .pe-op input[type=text], .pe-fila input[type=text]';
let ultimo: Campo | null = null;
document.addEventListener('focusin', (e) => { const x = e.target as HTMLElement; if (x.matches(ESCRIBE) && !x.closest('.ecu')) ultimo = x as Campo; });
/** Botón para el pie de un cuadro de texto: pone la ecuación donde quedó el cursor. */
export const botonEcuacion = (clase = ''): string => `<button type="button" class="${clase}" data-ecuacion title="Poner una ecuación"><span class="ecu-ic" aria-hidden="true">√x</span>Ecuación</button>`;
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ecuacion]'), caja = b?.closest('.pe, .rx-p, form, .reply-box');
  if (!b || !caja) return;
  e.preventDefault();
  const c = ultimo && caja.contains(ultimo) ? ultimo : caja.querySelector<Campo>('textarea');
  if (!c) return;
  const i = c.selectionStart ?? c.value.length, f = c.selectionEnd ?? i, ya = ecuacionEn(c.value, i);
  void pedirEcuacion(ya ?? undefined, c instanceof HTMLTextAreaElement).then((x) => {
    if (!x || !c.isConnected) return;
    const s = x.grande ? '$$' : '$', [de, a] = ya ? [ya.de, ya.a] : [i, f], hueco = /\w$/.test(c.value.slice(0, de)) ? ' ' : '', tras = /^[\p{L}\d]/u.test(c.value.slice(a)) ? ' ' : '';
    c.setRangeText(`${hueco}${s}${x.tex}${s}${tras}`, de, a, 'end'); c.focus(); c.dispatchEvent(new Event('input', { bubbles: true }));
  });
});
