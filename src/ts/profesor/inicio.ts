/* Inicio del profesor: su próxima clase, lo pendiente y todas sus aulas, casi en una sola pantalla.
   Datos de ejemplo hasta conectar el servidor. */
import { ico } from '../core/icons';
import { getInst } from '../core/institucion';
import { currentAccount } from '../core/session';
import { fechaLarga, now, relativo } from '../aula/calendar';
import { logoColegio } from '../core/colegio';
import { colegioElegido, enlaceAula, esc, escucharColegios, filtroColegios, visibles } from './aulas';
import { clasesDel, enDias, reloj, semanaDe, siguiente } from './clases';

const RANGOS: [string, string, string][] = [['18–20', 'Destacado', 'lima'], ['14–17', 'Logrado', 'verde'], ['11–13', 'En proceso', 'oro'], ['0–10', 'Necesita apoyo', 'rojo']];
/** Estudiantes por nivel de logro en cada colegio (ejemplo). */
const LOGRO: Record<string, { n: number[]; prom: number; mejor: [string, number] }> = {
  mazo: { n: [28, 95, 38, 9], prom: 15.2, mejor: ['Lucía Castro Huamán', 18] }, sanmartin: { n: [7, 24, 12, 3], prom: 14.8, mejor: ['Valeria Campos Nicho', 17] },
};

/** Red de carbonos del fondo: hexágonos enlazados, como un hidrocarburo. */
function red(): string {
  const R = 46, w = R * Math.sqrt(3); let lineas = '', nodos = '';
  for (let f = 0; f < 5; f++) for (let c = 0; c < 8; c++) {
    const x = c * w + (f % 2 ? w / 2 : 0), y = f * R * 1.5;
    if ((c * 7 + f * 5) % 4 === 0) continue;   // huecos, para que no sea un panal completo
    const p = Array.from({ length: 6 }, (_, i) => [x + R * Math.sin((i * Math.PI) / 3), y - R * Math.cos((i * Math.PI) / 3)]);
    lineas += `<path d="M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z"/>`;
    if ((c + f) % 3 === 0) nodos += `<circle cx="${p[1][0].toFixed(1)}" cy="${p[1][1].toFixed(1)}" r="6"/>`;
    if ((c + f) % 4 === 1) lineas += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26" stroke-dasharray="5 7"/>`;
  }
  return `<svg class="pf-red" viewBox="0 0 600 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5">${lineas}</g><g fill="currentColor">${nodos}</g></svg>`;
}

export function inicioProfesor(): void {
  const main = document.querySelector<HTMLElement>('main.content');
  if (!main) return;
  document.querySelector('.page-band')?.remove();
  main.className = 'content ip';
  const pintar = () => { main.innerHTML = contenido(); };
  escucharColegios(pintar); pintar();
}

