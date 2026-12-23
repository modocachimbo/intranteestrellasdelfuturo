/* Punto de entrada común a todas las páginas de la intranet. */
import { ico, injectSprite } from './core/icons';
import { ES_PROFESOR, INTRANET, VACIA } from './core/intranet';
import { mountShell } from './core/shell';
import { currentAccount } from './core/session';
import { wireLogin } from './core/login';
import { aulaVirtualProfesor } from './profesor/aulas';
import { horarioProfesor } from './profesor/horario';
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

/** Las páginas con menú son del docente: un estudiante o su familia va a su portal y quien no ha entrado, al ingreso. */
const cuenta = currentAccount();
const conMenu = !!document.querySelector('.app');
/** El aula decide qué ve el estudiante: todo el curso en la intranet del profesor; en un colegio, solo su entrega. */
const enAula = /\/curso(\.html)?$/.test(location.pathname) && (ES_PROFESOR || location.hash.startsWith('#e-'));
if (conMenu && !cuenta) location.replace('index.html');
else if (conMenu && (cuenta!.role === 'estudiante' || cuenta!.role === 'apoderado') && !enAula) location.replace('estudiante.html');
else if (document.documentElement.dataset.diseno === 'profesor' && /\/cursos(\.html)?$/.test(location.pathname)) location.replace(`aula-virtual.html${location.hash}`);   // "Mis cursos" se unió con el aula virtual
else arrancar();

function arrancar(): void {
  injectSprite();
  const PROFESOR: Record<string, () => void> = { inicio: inicioProfesor, 'aula-virtual': aulaVirtualProfesor, horario: horarioProfesor };
  if (!VACIA && document.documentElement.dataset.diseno === 'profesor') PROFESOR[location.pathname.split('/').pop()!.replace('.html', '').replace('panel', 'inicio')]?.();
  sinClases();
  mountShell();
  wireLogin();
  window.EFicon = ico;
}
