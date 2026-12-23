/* Intentos de cada estudiante: cuándo terminan, qué nota queda y desde cuándo puede ver su resultado. */
import { now as nowFn } from '../calendar';
import { esPropia, rng } from '../data/personas';
import { entregaDe, guardarEntrega } from '../entregas';
import type { Activity, BankQuestion, Intento, Student, Submission } from '../types';
import { ecuacion, escribir } from './calculo';
import { cierreDe, cierreFinal, configDe, intentosDe } from './config';
import { calificar, huecos, nuevas, respondida, suyas, valor } from './corregir';
import type { Corregido } from './corregir';
import { preguntasDe } from './preguntas-de';

const dif = nowFn().getTime() - Date.now();
/** La hora que corre (con ?hoy= corre desde ese momento). */
export const ya = () => new Date(Date.now() + dif);

/** Cuándo se le acaba el tiempo a este intento. */
export function limiteDe(a: Activity, it: Intento, sid?: string): Date {
  const c = cierreDe(a, sid), f = new Date(new Date(it.inicio).getTime() + (a.minutes ?? 20) * 60000);
  return configDe(a).tiempo === 'duracion' && f < c ? f : c;
}
/** Terminó por su cuenta o se le acabó el tiempo (aunque haya cerrado la página). */
export const finDe = (a: Activity, it: Intento, sid?: string, ahora = ya()): Date | undefined => { if (it.fin) return new Date(it.fin); const l = limiteDe(a, it, sid); return ahora > l ? l : undefined; };

// ---------- Ejemplos ----------
const LIBRES = ['Porque las partículas se separan cuando reciben calor y ocupan más espacio.', 'Porque cambia la forma pero sigue siendo la misma sustancia.', 'Creo que es porque el calor hace que se muevan más rápido, por eso cambia de estado.', 'Porque se mezcla con el aire.'];
function equivocada(q: BankQuestion, semilla: string, r: () => number): string[] {
  const otra = (xs: string[], no: string[]) => { const y = xs.filter((x) => !no.includes(x)); return y[Math.floor(r() * y.length)] ?? ''; }, giro = (xs: string[]) => (xs.length > 1 ? [xs[1], xs[0], ...xs.slice(2)] : xs);
  switch (q.type) {
    case 'Opción múltiple': return [otra(q.options ?? [], [q.answer])];
    case 'Varias correctas': return [...(q.correctas ?? []).slice(1), otra(q.options ?? [], q.correctas ?? [])].filter(Boolean);
    case 'Verdadero / Falso': return [/^v/i.test(q.answer) ? 'Falso' : 'Verdadero'];
    case 'Numérica': case 'Calculada': return [escribir(valor(q, semilla) * [10, 0.5, 0.1, 2][Math.floor(r() * 4)]), q.unidad ?? ''];
    case 'Relacionar': return giro((q.pares ?? []).map((p) => p[1]));
    case 'Ordenar': return giro(q.orden ?? []);
    case 'Etiquetar imagen': return giro((q.etiquetas ?? []).map((e) => e.t));
    case 'Balancear ecuación': return (ecuacion(q.answer) ?? []).flat().map(() => '1');
    case 'Completar': return huecos(q.text).map((h, k) => (k ? h.split('|')[0] : 'no sé'));
    default: return r() < 0.5 ? [] : ['No me acuerdo'];
  }
}
const acertada = (q: BankQuestion, semilla: string): string[] => {
  switch (q.type) {
    case 'Varias correctas': return q.correctas ?? [];
    case 'Verdadero / Falso': return [/^v/i.test(q.answer) ? 'Verdadero' : 'Falso'];
    case 'Numérica': case 'Calculada': return [escribir(valor(q, semilla), 5), q.unidad ?? ''];
    case 'Relacionar': return (q.pares ?? []).map((p) => p[1]);
    case 'Ordenar': return q.orden ?? [];
    case 'Etiquetar imagen': return (q.etiquetas ?? []).map((e) => e.t);
    case 'Balancear ecuación': return (ecuacion(q.answer) ?? []).flat().map((t) => String(t.k));
    case 'Completar': return huecos(q.text).map((h) => h.split('|')[0]);
    default: return [q.answer.split('|')[0]];
  }
};
/** Lo que habría respondido un estudiante de ejemplo, según su nivel. */
function deEjemplo(a: Activity, qs: BankQuestion[], s: Student): Intento {
  const semilla = `${a.id}-${s.id}`, r = rng(`${semilla}x`), c = cierreDe(a), min = a.minutes ?? 20, tomo = Math.round(min * (0.45 + r() * 0.5));
  const inicio = new Date(Math.max(+(a.open ?? c), +c - (min + Math.floor(r() * 600)) * 60000)), it: Intento = { semilla, ids: nuevas(a, qs, semilla), inicio: inicio.toISOString(), fin: new Date(+inicio + tomo * 60000).toISOString(), resp: {}, manual: {}, salidas: r() < 0.12 ? 1 + Math.floor(r() * 4) : 0 };
  for (const q of qs) {
    const bien = r() < s.ability / 19;
    if (q.type !== 'Respuesta libre') { it.resp[q.id] = bien ? acertada(q, semilla) : equivocada(q, semilla, r); continue; }
    const k = bien ? Math.floor(r() * 2) : 2 + Math.floor(r() * 2);
    it.resp[q.id] = [LIBRES[k]];
    if (r() < 0.8) it.manual![q.id] = { p: [1, 0.75, 0.5, 0][k], t: k === 3 ? 'Revisa la separata 2: aquí hablamos de calor, no de mezclas.' : undefined };
  }
  return it;
}

