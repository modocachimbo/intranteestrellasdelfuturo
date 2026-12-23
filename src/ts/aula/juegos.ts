/* Lo que respondió un estudiante en un crucigrama o en relacionar, para poder revisarlo después.
   Cada fila es [término, pista, ...]: en el crucigrama sigue lo que escribió («_» = casilla vacía); al relacionar, las parejas equivocadas que probó. */
import type { Activity } from './types';

export type Detalle = string[][];
export const letras = (s: string) => s.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ0-9]/g, '');
export type EstadoJuego = 'bien' | 'medio' | 'mal' | 'vacia';
export function estadoJuego(a: Activity, f: string[]): EstadoJuego {
  if (a.juego === 'relacionar') return f.length > 2 ? 'medio' : 'bien';
  return f[2] === letras(f[0]) ? 'bien' : /^_*$/.test(f[2] ?? '') ? 'vacia' : 'mal';
}
export function notaJuego(a: Activity, d: Detalle): number {
  const total = a.juego === 'relacionar' ? d.reduce((t, f) => t + f.length - 1, 0) : d.length;
  return total ? Math.round((a.juego === 'relacionar' ? d.length : d.filter((f) => estadoJuego(a, f) === 'bien').length) / total * 20) : 0;
}
/** Respuestas de ejemplo que dan una nota parecida a la pedida. */
export function detalleEjemplo(a: Activity, nota: number, r: () => number): Detalle {
  const azar = (n: number) => Math.floor(r() * n), ps = (a.pares ?? []).filter((p) => a.juego === 'relacionar' || letras(p[0]).length > 1);
  if (a.juego === 'relacionar') {
    const d = ps.map((p) => [...p] as string[]), n = d.length;
    if (n > 1) for (let i = Math.min(n * 2, Math.round((n * 20) / Math.max(nota, 1) - n)); i > 0; i--) { const k = azar(n); d[k].push(ps[(k + 1 + azar(n - 1)) % n][1]); }
    return d;
  }
  const fallan = new Set(ps.map((_, k) => ({ k, o: r() })).sort((x, y) => x.o - y.o).slice(0, ps.length - Math.round((nota / 20) * ps.length)).map((x) => x.k));
  return ps.map((p, k) => { const w = letras(p[0]), hasta = fallan.has(k) ? azar(2) * Math.ceil(w.length / 2) : w.length; return [...p, w.slice(0, hasta).padEnd(w.length, '_')]; });
}
