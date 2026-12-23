/* Enunciados con subíndices y superíndices (H_2O, m/s^2, SO_4^{2-}) y ecuaciones ($\frac{m}{V}$). */
import { conEcuaciones } from '../ecuaciones/motor';
import { esc } from '../render';
const indices = (t: string): string => esc(t).replace(/([_^])(?:\{([^}]+)\}|([+-]?\d+[+-]?|[a-zA-Z](?![a-zA-Z])|[+-]))/g, (_, s: string, a?: string, b?: string) => (s === '_' ? `<sub>${a ?? b}</sub>` : `<sup>${a ?? b}</sup>`)).replace(/\n/g, '<br>');
export const rico = (t: string): string => conEcuaciones(t, indices);
export const pts = (n: number) => { const x = Math.round(n * 100) / 100; return String(x).replace('.', ','); };
