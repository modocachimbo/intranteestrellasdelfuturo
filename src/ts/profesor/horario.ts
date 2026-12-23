/* Horario del profesor: la semana completa en columnas, con el color de cada aula y su colegio. */
import { addDays, now, rangeShort } from '../aula/calendar';
import { logoColegio } from '../core/colegio';
import { ico } from '../core/icons';
import { colegioElegido, enlaceAula, esc, escucharColegios, filtroColegios } from './aulas';
import { DIAS, LUNES, clasesDel, dia0, enDias, reloj } from './clases';

export function horarioProfesor(): void {
  const main = document.querySelector<HTMLElement>('main.content')!, banda = document.querySelector<HTMLElement>('.page-band');
  main.classList.remove('overlap'); banda?.remove();
  const pintar = () => {
    const hoy = dia0(now()), prox = LUNES.findIndex((l) => addDays(l, 5) > hoy), actual = prox < 0 ? LUNES.length - 1 : prox, pedida = Number(location.hash.slice(1)) - 1, i = LUNES[pedida] ? pedida : actual, lunes = LUNES[i];
    const dias = DIAS.map((nombre, k) => { const d = addDays(lunes, k); return { nombre, d, cl: clasesDel(d, colegioElegido()) }; }), todas = dias.flatMap((x) => x.cl), min = todas.reduce((t, c) => t + (c.fin.getTime() - c.ini.getTime()) / 60000, 0), h = Math.floor(min / 60);
    const flecha = (k: number, t: string, cls: string) => (LUNES[k] ? `<a class="btn btn-ghost ${cls}" href="#${k + 1}" aria-label="${t}">${ico('arrow', 'ico-sm')}</a>` : `<span class="btn btn-ghost ${cls}" aria-disabled="true">${ico('arrow', 'ico-sm')}</span>`);
    main.className = 'content ea';
    main.innerHTML = `<header class="ea-cab">${ico('clock')}<h1>Horario</h1><p>${todas.length} clases · ${h} h${min % 60 ? ` ${min % 60} min` : ''} por semana</p>
        <div class="ea-sem">${i === actual ? '' : '<a class="btn btn-ghost" href="#">Volver a esta semana</a>'}${flecha(i - 1, 'Semana anterior', 'atras')}<span><b>Semana ${i + 1}</b>${rangeShort(lunes, addDays(lunes, 4))}</span>${flecha(i + 1, 'Semana siguiente', '')}<button class="btn btn-ghost" type="button" data-imprime>${ico('print', 'ico-sm')}Imprimir</button></div></header>
      ${filtroColegios()}
      <div class="ea-dias hp">${dias.map(({ nombre, d, cl }) => `<section class="${enDias(d) === 0 ? 'es-hoy' : ''}${cl.length ? '' : ' libre'}"><header><b>${nombre}</b><span>${d.getDate()}</span>${enDias(d) === 0 ? '<i>Hoy</i>' : ''}</header>
        ${cl.map((c) => `<a class="hp-clase g-${c.aula.g}${c.ini <= now() && now() < c.fin ? ' ya' : c.fin < now() ? ' fue' : ''}" href="${enlaceAula(c.aula)}" aria-label="${esc(`${nombre}, ${reloj(c.ini)}: ${c.aula.grado}, ${c.aula.sede.name}, ${c.lugar}`)}"><b>${esc(c.aula.corto)}</b><span><strong>${reloj(c.ini)}</strong>a ${reloj(c.fin)}</span><small><img src="${logoColegio(c.aula.sede)}" alt="">${esc(c.lugar)}</small></a>`).join('')}${cl.length ? '' : '<p>Sin clases</p>'}</section>`).join('')}</div>`;
  };
  escucharColegios(pintar); window.addEventListener('hashchange', pintar);
  main.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-imprime]')) window.print(); });
  pintar();
}
