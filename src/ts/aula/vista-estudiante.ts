/* "Ver como estudiante" (el ojito) en la intranet del profesor: el aula como la ve cualquier estudiante de la sección.
   Es general: sin lo oculto, sin herramientas del profesor y sin datos de una persona en particular. No guarda nada. */
import { ico } from '../core/icons';
import { fechaHora, relativo } from './calendar';
import { esc } from './render';
import { corto, color } from './vista-profesor';
import { tieneJuego } from './views/contenido';
import type { Activity, Course, Week } from './types';

/** Actividades de una semana como las ve el estudiante. */
export const visibles = (w: Week): Activity[] => w.activities.filter((a) => !a.hidden).map((a) => ({ ...a, stat: undefined }));

export const cabeceraEstudiante = (c: Course): string => `<div class="pa-ojo" role="region" aria-label="Vista del estudiante">${ico('eye')}<b>Así lo ven tus estudiantes</b>
      <button type="button" id="ojo-salir">${ico('close', 'ico-sm')}Volver a mi vista</button></div>
  <header class="pa-cab g-${color}"><div class="pa-fila"><span class="pa-sec" aria-hidden="true">${esc(corto(c))}</span>
      <div class="pa-tit"><h1>${esc(c.name)} ${esc(c.grade)} ${esc(c.section)}</h1><p>${esc(c.campus)} · ${esc(c.teacher)}</p></div></div></header>`;

/** Lo que el estudiante hace en una tarea, un examen o una actividad interactiva, según la fecha. */
export function entrega(a: Activity, now: Date): string {
  const cierra = (a.due ?? a.close)!, abre = a.open ?? cierra, tarea = a.type === 'assign', juego = tieneJuego(a);
  const [icono, titulo, texto, boton] = now < abre ? ['clock', 'Aún no abre', `Abre: ${fechaHora(abre)}`, '']
    : now > cierra ? ['clock', 'Plazo cerrado', `Cerró: ${fechaHora(cierra)} ${juego ? 'Puedes practicar: ya no cambia la nota.' : 'Aquí cada estudiante ve su nota y tu comentario.'}`, juego ? 'Practicar' : '']
      : [tarea ? 'upload' : 'timer', `${tarea ? 'Vence' : 'Cierra'} ${relativo(cierra, now)}`, `${fechaHora(cierra)}${a.questions ? ` · ${a.questions} preguntas · ${a.minutes} minutos` : ''}`, tarea ? 'Subir mi trabajo' : 'Comenzar'];
  return `<section class="card st-result pending"><div class="st-icon">${ico(icono)}</div><div class="st-grade-info"><h2>${titulo}</h2><p>${texto}</p>
    ${boton ? `<button class="btn btn-primary" type="button" ${juego ? 'data-jugar' : 'data-toast="Es una vista previa: el estudiante lo hace desde su cuenta."'}>${boton}</button>` : ''}</div></section>`;
}
