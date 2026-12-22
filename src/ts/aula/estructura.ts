/* Cómo se divide un curso y cómo se llama cada parte. En los colegios siempre es por bimestres y semanas;
   en su intranet, el profesor elige: bimestres, módulos o unidades, y dentro semanas, temas o clases. */
import type { Course, Period, Unit, Week } from './types';

export type Corte = 'bimestre' | 'modulo' | 'unidad';
export type Parte = 'semana' | 'tema' | 'clase';
/** El curso como lo dejó el profesor: sus módulos en orden, el bimestre al que van sus notas y sus temas. */
export interface Tramo { id: string; per: string; weeks: string[] }
export interface Forma { corte: Corte; parte: Parte; tramos?: Tramo[] }

interface Palabra { uno: string; varios: string; este: string; nuevo: string }
export const PARTES: Record<Parte, Palabra> = {
  semana: { uno: 'Semana', varios: 'semanas', este: 'Esta semana', nuevo: 'Nueva semana' },
  tema: { uno: 'Tema', varios: 'temas', este: 'Este tema', nuevo: 'Nuevo tema' },
  clase: { uno: 'Clase', varios: 'clases', este: 'Esta clase', nuevo: 'Nueva clase' },
};
export const CORTES: Record<Corte, Palabra> = {
  bimestre: { uno: 'Unidad', varios: 'unidades', este: 'Esta unidad', nuevo: 'Nueva unidad' },   // dentro del bimestre hay unidades
  modulo: { uno: 'Módulo', varios: 'módulos', este: 'Este módulo', nuevo: 'Nuevo módulo' },
  unidad: { uno: 'Unidad', varios: 'unidades', este: 'Esta unidad', nuevo: 'Nueva unidad' },
};

/** Forma del aula abierta. */
export const forma: Forma = { corte: 'bimestre', parte: 'semana' };
export const parte = (): Palabra => PARTES[forma.parte];
export const corte = (): Palabra => CORTES[forma.corte];
export const nombreDe = (w: Week): string => (w.number ? `${parte().uno} ${w.number}` : forma.parte === 'semana' ? 'Semana 0' : 'Presentación');
export const cuantas = (n: number): string => `${n} ${n === 1 ? parte().uno.toLowerCase() : parte().varios}`;

const semanasDe = (p: Period) => p.units.flatMap((u) => u.weeks);
export const unidades = (c: Course): Unit[] => c.periods.flatMap((p) => p.units);
export const tramosDe = (c: Course): Tramo[] => c.periods.flatMap((p) => p.units.map((u) => ({ id: u.id, per: p.id, weeks: u.weeks.map((w) => w.id) })));

/** Rearma el curso según los tramos. Las fechas y el número son del lugar, no del tema: el que se mueve toma los de su nuevo sitio. */
export function aplicarForma(c: Course, tramos: Tramo[]): void {
  const us = new Map(unidades(c).map((u) => [u.id, u])), ws = new Map(c.periods.flatMap(semanasDe).map((w) => [w.id, w]));
  let n = 0, mayor = Math.max(0, ...[...us.values()].map((u) => u.number));
  for (const p of c.periods) {
    const fechas = semanasDe(p).map((w) => ({ start: w.start, end: w.end }));
    p.units = tramos.filter((t) => t.per === p.id).map((t) => ({
      ...(us.get(t.id) ?? { id: t.id, number: ++mayor, name: 'Sin nombre', competencies: [] }),
      weeks: t.weeks.map((id) => ws.get(id) ?? { id, number: 0, title: 'Sin nombre', start: p.start, end: p.end, activities: [] }),
    }));
    semanasDe(p).forEach((w, i) => { Object.assign(w, fechas[Math.min(i, fechas.length - 1)] ?? { start: p.start, end: p.end }, { number: ++n }); });
  }
}
