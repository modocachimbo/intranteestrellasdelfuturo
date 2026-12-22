/* Inicio del profesor (diseño propio). Los cursos se muestran como elementos de la tabla periódica:
   arriba el número de estudiantes, al centro el aula y abajo el avance de notas.
   Datos de ejemplo hasta conectar el servidor. */
import { ico } from '../core/icons';
import { getInst } from '../core/institucion';
import { currentAccount } from '../core/session';
import { colegioElegido, elemento, enlaceAula, esc, escucharColegios, filtroColegios, visibles } from './aulas';

const HOY = [
  { c: 'mazo', h: '8:00', t: 'Química · 3.º A', s: 'Aula 302 · Alcanos', e: 'ahora' },
  { c: 'mazo', h: '9:30', t: 'Química · 1.º A', s: 'Laboratorio', e: '' },
  { c: 'sanmartin', h: '14:15', t: 'Química · 3.º A', s: 'Aula 201 · Alquenos', e: '' },
  { c: 'mazo', h: '23:59', t: 'Vence: ficha de alquenos', s: '4.º A · 19 de 27 entregaron', e: 'vence' },
];
const RANGOS: [string, string, string][] = [['18–20', 'Destacado', 'lima'], ['14–17', 'Esperado', 'cielo'], ['11–13', 'En proceso', 'oro'], ['0–10', 'En inicio', 'rojo']];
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
  const main = document.querySelector<HTMLElement>('main.content'), franja = document.querySelector<HTMLElement>('.page-band');
  if (!main || !franja) return;
  const nombre = (currentAccount()?.name ?? 'Javier').split(' ')[0];
  franja.innerHTML = `<div class="inner pf-hola"><h1>¡Hola, <em>${esc(nombre)}</em>!</h1><p>Sábado, 7 de noviembre · Semana 32</p></div>`;
  main.classList.remove('overlap');
  const pintar = () => { main.innerHTML = contenido(); };
  escucharColegios(pintar); pintar();
}

