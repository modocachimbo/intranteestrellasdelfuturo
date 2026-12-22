/* Apariencia de la intranet del profesor: cómo se ven las tarjetas de sus cursos. Se elige en Ajustes (admin.html#apariencia)
   o con los botones de Aula virtual, y se recuerda en esta intranet. */
import { ico } from '../core/icons';
import { db } from '../core/intranet';
import { misAulas, tarjeta } from './aulas';
import type { AulaProf } from './aulas';

export type Vista = 'elemento' | 'etiquetas' | 'bloque';
export const VISTAS: { id: Vista; nombre: string; desc: string; icon: string }[] = [
  { id: 'elemento', nombre: 'Elemento', desc: 'Como en la tabla periódica: el recuadro de la sección y sus enlaces al lado.', icon: 'lab' },
  { id: 'etiquetas', nombre: 'Etiquetas', desc: 'Franja de color, sección arriba y los datos en etiquetas.', icon: 'page' },
  { id: 'bloque', nombre: 'Bloque', desc: 'Grado y sección en grande sobre un bloque de color, con el avance de notas.', icon: 'grid' },
];
const KEY = 'ef-vista-cursos';
export const vistaCursos = (): Vista => VISTAS.find((v) => v.id === db.getItem(KEY))?.id ?? 'elemento';

/** Botones para cambiar de vista sin salir de Aula virtual. */
export const botonesVista = () => `<div class="pf-vistas" role="group" aria-label="Vista de las tarjetas">${VISTAS.map((v) => `<button type="button" data-vista="${v.id}" aria-pressed="${v.id === vistaCursos()}" aria-label="Vista ${v.nombre}" title="Vista ${v.nombre}">${ico(v.icon)}</button>`).join('')}</div>`;

export function escucharVista(pintar: () => void): void {
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-vista]');
    if (!b) return;
    db.setItem(KEY, b.dataset.vista!); pintar();
    document.querySelector<HTMLElement>(`[data-vista="${b.dataset.vista}"]`)?.focus();
  });
}

const MUESTRA: AulaProf = { id: '', sede: { id: '', name: '' } as AulaProf['sede'], corto: '3A', seccion: 'A', anio: '3.º año · Secundaria', grado: '3.º A', largo: '', n: 30, revisar: 3, notas: 61, hora: 'Lun 07:50', g: 'oro', lista: false };

/** Pantalla "Apariencia" de Ajustes. */
export function aparienciaView(): string {
  const cur = vistaCursos(), aulas = misAulas(), a = aulas.find((x) => x.lista) ?? aulas[0] ?? MUESTRA;
  return `<section class="page-band"><div class="inner"><h1>${ico('sliders', 'ico-lg')}Apariencia</h1><p>Elige cómo se ve tu intranet</p></div></section>
  <main class="content overlap adm"><section class="card card-pad"><div class="card-head"><h2>Tarjetas de tus cursos</h2></div>
    <div class="pf-elige" role="group" aria-label="Tarjetas de tus cursos">${VISTAS.map((v) => `<button type="button" data-vista="${v.id}" aria-pressed="${v.id === cur}">
      <span class="pf-elige-t"><b>${v.nombre}</b>${v.id === cur ? `<em>${ico('check', 'ico-sm')}En uso</em>` : '<em>Usar esta</em>'}</span><small>${v.desc}</small>
      <span class="pf-muestra" aria-hidden="true" inert>${tarjeta({ ...a, lista: false }, v.id)}</span></button>`).join('')}</div>
    <p class="pf-nota">El cambio se guarda al momento y se ve en Aula virtual. Tus estudiantes no lo ven.</p></section></main>`;
}
