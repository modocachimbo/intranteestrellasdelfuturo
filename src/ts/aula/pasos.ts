/* El cuestionario y el examen se arman por pasos: cada campo del formulario lleva data-paso y solo se ve el paso abierto.
   Se puede saltar a cualquiera; cada botón dice qué tiene o qué le falta. */
import { ico } from '../core/icons';

const PASOS: [icono: string, corto: string, titulo: string, ayuda: string, color: string][] = [
  ['edit', 'Datos', 'Lo principal', 'Qué es, cómo se llama y a qué nota va.', 'cielo'],
  ['tasks', 'Preguntas', 'Preguntas', '', 'lima'],
  ['clock', 'Fecha y tiempo', 'Fecha y tiempo', 'Cuándo se abre, cuánto dura y cuántas veces pueden rendir.', 'oro'],
  ['shield', 'Que no copien', 'Para que no copien', 'Cada estudiante recibe un examen distinto.', 'rosa'],
  ['grade', 'Nota y resultados', 'Nota y resultados', 'Cuándo ven su nota y qué se les muestra.', 'uva'],
];
const form = () => document.getElementById('act-form')!, ventana = () => document.getElementById('win-form')!;
let paso = 1;

export const navegacion = () => `<nav class="ep-nav" data-solo="examen" aria-label="Pasos"><ol>${PASOS.map(([i, c, , , g], k) => `<li><button type="button" class="g-${g}" data-ep="${k + 1}">${ico(i)}<span><b>${c}</b><small id="ep-r${k + 1}"></small></span></button></li>`).join('')}</ol></nav>`;
export const titulosDePasos = () => PASOS.map(([, , t, d], k) => (k === 1 ? '' : `<header class="full ep-cab" data-solo="examen" data-paso="${k + 1}"><h3>${t}</h3><p>${d}</p></header>`)).join('');
export const pieDePasos = () => `<button class="btn btn-ghost" type="button" data-solo="examen" data-ep-va="-1">${ico('arrow', 'ico-sm')}Anterior</button><button class="btn btn-primary ep-sigue" type="button" data-solo="examen" data-ep-va="1">Siguiente${ico('arrow', 'ico-sm')}</button>`;

export function irAPaso(n: number, foco = false): void {
  paso = Math.max(1, Math.min(PASOS.length, n));
  const v = ventana();
  v.dataset.enPaso = String(paso);
  v.style.setProperty('--g', `var(--g-${PASOS[paso - 1][4]})`); v.classList.toggle('ultimo', paso === PASOS.length); v.classList.toggle('primero', paso === 1);
  form().querySelectorAll<HTMLElement>('[data-paso]').forEach((x) => x.classList.toggle('fuera', x.dataset.paso !== String(paso)));
  form().querySelectorAll<HTMLElement>('[data-ep]').forEach((b) => { if (b.dataset.ep === String(paso)) { b.setAttribute('aria-current', 'step'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); if (foco) b.focus(); } else b.removeAttribute('aria-current'); });
  form().querySelector('.win-body')!.scrollTop = 0;
}
/** Para lo demás (tareas, archivos…) el formulario sigue siendo uno solo. */
export function prepararPasos(si: boolean): void {
  ventana().classList.toggle('por-pasos', si); (form() as HTMLFormElement).noValidate = si;
  if (si) irAPaso(1); else form().querySelectorAll('.fuera').forEach((x) => x.classList.remove('fuera'));
}
export function resumirPasos(xs: [texto: string, falta: boolean][]): void {
  xs.forEach(([t, falta], i) => { const s = document.getElementById(`ep-r${i + 1}`)!; s.textContent = t; s.classList.toggle('falta', falta); });
}
export function alCambiarDePaso(f: HTMLElement, hacer: () => void): void {
  f.addEventListener('click', (e) => {
    const el = e.target as HTMLElement, a = el.closest<HTMLElement>('[data-ep]'), b = el.closest<HTMLElement>('[data-ep-va]');
    if (!a && !b) return;
    hacer(); irAPaso(a ? Number(a.dataset.ep) : paso + Number(b!.dataset.epVa), !!b);
  });
}