function contenido(): string {
  const col = colegioElegido(), aulas = visibles(), colegios = getInst().sedes, t = now(), nombre = (currentAccount()?.name ?? 'Javier').split(' ')[0], fecha = fechaLarga(t), sem = semanaDe(t);
  const c = siguiente(col), ya = !!c && c.ini <= t, dias = c ? enDias(c.ini) : 0, cuando = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : c ? fechaLarga(c.ini).split(' de ')[0] : '';
  const dia = c ? c.ini : t, lista = c ? clasesDel(dia, col) : [];   // las clases de hoy o, si ya terminaron, las del próximo día con clases
  const nombreDe = (id: string) => colegios.find((x) => x.id === id)?.name ?? '';
  const logros = Object.entries(LOGRO).filter(([id]) => nombreDe(id) && (!col || id === col)).map(([, l]) => l);
  const suma = RANGOS.map((_, i) => logros.reduce((n, l) => n + l.n[i], 0)), total = suma.reduce((a, b) => a + b, 0);
  const prom = total ? logros.reduce((n, l) => n + l.prom * l.n.reduce((a, b) => a + b, 0), 0) / total : 0, mejor = logros.map((l) => l.mejor).sort((a, b) => b[1] - a[1])[0];
  const conRevisar = aulas.filter((a) => a.revisar), notas = aulas.length ? Math.round(aulas.reduce((n, a) => n + a.notas, 0) / aulas.length) : 0, dictadas = clasesDel(t, col).filter((x) => x.ini <= t);
  const modo = (g: string, href: string, icono: string, n: string, h: string, p: string) => `<a class="g-${g}" href="${href}">${ico(icono)}<b>${n}</b><span>${h}<small>${p}</small></span></a>`;
  return `<header class="ip-hola"><h1>¡Hola, <em>${esc(nombre)}</em>!</h1><p>${fecha[0].toUpperCase()}${fecha.slice(1)}${sem ? ` · Semana ${sem}` : ' · Vacaciones'}</p>${filtroColegios()}</header>
  <div class="ip-a">
    ${c ? `<section class="ip-foco g-${c.aula.g}" aria-label="${ya ? 'Clase de ahora' : 'Próxima clase'}">${red()}<a class="ip-aula" href="${enlaceAula(c.aula)}" aria-label="Aula ${esc(c.aula.grado)}"><b>${esc(c.aula.corto)}</b><small>${c.aula.n} estudiantes</small></a>
      <div class="ip-txt"><span class="ia-sello">${ya ? 'En clase ahora' : 'Próxima clase'}</span><h2>${ya ? `Hasta las <em>${reloj(c.fin)}</em>` : `${cuando} <em>${reloj(c.ini)}</em>`}</h2><p>Química ${esc(c.aula.grado)} · ${esc(c.lugar)}<br>${esc(c.aula.sede.name)}${ya ? '' : ` · ${relativo(c.ini, t)}`}</p>
        <div class="ia-ir"><a class="btn btn-star" href="${enlaceAula(c.aula)}">${ico('aula', 'ico-sm')}${ya ? 'Entrar a clase' : 'Preparar la clase'}</a><a class="btn btn-ghost" href="aula-virtual.html#${c.aula.id}">${ico('check', 'ico-sm')}Asistencia</a></div></div></section>`
    : `<section class="ip-foco g-verde">${red()}<div class="ip-txt"><span class="ia-sello">Vacaciones</span><h2>Sin clases por ahora</h2><p>Terminó el calendario de clases. Las aulas siguen abiertas para cerrar notas o preparar el próximo año.</p><div class="ia-ir"><a class="btn btn-star" href="aula-virtual.html">${ico('aula', 'ico-sm')}Ver mis aulas</a><a class="btn btn-ghost" href="notas.html">${ico('grade', 'ico-sm')}Cerrar notas</a></div></div></section>`}
    <section class="card ip-hoy"><header><h2>${c ? cuando : 'Hoy'}</h2><a href="horario.html">Ver horario</a></header>
      ${lista.length ? `<ol>${lista.map((x) => `<li class="g-${x.aula.g}${x.ini <= t && t < x.fin ? ' ya' : x.fin <= t ? ' fue' : ''}"><time>${reloj(x.ini)}</time><b>${esc(x.aula.corto)}</b><span>${esc(x.lugar)}${col ? '' : `<small>${esc(x.aula.sede.name)}</small>`}</span></li>`).join('')}</ol>` : '<p class="ip-nada">No hay clases programadas.</p>'}</section>
  </div>
  <section class="in-kpis ip-modos" aria-label="Pendientes">
    ${modo('rosa', 'aula-virtual.html', 'tasks', String(conRevisar.reduce((n, a) => n + a.revisar, 0)), 'Por revisar', conRevisar.length ? `en ${conRevisar.length} ${conRevisar.length === 1 ? 'aula' : 'aulas'}` : 'estás al día')}
    ${modo('oro', 'notas.html', 'grade', `${notas} %`, 'Notas puestas', 'del IV bimestre')}
    ${modo('cielo', 'aula-virtual.html', 'check', String(dictadas.length), 'Asistencia', dictadas.length ? 'por tomar hoy' : 'nada por tomar')}
    ${modo('uva', '#', 'chat', '3', 'Mensajes', '2 de familias')}
  </section>
  <section class="ip-aulas" aria-label="Mis aulas"><header><h2>Mis aulas</h2><a href="aula-virtual.html">Ver todas</a></header>
    ${aulas.length ? `<div>${aulas.map((a) => `<a class="g-${a.g}" href="${enlaceAula(a)}" aria-label="${esc(`Química ${a.grado}, ${a.sede.name}: ${a.n} estudiantes, ${a.revisar} por revisar, ${a.notas} % de notas`)}">${!col && colegios.length > 1 ? `<img src="${logoColegio(a.sede)}" alt="" title="${esc(a.sede.name)}">` : ''}<b>${esc(a.corto)}</b><small>${a.revisar ? `<strong>${a.revisar}</strong> por revisar` : 'Al día'}</small><i><u style="width:${a.notas}%"></u></i></a>`).join('')}</div>` : '<p class="ip-nada">Todavía no hay secciones aquí.</p>'}</section>
  <div class="in ip-b">
    <section class="card in-c"><header><h2>Cómo van tus aulas</h2><span>Promedio ${prom.toFixed(1).replace('.', ',')} · ${total} estudiantes</span></header>
      <div class="in-niv" role="img" aria-label="${RANGOS.map((r, i) => `${r[1]}: ${suma[i]}`).join(', ')}">${RANGOS.map((r, i) => `<i class="g-${r[2]}" style="flex:${suma[i]}"></i>`).join('')}</div>
      <ul class="in-niv-l">${RANGOS.map((r, i) => `<li class="g-${r[2]}"><b>${suma[i]}</b><span>${r[1]}<small>${r[0]}</small></span></li>`).join('')}</ul>
      ${mejor ? `<p class="ip-top">${ico('star', 'ico-sm')}Mejor promedio: <b>${mejor[0]}</b><strong>${mejor[1]}</strong></p>` : ''}</section>
    <section class="card in-c"><header><h2>Novedades</h2></header>
      <ul class="ip-nov"><li class="g-cielo">${ico('megaphone')}<span><b>Cronograma de evaluaciones del IV bimestre</b><small>Dirección académica · hace 2 h</small></span></li>
        <li class="g-uva">${ico('users')}<span><b>Reunión de docentes: jueves, 3:30 p. m.</b><small>Coordinación · ayer</small></span></li>
        <li class="g-oro">${ico('cake')}<span><b>Camila Alvarado cumple años</b><small>3.º A · esta semana</small></span></li></ul></section>
  </div>`;
}
