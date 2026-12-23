/* Lo que hace cada estudiante en el aula del profesor: trabajos, notas de exámenes y juegos, respuestas de encuestas
   y qué recursos ya vio. Se guarda en este navegador hasta conectar el servidor. */
import { guardarCifrado, leerCifrado } from '../core/cofre';
import { db } from '../core/intranet';
import type { Adjunto, Intento } from './types';

export interface Entrega {
  at: string;                 // última vez
  adjuntos?: Adjunto[];
  texto?: string;
  nota?: number;              // la mejor, si se corrige sola
  detalle?: string[][];       // lo que respondió en ese juego (ver juegos.ts)
  intentos?: number;
  min?: number;               // minutos que tomó
  respuestas?: string[];      // encuesta
  examen?: Intento[];
}
const KEY = 'ef-entregas', VISTOS = 'ef-vistos';
const leer = <T,>(k: string): Record<string, Record<string, T>> => { try { return JSON.parse(db.getItem(k) ?? '{}'); } catch { return {}; } };
let cache: Record<string, Record<string, Entrega>> | null = null, vistos: Record<string, Record<string, 1>> | null = null;
const todas = () => (cache ??= (() => { try { return JSON.parse(leerCifrado(KEY) ?? '{}') as Record<string, Record<string, Entrega>>; } catch { return {}; } })());
const todosVistos = () => (vistos ??= leer<1>(VISTOS));

export const entregaDe = (aid: string, sid: string): Entrega | undefined => todas()[aid]?.[sid];
export const entregasDe = (aid: string): Entrega[] => Object.values(todas()[aid] ?? {});
/** Guarda y dice si cupo en el navegador. */
export function guardarEntrega(aid: string, sid: string, e: Entrega): boolean {
  (todas()[aid] ??= {})[sid] = e;
  try { guardarCifrado(KEY, JSON.stringify(todas())); return true; } catch { return false; }
}
export const cuantosVieron = (aid: string) => Object.keys(todosVistos()[aid] ?? {}).length;
export function marcarVisto(aid: string, sid: string): void {
  if (todosVistos()[aid]?.[sid]) return;
  (todosVistos()[aid] ??= {})[sid] = 1;
  try { db.setItem(VISTOS, JSON.stringify(todosVistos())); } catch { /* sin espacio: no es importante */ }
}