function contenido(): string {
  const col = colegioElegido(), aulas = visibles(), colegios = getInst().sedes;
  const nombreDe = (id: string) => colegios.find((c) => c.id === id)?.name ?? '';
  const hoy = HOY.filter((x) => nombreDe(x.c) && (!col || x.c === col));
  // La clase destacada es la de ahora o, si en ese colegio no hay, la siguiente
  const foco = col === 'sanmartin' ? { id: 'sanmartin-s3-A', tema: 'Alquenos', sello: 'Hoy · 14:15', aula: 'Aula 201' } : { id: 'mazo-s3-A', tema: 'Alcanos', sello: 'Ahora · 8:00', aula: 'Aula 302' };
  const ya = aulas.find((a) => a.id === foco.id);
  const logros = Object.entries(LOGRO).filter(([id]) => nombreDe(id) && (!col || id === col)).map(([, l]) => l);
  const suma = RANGOS.map((_, i) => logros.reduce((t, l) => t + l.n[i], 0)), total = suma.reduce((a, b) => a + b, 0);
  const prom = total ? logros.reduce((t, l) => t + l.prom * l.n.reduce((a, b) => a + b, 0), 0) / total : 0;
  const mejor = logros.map((l) => l.mejor).sort((a, b) => b[1] - a[1])[0];
  const conRevisar = aulas.filter((a) => a.revisar), notas = aulas.length ? Math.round(aulas.reduce((t, a) => t + a.notas, 0) / aulas.length) : 0;
  const falta = ya?.lista ? 1 : 0;
  return `
  ${filtroColegios()}
  <div class="pf-arriba">
    ${ya ? `<section class="pf-ahora" aria-label="Clase de ahora">${red()}
      <a class="pf-elem g-${ya.g} grande" href="${enlaceAula(ya)}" aria-label="Aula ${ya.grado}"><span class="n">${ya.n}</span><b>${ya.corto}</b><span class="t">Química</span></a>
      <div class="pf-ahora-t"><span class="pf-vivo">${foco.sello}</span><h2>${foco.tema}</h2><p>Química ${ya.grado} · ${esc(ya.sede.name)} · ${foco.aula}</p>
        <div class="pf-botones"><a class="pf-cta" href="${enlaceAula(ya)}">Entrar a clase</a><a class="btn btn-ghost" href="aula-virtual.html#${ya.id}">${ico('check')}Tomar asistencia</a></div></div>
    </section>` : `<section class="pf-ahora" aria-label="Clase de ahora">${red()}<div class="pf-ahora-t"><h2>Sin clases hoy</h2><p>Elige otro colegio o revisa tu horario.</p></div></section>`}
    <section class="pf-hoy" aria-label="Clases de hoy"><header><h2>Hoy</h2><a href="horario.html">Ver horario</a></header>
      <ol>${hoy.map((x) => `<li class="${x.e}"><time>${x.h}</time><div><b>${x.t}</b><small>${x.s}</small>${col ? '' : `<small class="col">${esc(nombreDe(x.c))}</small>`}</div></li>`).join('')}</ol>${hoy.length ? '' : '<p class="pf-nada">Hoy no tienes clases aquí.</p>'}</section>
  </div>
  <section class="pf-modos" aria-label="Pendientes">
    <a class="pf-modo rojo" href="aula-virtual.html"><h3>Revisar</h3><p>${conRevisar.length ? `tareas de ${conRevisar.length} ${conRevisar.length === 1 ? 'aula' : 'aulas'}` : 'estás al día'}</p><b>${conRevisar.reduce((t, a) => t + a.revisar, 0)}</b>${ico('tasks')}</a>
    <a class="pf-modo ambar" href="notas.html"><h3>Notas</h3><p>cierran el domingo 15</p><b>${notas} %</b>${ico('grade')}</a>
    <a class="pf-modo azul" href="aula-virtual.html"><h3>Asistencia</h3><p>${falta ? 'falta 3.º A, hoy' : 'estás al día'}</p><b>${falta}</b>${ico('check')}</a>
    <a class="pf-modo uva" href="#"><h3>Mensajes</h3><p>2 de familias</p><b>3</b>${ico('chat')}</a>
  </section>
  <section aria-label="Mis aulas"><header class="pf-tit"><h2>Mis aulas</h2><span></span><a href="aula-virtual.html">Ver todos</a></header>
    <div class="pf-tabla">${aulas.map((a) => elemento(a, !col && colegios.length > 1)).join('')}</div></section>
  <div class="pf-abajo">
    <section class="card card-pad pf-logro"><header class="pf-tit"><h2>Cómo van tus aulas</h2><span></span></header>
      <p class="pf-cifra"><b>${total ? Math.round((1 - suma[3] / total) * 100) : 0} %</b> aprobados <small>Promedio ${prom.toFixed(1).replace('.', ',')} · ${total} estudiantes</small></p>
      <div class="pf-barra" role="img" aria-label="${RANGOS.map((r, i) => `${r[1]}: ${suma[i]}`).join(', ')}">${RANGOS.map((r, i) => `<i class="c-${r[2]}" style="flex:${suma[i]}"></i>`).join('')}</div>
      <ul>${RANGOS.map((r, i) => `<li><i class="c-${r[2]}"></i><b>${r[1]}</b><small>${r[0]}</small><span>${suma[i]}</span></li>`).join('')}</ul>
      ${mejor ? `<p class="pf-top">${ico('star')}<span><small>Mejor promedio del bimestre</small><b>${mejor[0]}</b></span><strong>${mejor[1]}</strong></p>` : ''}</section>
    <section class="card card-pad"><header class="pf-tit"><h2>Novedades</h2><span></span></header>
      <ul class="pf-nov"><li>${ico('megaphone')}<div><b>Cronograma de evaluaciones del IV bimestre</b><small>Dirección académica · hace 2 h</small></div></li>
        <li>${ico('users')}<div><b>Reunión de docentes: jueves 12, 3:30 p. m.</b><small>Coordinación · ayer</small></div></li>
        <li>${ico('cake')}<div><b>Camila Alvarado cumple años hoy</b><small>3.º A · el lunes, Diego Benites (1.º A)</small></div></li></ul></section>
  </div>`;
}
