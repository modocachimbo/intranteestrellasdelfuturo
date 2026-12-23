/* Corrige una pregunta y arma lo que le toca a cada estudiante. Todo sale de la semilla de su intento:
   el mismo intento siempre muestra el mismo orden y los mismos números. */
import { conTexto, enEcuaciones } from '../ecuaciones/motor';
import { rng } from '../data/personas';
import { plano } from '../preguntas';
import type { Activity, BankQuestion, Intento } from '../types';
import { bonita, calcular, cerca, ecuacion, escribir, formula, numero } from './calculo';
import { configDe } from './config';

/** Al azar, pero siempre igual para la misma semilla. */
export function barajar<T>(xs: T[], semilla: string): T[] {
  const r = rng(semilla), ys = [...xs];
  for (let i = ys.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ys[i], ys[j]] = [ys[j], ys[i]]; }
  return ys;
}
/** Como barajar, pero nunca devuelve el orden original: serviría de respuesta. */
const desordenar = (xs: string[], semilla: string) => { const y = barajar(xs, semilla); return y.length > 1 && y.every((v, i) => v === xs[i]) ? [...y.slice(1), y[0]] : y; };

export const esVerdadero = (q: BankQuestion) => /^v/i.test(q.answer);
/** Las de relacionar antiguas no tienen parejas: no se pueden corregir solas. */
export const sirve = (q: BankQuestion) => q.type !== 'Relacionar' || !!q.pares?.length;
const HUECO = /\[\[(.+?)\]\]/g;
/** Lo que va en cada espacio de "El agua es [[H2O|agua]]". */
export const huecos = (t: string) => [...t.matchAll(HUECO)].map((m) => m[1]);
export const trozos = (t: string) => t.split(/\[\[.+?\]\]/);

const decimales = (n: number) => (String(n).split('.')[1] ?? '').length;
/** Los datos que le tocan a este estudiante en una pregunta calculada. */
export function datos(q: BankQuestion, semilla: string): Record<string, number> {
  const r = rng(`${semilla}${q.id}v`), o: Record<string, number> = {};
  for (const v of q.vars ?? []) o[v.n] = Number((v.min + v.paso * Math.floor(r() * (Math.floor((v.max - v.min) / v.paso + 1e-9) + 1))).toFixed(Math.max(decimales(v.paso), decimales(v.min))));
  return o;
}
/** El enunciado con sus propios números. */
export function enunciado(q: BankQuestion, semilla: string): string {
  if (q.type !== 'Calculada') return q.text;
  const d = datos(q, semilla);
  // Dentro de una ecuación conserva las llaves: \frac{m}{2} debe quedar \frac{12}{2}
  const t = enEcuaciones(q.text, (x) => x.replace(/\{(\w+)\}/g, (y, n: string) => (n in d ? `{${escribir(d[n], 6).replace(',', '{,}')}}` : y)));
  return conTexto(t, (x) => x.replace(/\{(\w+)\}/g, (y, n: string) => (n in d ? escribir(d[n], 6) : y)));
}
export const valor = (q: BankQuestion, semilla: string) => (q.type === 'Calculada' ? calcular(q.answer, datos(q, semilla)) : numero(q.answer));

/** Opciones en el orden en que las ve. */
export function opciones(q: BankQuestion, semilla: string, mezcla: boolean): string[] {
  if (q.type === 'Verdadero / Falso') return ['Verdadero', 'Falso'];
  if (q.type === 'Relacionar') return desordenar((q.pares ?? []).map((p) => p[1]), semilla + q.id);
  if (q.type === 'Ordenar') return desordenar(q.orden ?? [], semilla + q.id);
  if (q.type === 'Etiquetar imagen') return desordenar((q.etiquetas ?? []).map((e) => e.t), semilla + q.id);
  return mezcla ? barajar(q.options ?? [], semilla + q.id) : q.options ?? [];
}

