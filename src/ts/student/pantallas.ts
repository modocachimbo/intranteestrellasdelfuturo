/* Tareas, calificaciones, horario y comunicados del estudiante en la intranet del profesor. */
import { addDays, fechaHora, fechaLarga, now as ahora, rangeShort } from '../aula/calendar';
import { TYPES } from '../aula/catalog';
import { QUIMICA_3A } from '../aula/data/quimica-3a';
import { esc } from '../aula/render';
import { allWeeks } from '../aula/store';
import { ico } from '../core/icons';
import { ASISTENCIA, COMUNICADOS, CURSOS, notasDelBimestre, promedio, tareas } from './data';
import type { Tarea } from './data';
import { clasesDe, coma, dia0, faltan, icono, reloj, tono, ultimoConNotas } from './inicio-alumno';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'], BIM = ['I', 'II', 'III', 'IV'];
const cab = (icon: string, titulo: string, sub: string, resto = '') => `<header class="ea-cab">${ico(icon)}<h1>${titulo}</h1><p>${sub}</p>${resto}</header>`;
const nada = (icon: string, h: string, p: string) => `<div class="ea-nada">${ico(icon)}<h2>${h}</h2><p>${p}</p></div>`;

// ---------- Tareas ----------
const GRUPOS: [string, string, string, string, Tarea['estado'][]][] = [
  ['pendientes', 'Por entregar', 'tasks', 'naranja', ['pendiente', 'devuelta']], ['revision', 'En revisión', 'clock', 'cielo', ['entregada']],
  ['calificadas', 'Calificadas', 'checkc', 'verde', ['calificada']], ['vencidas', 'No entregadas', 'close', 'rojo', ['vencida']],
];
export function tareasAlumno(sub: string, familia: boolean): string {
  const now = ahora(), ts = tareas(), de = (g: (typeof GRUPOS)[number]) => ts.filter((t) => g[4].includes(t.estado));
  const cur = GRUPOS.find((g) => g[0] === sub) ?? GRUPOS.find((g) => de(g).length) ?? GRUPOS[0], sube = cur[0] === 'pendientes' ? 1 : -1;
  const list = de(cur).sort((a, b) => sube * ((a.due?.getTime() ?? 0) - (b.due?.getTime() ?? 0)));
  const fila = (t: Tarea) => {
    const n = t.due ? faltan(t.due, now) : 99, cerrado = !!t.abre && t.abre > now, urge = t.estado === 'devuelta' || n <= 1 ? 'rojo' : n <= 3 ? 'naranja' : 'oro';
    const [g, lado, boton] = t.estado === 'calificada' ? [tono(t.nota!), `<strong>${t.nota}</strong>`, familia ? 'Ver sus respuestas' : 'Ver mis respuestas']
      : t.estado === 'entregada' ? ['cielo', '<em>Enviada</em>', 'Ver lo enviado'] : t.estado === 'vencida' ? ['rojo', '<em>0</em>', 'Ver la actividad']
      : [urge, t.estado === 'devuelta' ? '<em>Corregir</em>' : n <= 0 ? '<em>Hoy</em>' : `<strong>${n}</strong><small>${n === 1 ? 'día' : 'días'}</small>`, familia || cerrado ? 'Ver indicaciones' : t.estado === 'devuelta' ? 'Corregir' : t.tipo === 'Tarea' ? 'Entregar' : 'Empezar'];
    const cuando = !t.due ? '' : t.estado === 'pendiente' ? (cerrado ? `Abre ${fechaHora(t.abre!)}` : `Vence ${fechaHora(t.due)}`) : t.estado === 'calificada' && t.comentario ? `«${esc(t.comentario)}»` : `Fecha límite: ${fechaHora(t.due)}`;
    return `<li class="g-${g}"><div class="ea-lado">${lado}</div><div class="ea-txt"><small>${ico(icono(t), 'ico-sm')}${esc(t.tipo)} · Semana ${t.semana}</small><b>${esc(t.name)}</b><p>${cuando}</p></div><a class="btn ${cur[0] === 'pendientes' && !cerrado && !familia ? 'btn-star' : 'btn-ghost'}" href="${t.href}" aria-label="${boton}: ${esc(t.name)}">${boton}</a></li>`;
  };
  const vacio: Record<string, [string, string]> = { pendientes: ['Todo al día', 'No hay nada por entregar.'], revision: ['Nada en revisión', 'Lo que envíes esperará aquí hasta que tenga nota.'], calificadas: ['Aún no hay notas', 'Aparecerán cuando el profesor califique.'], vencidas: ['¡Muy bien!', 'No se ha dejado de entregar ninguna.'] };
  return `<main class="content stu ea">${cab('tasks', 'Tareas', 'Química · IV Bimestre')}
    <nav class="ea-tabs" aria-label="Estado de las tareas">${GRUPOS.map((g) => `<a class="g-${g[3]}" href="#tareas-${g[0]}"${g === cur ? ' aria-current="true"' : ''}><b>${de(g).length}</b><span>${g[1]}</span>${ico(g[2])}</a>`).join('')}</nav>
    ${list.length ? `<ul class="ea-lista">${list.map(fila).join('')}</ul>` : nada(cur[0] === 'pendientes' ? 'checkc' : cur[2], ...vacio[cur[0]])}
  </main>`;
}

