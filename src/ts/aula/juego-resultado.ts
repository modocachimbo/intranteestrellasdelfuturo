/* Revisión de un crucigrama o de relacionar, con el mismo diseño que la de un examen. */
import { cajaRevision, cuenta, pieza } from './examen/resultado';
import { rico } from './examen/texto';
import { estadoJuego } from './juegos';
import type { Detalle } from './juegos';
import type { Activity } from './types';

/** `respuestas`: si ya se pueden mostrar las correctas (mientras siga abierto, no). */
export function revisionJuego(a: Activity, d: Detalle, v: { respuestas: boolean; docente?: boolean }): string {
  const rel = a.juego === 'relacionar', caja = (cls: string, t: string, x: string) => `<div class="${cls}"><small>${t}</small><p>${x}</p></div>`;
  return cajaRevision(d.map((f, k) => {
    const est = estadoJuego(a, f), nombre = `${rel ? 'Pareja' : 'Palabra'} ${k + 1}`;
    const cuerpo = rel ? `<p class="rs-t">${rico(f[0])}</p><div class="rs-par">${f.length > 2 ? caja('no', v.docente ? 'Probó con' : 'Probaste con', f.slice(2).map(rico).join('<br>')) : ''}${caja('ok', 'Su pareja', rico(f[1]))}</div>`
      : `<p class="rs-t">${rico(f[1])}</p><div class="rs-par">${caja('suya', v.docente ? 'Escribió' : 'Escribiste', est === 'vacia' ? 'Nada' : `<span class="rs-letras">${rico(f[2])}</span>`)}${v.respuestas && est !== 'bien' ? caja('ok', 'Palabra correcta', rico(f[0])) : ''}</div>`;
    return { id: String(k), est, nombre, html: pieza(String(k), est, nombre, cuerpo, '', rel && est === 'medio' ? 'Con error' : undefined) };
  }), { docente: v.docente, cosa: rel ? 'pareja' : 'palabra', nota: v.respuestas || rel ? '' : ' Las palabras correctas se verán cuando cierre.' });
}
export const cuentaJuego = (a: Activity, d: Detalle) => cuenta(d.map((f) => estadoJuego(a, f)), a.juego === 'relacionar' ? { medio: ['con error', 'con error'] } : {});
