/* Formulario con el que el estudiante entrega una tarea desde su cuenta. */
import { iconoArchivo } from './formatos';
import { ico } from '../core/icons';
import { formato, guardarArchivo, MAXIMO, peso } from './archivos';
import { entregaDe, guardarEntrega } from './entregas';
import { getReview, saveReview } from './reviews';
import { esc } from './render';
import type { Activity, Adjunto, Student } from './types';

export function conectarEntrega(a: Activity, yo: Student, ahora: Date, listo: () => void, aviso: (t: string) => void): void {
  const f = document.querySelector<HTMLFormElement>('#entrega-form');
  if (!f) return;
  const rv = getReview(a.id, yo.id), previa = rv?.state === 'returned' ? undefined : entregaDe(a.id, yo.id);
  let xs: Adjunto[] = [...(previa?.adjuntos ?? [])], subiendo = 0;
  const lista = f.querySelector('#ent-lista')!, err = f.querySelector<HTMLElement>('#ent-error')!;
  const mal = (t: string) => { err.textContent = t; err.hidden = !t; };
  const pinta = () => { lista.innerHTML = xs.map((x, i) => `<li>${iconoArchivo(x)}<span><b>${esc(x.name)}</b><small>${formato(x)} · ${peso(x.size)}</small></span><button class="icon-btn" type="button" data-ent-quitar="${i}" aria-label="Quitar ${esc(x.name)}">${ico('trash', 'ico-sm')}</button></li>`).join(''); };
  pinta();
  f.querySelector<HTMLInputElement>('#ent-archivos')!.addEventListener('change', async (e) => {
    const el = e.target as HTMLInputElement, fs = [...(el.files ?? [])], grande = fs.find((x) => x.size > MAXIMO);
    el.value = ''; mal('');
    if (grande) { mal(`“${grande.name}” pesa más de ${peso(MAXIMO)}.`); return; }
    subiendo++;
    try { xs = [...xs, ...(await Promise.all(fs.map(guardarArchivo)))]; } catch { mal('No se pudo guardar: el navegador no tiene espacio.'); }
    subiendo--; pinta();
  });
  lista.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ent-quitar]'); if (b) { xs.splice(Number(b.dataset.entQuitar), 1); pinta(); } });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = f.querySelector<HTMLTextAreaElement>('#ent-texto')!.value.trim();
    if (subiendo) { mal('Espera a que termine de subir el archivo.'); return; }
    if (!xs.length && !texto) { mal('Agrega un archivo o escribe tu respuesta.'); return; }
    if (!guardarEntrega(a.id, yo.id, { at: ahora.toISOString(), adjuntos: xs, texto })) { mal('No se pudo guardar: el navegador no tiene espacio.'); return; }
    // Al corregir y volver a entregar, regresa a la lista de por calificar
    if (rv?.state === 'returned') saveReview(a.id, yo.id, { ...rv, state: 'draft', grade: null, rubric: [null, null, null, null], manual: false, ink: [], marks: [], updated: ahora.toISOString() });
    listo(); aviso('Trabajo entregado');
  });
}
