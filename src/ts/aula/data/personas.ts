/* Estudiantes de ejemplo (inventados) y números al azar que siempre salen iguales. Sin nada del aula, para que otras páginas lo usen sin cargarla. */
import { ES_PROFESOR } from '../../core/intranet';
import type { Activity, Student } from '../types';

/** Lo que agrega el profesor no lleva entregas inventadas. */
export const esPropia = (a: Activity) => ES_PROFESOR && a.id.startsWith('n');

/** Número pseudoaleatorio reproducible a partir de un texto. */
export function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const NOMBRES = [
  'Alvarado Ríos, Camila', 'Benites Paredes, Diego', 'Castro Huamán, Lucía', 'Chávez Medina, Rodrigo',
  'Cruz Villanueva, Sofía', 'Díaz Salazar, Mateo', 'Espinoza León, Valeria', 'Flores Quispe, Thiago',
  'García Torres, Ariana', 'Gutiérrez Ramos, Adrián', 'Huerta Molina, Sebastián', 'Jiménez Rojas, Ximena',
  'León Paredes, Gabriel', 'Lozano Vega, Fernanda', 'Mendoza Cruz, Joaquín', 'Morales Sánchez, Daniela',
  'Navarro Silva, Leonardo', 'Ortiz Campos, Alessandra', 'Palacios Reyes, Santiago', 'Pérez Aguilar, Mariana',
  'Quispe Mamani, Fabián', 'Ramírez Soto, Isabella', 'Reyes Cárdenas, Emiliano', 'Rivera Luna, Antonella',
  'Salazar Vargas, Nicolás', 'Sánchez Huerta, Valentina', 'Tapia Gómez, Bruno', 'Torres Lazo, Renata',
  'Vargas Ponce, Matías', 'Vega Rosales, Luciana', 'Zapata Herrera, Iker',
];
const ACCESOS = ['Hace 5 min', 'Hace 20 min', 'Hace 1 h', 'Hace 3 h', 'Hoy, 8:12 a. m.', 'Ayer', 'Hace 2 días', 'Hace 4 días', 'Hace 1 semana'];

export const STUDENTS: Student[] = NOMBRES.map((name, i) => {
  const r = rng(name);
  // Nivel de logro entre 9 y 19, con la mayoría entre 12 y 17
  const ability = Math.round((9 + r() * 4 + r() * 3 + r() * 3) * 10) / 10;
  const acc = ability < 11.5 ? ACCESOS[6 + Math.floor(r() * 3)] : ACCESOS[Math.floor(r() * 6)];
  return { id: `e${i + 1}`, name, code: `2026${String(3100 + i * 7).padStart(4, '0')}`, group: i % 2 ? 'B' : 'A', ability, lastAccess: acc };
});

/** "Camila Alvarado" a partir de "Alvarado Ríos, Camila" */
export const shortName = (s: Student | string): string => {
  const n = typeof s === 'string' ? s : s.name;
  const [ap, no] = n.split(', ');
  return `${no.split(' ')[0]} ${ap.split(' ')[0]}`;
};
export const initials = (s: Student): string => { const [ap, no] = s.name.split(', '); return (no[0] + ap[0]).toUpperCase(); };
