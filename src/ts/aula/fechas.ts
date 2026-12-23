/* Fecha y hora con el calendario de la intranet, en vez del gris del navegador.
   El valor sigue en un <input type="datetime-local"> que no se ve: el formulario lo lee y lo escribe como siempre. */
import { ico } from '../core/icons';
import { addDays, hora, now } from './calendar';

const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const con = (d: Date, h: number, m: number) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
export const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** "Vie 10 abr" */
export const corta = (d: Date) => { const t = `${DIA[d.getDay()].slice(0, 3)} ${d.getDate()} ${MES[d.getMonth()].slice(0, 3).toLowerCase()}`; return t[0].toUpperCase() + t.slice(1); };
const larga = (d: Date) => `${DIA[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;

/** `tras` es el campo de inicio cuando este es el de cierre: sus opciones rápidas se cuentan desde allí. */
export const campoFecha = (id: string, titulo: string, solo: string, paso: number, tras = '') => `<div class="fld fe" data-solo="${solo}" data-paso="${paso}"><span id="${id}-t">${titulo}</span>
  <input type="datetime-local" class="fe-v" id="${id}"${tras ? ` data-tras="${tras}"` : ''} tabindex="-1" aria-hidden="true"><button type="button" class="fe-b" data-fecha="${id}" aria-haspopup="dialog" aria-labelledby="${id}-t ${id}-b">${ico('calendar')}<span id="${id}-b"></span>${ico('chevron', 'ico-sm')}</button></div>`;
export const panelFecha = () => '<div class="fe-pop" id="fe-pop" popover role="dialog" aria-label="Elegir fecha y hora"></div>';

const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const valor = (id: string) => new Date(campo(id).value);
/** Escribe en los botones lo que tienen los campos. */
export function pintarFechas(): void {
  document.querySelectorAll<HTMLElement>('[data-fecha]').forEach((b) => {
    const d = valor(b.dataset.fecha!), s = b.querySelector('span')!;
    s.innerHTML = isNaN(+d) ? '<b>Elegir fecha</b>' : `<b>${corta(d)} ${d.getFullYear()}</b><small>${hora(d)}</small>`;
  });
}
/** "3 días y 4 horas" */
export function duracion(ms: number): string {
  const m = Math.round(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), r = m % 60, n = (x: number, t: string) => (x ? `${x} ${t}${x === 1 ? '' : 's'}` : '');
  return [n(d, 'día'), n(h, 'hora'), d ? '' : n(r, 'minuto')].filter(Boolean).join(' y ') || '0 minutos';
}

let abierto = '', mes = new Date();
const rapidas = (): [string, Date][] => {
  const t = campo(abierto).dataset.tras, hoy = now();
  if (t) { const i = valor(t), b = isNaN(+i) ? hoy : i; return [['Mismo día', con(b, 23, 59)], ['En 3 días', con(addDays(b, 3), 23, 59)], ['En 1 semana', con(addDays(b, 7), 23, 59)], ['En 2 semanas', con(addDays(b, 14), 23, 59)]]; }
  return [['Ahora', hoy], ['Mañana, 8:00', con(addDays(hoy, 1), 8, 0)], ['Próximo lunes', con(addDays(hoy, (8 - hoy.getDay()) % 7 || 7), 8, 0)]];
};
const HORAS: [number, number][] = [[7, 0], [8, 0], [10, 0], [12, 0], [18, 0], [23, 59]];
function pintar(foco = ''): void {
  const v = valor(abierto), d = isNaN(+v) ? now() : v, hoy = +dia(now()), ini = campo(abierto).dataset.tras, desde = ini ? +dia(valor(ini)) : 0;
  const lunes = addDays(mes, -((mes.getDay() + 6) % 7));
  const dias = Array.from({ length: 42 }, (_, i) => new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i));
  const p = document.getElementById('fe-pop')!, h12 = d.getHours() % 12 || 12, pm = d.getHours() >= 12;
  p.innerHTML = `<div class="fe-rap">${rapidas().map(([t], i) => `<button type="button" data-fe-rap="${i}">${t}</button>`).join('')}</div>
    <div class="fe-cal"><header><button type="button" data-fe-mes="-1" aria-label="Mes anterior">${ico('chevron')}</button><b aria-live="polite">${MES[mes.getMonth()]} <i>${mes.getFullYear()}</i></b><button type="button" data-fe-mes="1" aria-label="Mes siguiente">${ico('chevron')}</button></header>
      <div class="fe-dias">${['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((x) => `<span>${x}</span>`).join('')}${dias.map((x) => { const e = +x === +dia(d); return `<button type="button" data-fe-dia="${local(x).slice(0, 10)}" class="${x.getMonth() !== mes.getMonth() ? 'otro' : ''}${+x === hoy ? ' hoy' : ''}" aria-pressed="${e}" tabindex="${e ? 0 : -1}" aria-label="${larga(x)}"${ini && +x < desde ? ' disabled' : ''}>${x.getDate()}</button>`; }).join('')}</div></div>
    <div class="fe-hora"><h4>Hora</h4><div class="fe-reloj"><input id="fe-h" inputmode="numeric" maxlength="2" value="${h12}" aria-label="Hora"><b>:</b><input id="fe-m" inputmode="numeric" maxlength="2" value="${String(d.getMinutes()).padStart(2, '0')}" aria-label="Minutos">
      <div><button type="button" data-fe-pm="0" aria-pressed="${!pm}">a. m.</button><button type="button" data-fe-pm="1" aria-pressed="${pm}">p. m.</button></div></div>
      <div class="fe-horas">${HORAS.map(([h, m]) => `<button type="button" data-fe-hora="${h}:${m}" aria-pressed="${d.getHours() === h && d.getMinutes() === m}">${hora(con(d, h, m))}</button>`).join('')}</div>
      <button class="btn btn-primary" type="button" data-fe-listo>${ico('checkc', 'ico-sm')}Listo</button></div>`;
  if (foco) p.querySelector<HTMLElement>(foco)?.focus();
}
/** Al teclear la hora no se vuelve a dibujar: se perdería el cursor. Solo se marcan los botones que corresponden. */
function marcarHora(d: Date): void {
  document.querySelectorAll<HTMLElement>('[data-fe-pm]').forEach((b) => b.setAttribute('aria-pressed', String((d.getHours() >= 12) === (b.dataset.fePm === '1'))));
  document.querySelectorAll<HTMLElement>('[data-fe-hora]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.feHora === `${d.getHours()}:${d.getMinutes()}`)));
}
function poner(d: Date, foco = '', tecleando = false): void {
  const c = campo(abierto), fin = document.querySelector<HTMLInputElement>(`[data-tras="${abierto}"]`), antes = valor(abierto);
  // Al mover el inicio, el cierre se mueve con él: así no queda antes ni cambia cuánto dura
  if (fin && !isNaN(+antes) && valor(fin.id) > antes) fin.value = local(new Date(+valor(fin.id) + +d - +antes));
  c.value = local(d); if (tecleando) marcarHora(d); else { mes = new Date(d.getFullYear(), d.getMonth(), 1); pintar(foco); }
  c.dispatchEvent(new Event('change', { bubbles: true }));
}
function abrir(b: HTMLElement): void {
  abierto = b.dataset.fecha!; const v = valor(abierto), d = isNaN(+v) ? now() : v; mes = new Date(d.getFullYear(), d.getMonth(), 1);
  const p = document.getElementById('fe-pop')!; pintar(); p.showPopover();
  const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
  p.style.top = `${r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : r.top - 6 - h >= 8 ? r.top - 6 - h : Math.max(8, (innerHeight - h) / 2)}px`;
  p.querySelector<HTMLElement>('[data-fe-dia][aria-pressed=true]')?.focus();
}
export function escucharFechas(form: HTMLElement): void {
  const p = document.getElementById('fe-pop')!;
  form.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fecha]'); if (b) abrir(b); });
  form.addEventListener('focusin', (e) => { const x = e.target as HTMLElement; if (x.classList.contains('fe-v')) document.querySelector<HTMLElement>(`[data-fecha="${x.id}"]`)?.focus(); });
  p.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), v = valor(abierto), d = isNaN(+v) ? now() : v;
    if (!b) return;
    const x = b.dataset;
    if (x.feRap) poner(rapidas()[Number(x.feRap)][1], `[data-fe-rap="${x.feRap}"]`);
    else if (x.feMes) { mes = new Date(mes.getFullYear(), mes.getMonth() + Number(x.feMes), 1); pintar(`[data-fe-mes="${x.feMes}"]`); }
    else if (x.feDia) { const [a, m, z] = x.feDia.split('-').map(Number); poner(new Date(a, m - 1, z, d.getHours(), d.getMinutes()), '[data-fe-dia][aria-pressed=true]'); }
    else if (x.fePm) poner(con(d, (d.getHours() % 12) + 12 * Number(x.fePm), d.getMinutes()), `[data-fe-pm="${x.fePm}"]`);
    else if (x.feHora) { const [h, m] = x.feHora.split(':').map(Number); poner(con(d, h, m), `[data-fe-hora="${x.feHora}"]`); }
    else if ('feListo' in x) { p.hidePopover(); document.querySelector<HTMLElement>(`[data-fecha="${abierto}"]`)?.focus(); }
  });
  p.addEventListener('input', (e) => {
    e.stopPropagation();
    const i = e.target as HTMLInputElement, n = parseInt(i.value, 10), v = valor(abierto), d = isNaN(+v) ? now() : v;
    if (i.id === 'fe-h' && n >= 0 && n <= 23) poner(con(d, n > 12 || n === 0 ? n : (n % 12) + (d.getHours() >= 12 ? 12 : 0), d.getMinutes()), '', true);
    else if (i.id === 'fe-m' && n >= 0 && n <= 59) poner(con(d, d.getHours(), n), '', true);
  });
  // Al salir del campo, queda escrito lo que de verdad se guardó
  p.addEventListener('change', (e) => { e.stopPropagation(); const d = valor(abierto), i = e.target as HTMLInputElement; if (!isNaN(+d)) i.value = i.id === 'fe-h' ? String(d.getHours() % 12 || 12) : String(d.getMinutes()).padStart(2, '0'); });
  p.addEventListener('focusin', (e) => { if (/^fe-[hm]$/.test((e.target as HTMLElement).id)) (e.target as HTMLInputElement).select(); });
  p.addEventListener('keydown', (e) => {
    const x = e.target as HTMLElement, n = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (e.key === 'Enter' && x.tagName === 'INPUT') { e.preventDefault(); x.blur(); p.hidePopover(); } else if (n && x.dataset.feDia) {
      e.preventDefault(); const [a, m, z] = x.dataset.feDia.split('-').map(Number), d = valor(abierto), y = new Date(a, m - 1, z + n, d.getHours(), d.getMinutes()), t = campo(abierto).dataset.tras;
      if (!t || dia(y) >= dia(valor(t))) poner(y, '[data-fe-dia][aria-pressed=true]');
    }
  });
}