/** Cuántas casillas tiene la respuesta. */
export const casillas = (q: BankQuestion): number => q.type === 'Completar' ? huecos(q.text).length : q.type === 'Relacionar' ? q.pares?.length ?? 0 : q.type === 'Etiquetar imagen' ? q.etiquetas?.length ?? 0 : q.type === 'Balancear ecuación' ? ecuacion(q.answer)?.flat().length ?? 0 : 1;
export const respondida = (q: BankQuestion, v: string[] = [], fotos = 0) => fotos > 0 || v.some((x) => x.trim() !== '');
/** Le falta alguna parte. */
export const aMedias = (q: BankQuestion, v: string[] = []) => respondida(q, v) && casillas(q) > 1 && v.filter((x) => x?.trim()).length < casillas(q) && q.type !== 'Balancear ecuación';

const igualTexto = (v: string, ok: string) => ok.split('|').some((x) => x.trim() && (plano(v) === plano(x) || (/\d/.test(x) && formula(v) === formula(x))));
/** Acierto de 0 a 1. Null si la tiene que calificar el docente. */
export function corregir(q: BankQuestion, v: string[] = [], semilla: string, fotos = 0): number | null {
  if (q.anulada) return 1;
  if (!respondida(q, v, fotos)) return 0;
  const de = (n: number, bien: (k: number) => boolean) => (n ? Array.from({ length: n }, (_, k) => k).filter(bien).length / n : 0);
  switch (q.type) {
    case 'Respuesta libre': return null;
    case 'Varias correctas': { const c = q.correctas ?? [], si = v.filter((x) => c.includes(x)).length; return c.length ? Math.max(0, (si - (v.length - si)) / c.length) : 0; }
    case 'Verdadero / Falso': return (v[0] === 'Verdadero') === esVerdadero(q) ? 1 : 0;
    case 'Opción múltiple': return plano(v[0]) === plano(q.answer) ? 1 : 0;
    case 'Respuesta corta': return igualTexto(v[0], q.answer) ? 1 : 0;
    case 'Completar': { const h = huecos(q.text); return de(h.length, (k) => igualTexto(v[k] ?? '', h[k])); }
    case 'Fórmula química': return q.answer.split('|').some((x) => formula(v[0]) === formula(x)) ? 1 : 0;
    case 'Numérica': case 'Calculada': {
      const bien = cerca(numero(v[0] ?? ''), valor(q, semilla), q.tolerancia ?? (q.type === 'Calculada' ? 2 : 0));
      return bien ? (q.otrasUnidades?.length && v[1] !== q.unidad ? 0.5 : 1) : 0;   // número correcto con la unidad equivocada: la mitad
    }
    case 'Balancear ecuación': {
      const ok = ecuacion(q.answer)?.flat().map((t) => t.k) ?? [], suyo = ok.map((_, k) => (v[k]?.trim() ? Number(v[k]) : 1)), f = suyo[0] / ok[0];
      return !ok.length || !(f > 0) || ok.some((k, i) => suyo[i] !== k * f) ? 0 : f === 1 ? 1 : 0.5;   // balanceada, pero sin simplificar: la mitad
    }
    case 'Relacionar': return de(q.pares?.length ?? 0, (k) => v[k] === q.pares![k][1]);
    case 'Ordenar': return de(q.orden?.length ?? 0, (k) => v[k] === q.orden![k]);
    case 'Etiquetar imagen': return de(q.etiquetas?.length ?? 0, (k) => plano(v[k] ?? '') === plano(q.etiquetas![k].t));
  }
}

