/* Colegio de cada estudiante dentro de la intranet de un profesor: el profesor enseña en varios y
   cada estudiante (y su familia) solo ve el suyo. */
import { ES_PROFESOR, INTRANET, db, logoDe } from './intranet';
import { getInst } from './institucion';
import type { Sede } from './institucion';
import type { Account } from './session';
import { findByCode, getUsuarios } from './usuarios';

export interface Marca { logo: string; nombre: string; detalle: string }
export const logoColegio = (s: Pick<Sede, 'name' | 'logo'>): string =>
  s.logo || logoDe({ logo: '', corto: s.name, color: INTRANET.color, acento: INTRANET.acento, tema: INTRANET.tema });

/** Marca que ve el estudiante o su apoderado; null si no corresponde (docente, colegio propio o sin sección). */
export function marcaDe(acc: Account | null | undefined): Marca | null {
  if (!ES_PROFESOR || !acc || (acc.role !== 'estudiante' && acc.role !== 'apoderado')) return null;
  let u = findByCode(acc.code);
  if (acc.role === 'apoderado') {
    const hijos = u?.hijos ?? []; const sel = db.getItem('ef-hijo') ?? '';
    const id = hijos.includes(sel) ? sel : hijos[0];
    u = getUsuarios().users.find((x) => x.id === id);
  }
  const inst = getInst();
  const sede = inst.secciones.find((s) => s.id === u?.seccion)?.sede ?? u?.sede;
  const s = inst.sedes.find((x) => x.id === sede);
  return s ? { logo: logoColegio(s), nombre: s.name, detalle: `${INTRANET.lugar} · ${INTRANET.corto}` } : null;
}