// ---------- Estado ----------
/** Los intentos de un estudiante: los suyos o, en lo que viene de muestra, los de ejemplo. */
let enUso = '';
/** El estudiante que entró con su cuenta: mientras esté abierto le toca rendirlo de verdad, sin un intento de ejemplo. */
export const usaCuenta = (sid: string) => { enUso = sid; };
function intentosPor(a: Activity, qs: BankQuestion[], base: Submission): Intento[] {
  const e = entregaDe(a.id, base.student.id);
  if (e?.examen) return e.examen;
  return e || (base.student.id === enUso && ya() <= cierreDe(a)) || esPropia(a) || !qs.length || (base.status !== 'ontime' && base.status !== 'late') ? [] : [deEjemplo(a, qs, base.student)];
}
const fmt = (d: Date) => d.toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/** Completa la entrega de cada estudiante con sus intentos ya calificados. */
export function conIntentos(a: Activity, base: Submission[], ahora: Date): Submission[] {
  const qs = preguntasDe(a), c = configDe(a);
  if (!a.close && !a.due) return base;
  const xs = base.map((s): Submission => {
    const its = intentosPor(a, qs, s), sid = s.student.id;
    if (!its.length) return sid === enUso && ahora <= cierreDe(a) && !entregaDe(a.id, sid) ? { student: s.student, status: 'open' } : s;
    const hechos = its.filter((i) => finDe(a, i, sid, ahora)), ult = hechos[hechos.length - 1];
    if (!ult) return { student: s.student, status: 'open', examen: its };
    const ns = hechos.map((i) => calificar(a, qs, i)), valen = c.vale === 'ultima' ? ns.slice(-1) : ns, pend = valen.reduce((t, n) => t + n.pendientes, 0), notas = valen.map((n) => n.nota), f = finDe(a, ult, sid, ahora)!;
    return { student: s.student, status: 'ontime', when: fmt(f), min: Math.max(1, Math.round((+f - +new Date(ult.inicio)) / 60000)), examen: its, porRevisar: pend, grade: pend ? undefined : c.vale === 'promedio' ? Math.round(notas.reduce((t, n) => t + n, 0) / notas.length) : Math.max(...notas) };
  });
  const listos = resultadosListos(a, xs, ahora);
  return listos ? xs : xs.map((s) => ({ ...s, oculta: true }));
}
const sinIntentos = (a: Activity, s: Submission, ahora: Date) => (s.examen ?? []).filter((i) => finDe(a, i, s.student.id, ahora)).length >= intentosDe(a, s.student.id);
/** ¿Ya puede cada estudiante ver su resultado? */
export function resultadosListos(a: Activity, subs: Submission[], ahora: Date): boolean {
  const r = configDe(a).resultados;
  if (a.publicado || r === 'terminar') return true;
  if (r === 'manual') return false;
  return ahora > cierreFinal(a) || (r === 'todos' && subs.every((s) => sinIntentos(a, s, ahora)));
}
/** Las respuestas correctas se muestran solo si ese estudiante ya no puede volver a rendirlo. */
export const veRespuestas = (a: Activity, s: Submission, ahora: Date) => sinIntentos(a, s, ahora) || ahora > cierreDe(a, s.student.id);
export const cuandoVe = (a: Activity): string => ({ todos: 'cuando terminen todos o al cierre', cierre: 'después del cierre', terminar: 'apenas terminas', manual: 'cuando tu docente la publique' })[configDe(a).resultados];