const puntosDe = (q: BankQuestion) => q.puntos ?? 1;
export interface Parte { q: BankQuestion; bien: number | null; puntos: number; de: number; auto: boolean }
export interface Corregido { nota: number; pendientes: number; partes: Parte[] }
export const nuevas = (a: Activity, qs: BankQuestion[], semilla: string): string[] => {
  const c = configDe(a), n = c.sacar > 0 && c.sacar < qs.length ? c.sacar : qs.length, elegidas = barajar(qs, semilla).slice(0, n);
  return (c.mezclaPreguntas ? elegidas : qs.filter((q) => elegidas.includes(q))).map((q) => q.id);
};
/** Las preguntas de un intento, en su orden. Las que el docente ya borró no cuentan. */
export const suyas = (qs: BankQuestion[], it: Intento) => it.ids.map((id) => qs.find((q) => q.id === id)).filter((q): q is BankQuestion => !!q);
/** Se calcula cada vez: si el docente corrige una clave, todas las notas se actualizan. `de` y `puntos` están sobre 20. */
export function calificar(a: Activity, qs: BankQuestion[], it: Intento): Corregido {
  const resta = configDe(a).descuento, xs = suyas(qs, it), total = xs.reduce((t, q) => t + puntosDe(q), 0) || 1;
  const partes = xs.map((q): Parte => {
    const v = it.resp[q.id], fotos = it.fotos?.[q.id]?.length ?? 0, m = q.anulada ? undefined : it.manual?.[q.id], de = (puntosDe(q) / total) * 20, auto = corregir(q, v, it.semilla, fotos), bien = m ? m.p : auto;
    const mal = resta && !m && bien === 0 && respondida(q, v, fotos);
    return { q, bien, de, auto: !m, puntos: mal ? -resta * de : (bien ?? 0) * de };
  });
  return { partes, pendientes: partes.filter((p) => p.bien === null).length, nota: Math.max(0, Math.min(20, Math.round(partes.reduce((t, p) => t + p.puntos, 0) + 1e-9))) };
}

// ---------- En palabras ----------
const conUnidad = (t: string, u?: string) => (u ? `${t} ${u}` : t);
/** Una ecuación con los coeficientes dados. */
export const conCoef = (q: BankQuestion, ks?: string[]) => { let k = 0; return (ecuacion(q.answer) ?? []).map((l) => l.map((t) => { const n = ks ? ks[k] || '1' : String(t.k); k++; return `${n === '1' ? '' : `${n} `}${t.f}`; }).join(' + ')).join(' → '); };
export function enPalabras(q: BankQuestion, v: string[] = []): string {
  switch (q.type) {
    case 'Relacionar': return (q.pares ?? []).map((p, k) => `${p[0]} → ${v[k] || '—'}`).join('\n');
    case 'Etiquetar imagen': return (q.etiquetas ?? []).map((_, k) => `${k + 1}. ${v[k] || '—'}`).join('\n');
    case 'Ordenar': return v.map((x, k) => `${k + 1}. ${x}`).join('\n');
    case 'Balancear ecuación': return conCoef(q, v);
    case 'Numérica': case 'Calculada': return conUnidad(v[0] ?? '', q.otrasUnidades?.length ? v[1] : q.unidad);
    case 'Completar': return trozos(q.text).map((t, k, l) => t + (k < l.length - 1 ? `«${v[k] || '—'}»` : '')).join('');
    default: return v.join(' · ');
  }
}
export function correcta(q: BankQuestion, semilla = 'muestra'): string {
  switch (q.type) {
    case 'Varias correctas': return (q.correctas ?? []).join(' · ');
    case 'Relacionar': return q.pares ? enPalabras(q, q.pares.map((p) => p[1])) : q.answer;
    case 'Etiquetar imagen': return enPalabras(q, (q.etiquetas ?? []).map((e) => e.t));
    case 'Ordenar': return enPalabras(q, q.orden);
    case 'Balancear ecuación': return bonita(conCoef(q));
    case 'Fórmula química': return q.answer.split('|').map((x) => bonita(x.trim())).join(' o ');
    case 'Completar': return enPalabras(q, huecos(q.text).map((h) => h.split('|')[0]));
    case 'Calculada': return conUnidad(escribir(valor(q, semilla)), q.unidad);
    case 'Numérica': return conUnidad(q.answer, q.unidad);
    default: return q.answer.split('|').map((x) => x.trim()).join(' o ');
  }
}
