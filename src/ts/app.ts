/* Punto de entrada común a todas las páginas de la intranet. */
import { ico, injectSprite } from './core/icons';
import { INTRANET, VACIA } from './core/intranet';
import { mountShell } from './core/shell';
import { wireLogin } from './core/login';
import { inicioProfesor } from './profesor/inicio';

declare global {
  interface Window { EFicon: typeof ico; }
}

/** Las páginas del docente todavía traen clases de ejemplo: en una intranet en blanco no se muestran como si fueran suyas. */
function sinClases(): void {
  const main = document.querySelector<HTMLElement>('.app main.content');
  if (!VACIA || !main) return;
  const sub = document.querySelector('.page-band p'); if (sub) sub.textContent = INTRANET.corto;
  main.innerHTML = `<section class="card card-pad vacio">${ico('book', 'ico-lg')}<h2>Todavía no tienes cursos asignados</h2><p>Aquí verás tus cursos, horario y tareas cuando se active la asignación docente.</p></section>`;
}

injectSprite();
if (!VACIA && document.documentElement.dataset.diseno === 'profesor' && document.body.dataset.page === 'inicio') inicioProfesor();
sinClases();
mountShell();
wireLogin();
window.EFicon = ico;