// ---------- Calificaciones ----------
export function notasAlumno(sub: string, familia: boolean): string {
  const now = ahora(), proms = CURSOS[0].notas, ult = Math.max(0, ultimoConNotas(now)), pedido = Number(sub) - 1, k = pedido >= 0 && pedido < 4 ? pedido : ult;
  const ns = notasDelBimestre(k), prom = proms[k], anual = promedio(proms.map((x, i) => (QUIMICA_3A.periods[i].start <= now ? x : null)));
  const dice = { nota: '', revision: 'En revisión: el profesor aún no pone la nota', falta: 'No se entregó: cuenta como 0', pendiente: 'Todavía se puede entregar' };
  return `<main class="content stu ea">${cab('grade', 'Calificaciones', 'Química · Año escolar 2026', anual === null ? '' : `<span class="ea-anual g-${tono(anual)}">Promedio del año <b>${coma(anual)}</b></span>`)}
    <nav class="ea-tabs bim" aria-label="Bimestre">${BIM.map((b, i) => { const v = QUIMICA_3A.periods[i].start <= now ? proms[i] : null; return `<a class="g-${v === null ? 'gris' : tono(v)}" href="#notas-${i + 1}"${i === k ? ' aria-current="true"' : ''}><b>${v === null ? '–' : coma(v)}</b><span>${b} Bimestre${i === ult && QUIMICA_3A.periods[i].end > now ? '<small>en curso</small>' : ''}</span></a>`; }).join('')}</nav>
    ${ns.length ? `<ul class="ea-lista">${[...ns].reverse().map((x) => `<li class="g-${x.estado === 'nota' ? tono(x.nota!) : x.estado === 'falta' ? 'rojo' : 'cielo'}"><div class="ea-lado">${x.estado === 'nota' ? `<strong>${x.nota}</strong>` : `<em>${x.estado === 'falta' ? 'NE' : '–'}</em>`}</div><div class="ea-txt"><small>${ico(TYPES[x.a.type].icon, 'ico-sm')}Semana ${x.semana} · ${esc(x.competencia)}</small><b>${esc(x.a.name)}</b><p>${x.estado === 'nota' ? (x.comentario ? `«${esc(x.comentario)}»` : esc(TYPES[x.a.type].name)) : dice[x.estado]}</p></div><a class="btn btn-ghost" href="curso.html#a-${x.a.id}" aria-label="Ver ${esc(x.a.name)}">${x.estado === 'nota' ? (familia ? 'Ver sus respuestas' : 'Ver mis respuestas') : 'Ver la actividad'}</a></li>`).join('')}</ul>` : nada('grade', 'Aún no hay notas', 'Este bimestre todavía no tiene actividades calificadas.')}
    ${prom === null ? '' : `<p class="ea-pie">El promedio junta todas las notas del bimestre; lo no entregado cuenta como 0. Asistencia del año: <b>${coma(ASISTENCIA.pct)} %</b>, ${ASISTENCIA.faltas} faltas y ${ASISTENCIA.tardanzas} tardanzas.</p>`}
  </main>`;
}

