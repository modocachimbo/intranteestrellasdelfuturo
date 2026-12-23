/* Cuestionario y examen virtual: son lo mismo por dentro, pero cada uno empieza con la configuración que le conviene. */
import { TYPES } from '../catalog';
import type { Activity, ConfigExamen } from '../types';

const COMUN: ConfigExamen = { modo: 'cuestionario', tiempo: 'duracion', vale: 'mejor', mezclaPreguntas: true, mezclaOpciones: true, sacar: 0, vista: 'todas', volver: true, clave: '', vigilar: false, resultados: 'todos', muestra: 'todo', descuento: 0 };
export const RECOMENDADO: Record<ConfigExamen['modo'], ConfigExamen & { minutos: number; intentos: number }> = {
  cuestionario: { ...COMUN, minutos: 20, intentos: 2 },
  examen: { ...COMUN, modo: 'examen', vista: 'una', vigilar: true, minutos: 45, intentos: 1 },
};
export const MODOS: Record<ConfigExamen['modo'], [string, string]> = {
  cuestionario: ['Cuestionario', 'Para practicar o medir una clase: varios días, 2 intentos.'],
  examen: ['Examen virtual', 'Formal: a una hora fija, 1 intento, una pregunta a la vez.'],
};
export function configDe(a: Activity): ConfigExamen {
  const modo = a.examen?.modo ?? (/^\s*examen/i.test(a.name) ? 'examen' : 'cuestionario'), { minutos: _m, intentos: _i, ...base } = RECOMENDADO[modo];
  return { ...base, ...a.examen };
}
/** 0 = sin límite. */
export const intentosDe = (a: Activity, sid?: string): number => { const n = a.attempts ?? 1; return n ? n + (sid ? a.permisos?.[sid]?.intentos ?? 0 : 0) : Infinity; };
export const cierreDe = (a: Activity, sid?: string): Date => { const c = (a.close ?? a.due)!, h = sid ? a.permisos?.[sid]?.hasta : undefined; return h && new Date(h) > c ? new Date(h) : c; };
/** Cuándo se acaba el plazo para el último de todos. */
export const cierreFinal = (a: Activity): Date => Object.keys(a.permisos ?? {}).reduce((m, s) => { const c = cierreDe(a, s); return c > m ? c : m; }, cierreDe(a));
/** Cómo se llama en la lista. */
export const nombreTipo = (a: Activity): string => (a.type === 'quiz' ? MODOS[configDe(a).modo][0] : TYPES[a.type].name);
/** Cuántas preguntas le tocan a cada estudiante. */
export const cuantas = (a: Activity, total: number) => { const s = configDe(a).sacar; return s > 0 && s < total ? s : total; };
export const plazo = (a: Activity): string => { const c = configDe(a); return c.tiempo === 'duracion' ? `${a.minutes ?? 20} min` : c.tiempo === 'horario' ? 'termina a la hora de cierre' : 'sin límite de tiempo'; };