/** El intento que cuenta para su nota. */
export function elegido(a: Activity, qs: BankQuestion[], s: Submission, ahora = ya()): { it: Intento; r: Corregido; k: number } | undefined {
  const xs = (s.examen ?? []).map((it, k) => ({ it, k })).filter((x) => finDe(a, x.it, s.student.id, ahora)).map((x) => ({ ...x, r: calificar(a, qs, x.it) }));
  return configDe(a).vale === 'mejor' ? xs.reduce<(typeof xs)[number] | undefined>((m, x) => (!m || x.r.nota > m.r.nota ? x : m), undefined) : xs[xs.length - 1];
}
export function empezar(a: Activity, sid: string, qs: BankQuestion[]): Intento {
  const semilla = `${a.id}-${sid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { semilla, ids: nuevas(a, qs, semilla), inicio: ya().toISOString(), resp: {} };
}
/** Guarda los intentos de un estudiante. */
export const guardarIntentos = (a: Activity, sid: string, its: Intento[]) => guardarEntrega(a.id, sid, { ...entregaDe(a.id, sid), at: ya().toISOString(), intentos: its.length, examen: its });

export interface PorCalificar { s: Submission; k: number; it: Intento; q: BankQuestion }
/** Respuestas libres que esperan al docente. */
export function porCalificar(a: Activity, subs: Submission[]): PorCalificar[] {
  const qs = preguntasDe(a), out: PorCalificar[] = [];
  for (const q of qs.filter((x) => x.type === 'Respuesta libre' && !x.anulada)) for (const s of subs) (s.examen ?? []).forEach((it, k) => { if (finDe(a, it, s.student.id) && it.ids.includes(q.id) && !it.manual?.[q.id] && respondida(q, it.resp[q.id], it.fotos?.[q.id]?.length)) out.push({ s, k, it, q }); });
  return out;
}
/** De cada pregunta, qué parte del aula acertó (0 a 100) y cuántos la respondieron. */
export function analisis(a: Activity, subs: Submission[]): Map<string, { p: number; n: number }> {
  const qs = preguntasDe(a), m = new Map<string, { t: number; n: number }>();
  for (const s of subs) for (const it of s.examen ?? []) if (finDe(a, it, s.student.id)) for (const x of calificar(a, suyas(qs, it), it).partes) if (x.bien !== null) { const y = m.get(x.q.id) ?? { t: 0, n: 0 }; y.t += x.bien; y.n++; m.set(x.q.id, y); }
  return new Map([...m].map(([k, y]) => [k, { p: Math.round((y.t / y.n) * 100), n: y.n }]));
}