// ---------- Horario ----------
export function horarioAlumno(sub: string): string {
  const now = ahora(), ws = allWeeks(QUIMICA_3A).filter((w) => w.number > 0), prox = ws.findIndex((w) => addDays(dia0(w.end), 1) > dia0(now)), hoyI = prox < 0 ? ws.length - 1 : prox;
  const pedida = ws.findIndex((w) => w.number === Number(sub)), i = pedida < 0 ? hoyI : pedida, w = ws[i], ts = tareas();
  const flecha = (k: number, t: string, cls: string) => (ws[k] ? `<a class="btn btn-ghost ${cls}" href="#horario-${ws[k].number}" aria-label="${t}">${ico('arrow', 'ico-sm')}</a>` : `<span class="btn btn-ghost ${cls}" aria-disabled="true">${ico('arrow', 'ico-sm')}</span>`);
  return `<main class="content stu ea">${cab('clock', 'Horario', 'Química · Prof. Javier Rojas', `<div class="ea-sem">${i === hoyI ? '' : '<a class="btn btn-ghost" href="#horario">Volver a esta semana</a>'}${flecha(i - 1, 'Semana anterior', 'atras')}<span><b>Semana ${w.number}</b>${rangeShort(w.start, w.end)}</span>${flecha(i + 1, 'Semana siguiente', '')}</div>`)}
    <section class="ea-tema"><small>Tema de la semana</small><h2>${esc(w.title)}</h2><a class="btn btn-star" href="curso.html#${w.id}">${ico('book', 'ico-sm')}Abrir la semana</a></section>
    <div class="ea-dias">${DIAS.map((nombre, k) => {
      const d = addDays(dia0(w.start), k), n = faltan(d, now), cl = clasesDe(d), v = ts.filter((t) => t.due && faltan(t.due, d) === 0);
      return `<section class="${n === 0 ? 'es-hoy' : ''}${cl.length || v.length ? '' : ' libre'}"><header><b>${nombre}</b><span>${d.getDate()}</span>${n === 0 ? '<i>Hoy</i>' : ''}</header>
        ${cl.map((c) => `<div class="ea-clase${c.fin < now ? ' fue' : c.ini <= now ? ' ya' : ''}"><strong>${reloj(c.ini)}</strong><span>hasta las ${reloj(c.fin)}</span><b>${c.fin < now ? 'Clase dictada' : c.ini <= now ? 'En clase ahora' : 'Clase de Química'}</b></div>`).join('')}
        ${v.map((t) => `<a class="ea-vence g-${t.estado === 'calificada' ? 'verde' : t.estado === 'vencida' ? 'rojo' : 'naranja'}" href="${t.href}">${ico(icono(t), 'ico-sm')}<span><small>${t.estado === 'calificada' ? `Nota ${t.nota}` : t.estado === 'vencida' ? 'No entregada' : t.estado === 'entregada' ? 'Enviada' : 'Vence'}</small>${esc(t.name)}</span></a>`).join('')}
        ${cl.length || v.length ? '' : '<p>Sin clase</p>'}</section>`;
    }).join('')}</div>
  </main>`;
}

// ---------- Comunicados ----------
export function comunicadosAlumno(sinLeer: boolean): string {
  const now = ahora();
  return `<main class="content stu ea">${cab('megaphone', 'Comunicados', `Avisos del profesor · ${fechaLarga(now)}`)}
    <div class="ea-coms">${COMUNICADOS.map((c) => `<details class="${c.nuevo && sinLeer ? 'nuevo' : ''}"${c.nuevo ? ' open' : ''}><summary>${ico('megaphone')}<span><b>${esc(c.t)}</b><small>${esc(c.from)} · ${esc(c.when)}</small></span>${c.nuevo && sinLeer ? '<i>Nuevo</i>' : ''}${ico('chevron', 'ico-sm')}</summary><div><p>${esc(c.body)}</p>${c.ir ? `<a class="btn btn-ghost" href="${c.ir[1]}">${esc(c.ir[0])}</a>` : ''}</div></details>`).join('')}</div>
  </main>`;
}
