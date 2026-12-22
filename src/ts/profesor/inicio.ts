/* Inicio del profesor (diseño propio). Los cursos se muestran como elementos de la tabla periódica:
   arriba el número de estudiantes, al centro el aula y abajo el avance de notas.
   Datos de ejemplo hasta conectar el servidor. */
import { ico } from '../core/icons';
import { currentAccount } from '../core/session';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
type Grupo = 'lima' | 'oro' | 'cielo' | 'uva';
const CURSOS: { aula: string; nombre: string; grado: string; n: number; revisar: number; notas: number; g: Grupo }[] = [
  { aula: '1A', nombre: 'Química', grado: '1.º A', n: 30, revisar: 2, notas: 82, g: 'lima' },
  { aula: '2A', nombre: 'Química', grado: '2.º A', n: 28, revisar: 4, notas: 74, g: 'lima' },
  { aula: '2B', nombre: 'Química', grado: '2.º B', n: 29, revisar: 0, notas: 90, g: 'lima' },
  { aula: '3A', nombre: 'Química', grado: '3.º A', n: 31, revisar: 3, notas: 61, g: 'oro' },
  { aula: '4A', nombre: 'Química', grado: '4.º A', n: 27, revisar: 1, notas: 55, g: 'cielo' },
  { aula: '5A', nombre: 'Química', grado: '5.º A', n: 26, revisar: 2, notas: 48, g: 'uva' },
];
const HOY = [
  { h: '8:00', t: 'Química · 3.º A', s: 'Aula 302 · Alcanos', e: 'ahora' },
  { h: '9:30', t: 'Química · 1.º A', s: 'Laboratorio', e: '' },
  { h: '11:15', t: 'Química · 5.º A', s: 'Clase en vivo · Zoom', e: '' },
  { h: '23:59', t: 'Vence: ficha de alquenos', s: '4.º A · 19 de 27 entregaron', e: 'vence' },
];
const LOGRO: [string, string, number, number, string][] = [
  ['18–20', 'Destacado', 28, 16, 'lima'], ['14–17', 'Esperado', 96, 56, 'cielo'], ['11–13', 'En proceso', 38, 22, 'oro'], ['0–10', 'En inicio', 9, 5, 'rojo'],
];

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
  const revisar = CURSOS.reduce((t, c) => t + c.revisar, 0), ya = CURSOS.find((c) => c.aula === '3A')!;
  franja.innerHTML = `<div class="inner pf-hola"><h1>¡Hola, <em>${esc(nombre)}</em>!</h1><p>Sábado, 7 de noviembre · Semana 32</p></div>`;
  main.classList.remove('overlap');
  main.innerHTML = `
  <div class="pf-arriba">
    <section class="pf-ahora" aria-label="Clase de ahora">${red()}
      <a class="pf-elem g-${ya.g} grande" href="curso.html" aria-label="Aula ${ya.grado}"><span class="n">${ya.n}</span><b>${ya.aula}</b><span class="t">${ya.nombre}</span></a>
      <div class="pf-ahora-t"><span class="pf-vivo">Ahora · 8:00</span><h2>Alcanos</h2><p>${ya.nombre} ${ya.grado} · Aula 302 · ${ya.n} estudiantes</p>
        <div class="pf-botones"><a class="pf-cta" href="curso.html">Entrar a clase</a><a class="btn btn-ghost" href="cursos.html">${ico('check')}Tomar asistencia</a></div></div>
    </section>
    <section class="pf-hoy" aria-label="Clases de hoy"><header><h2>Hoy</h2><a href="horario.html">Ver horario</a></header>
      <ol>${HOY.map((x) => `<li class="${x.e}"><time>${x.h}</time><div><b>${x.t}</b><small>${x.s}</small></div></li>`).join('')}</ol></section>
  </div>
  <section class="pf-modos" aria-label="Pendientes">
    <a class="pf-modo rojo" href="aula-virtual.html"><h3>Revisar</h3><p>tareas de ${CURSOS.filter((c) => c.revisar).length} aulas</p><b>${revisar}</b>${ico('tasks')}</a>
    <a class="pf-modo ambar" href="notas.html"><h3>Notas</h3><p>cierran el domingo 15</p><b>68 %</b>${ico('grade')}</a>
    <a class="pf-modo azul" href="cursos.html"><h3>Asistencia</h3><p>falta 3.º A, hoy</p><b>1</b>${ico('check')}</a>
    <a class="pf-modo uva" href="#"><h3>Mensajes</h3><p>2 de familias</p><b>3</b>${ico('chat')}</a>
  </section>
  <section aria-label="Mis cursos"><header class="pf-tit"><h2>Mis cursos</h2><span></span><a href="cursos.html">Ver todos</a></header>
    <div class="pf-tabla">${CURSOS.map((c) => `<a class="pf-elem g-${c.g}" href="curso.html" aria-label="${c.nombre} ${c.grado}: ${c.n} estudiantes, ${c.revisar} por revisar, ${c.notas} % de notas">
      <span class="n">${c.n}</span>${c.revisar ? `<span class="r">${c.revisar} por revisar</span>` : '<span class="r ok">al día</span>'}<b>${c.aula}</b><span class="t">${c.nombre}</span><span class="p"><i style="width:${c.notas}%"></i></span><small>Notas ${c.notas} %</small></a>`).join('')}</div></section>
  <div class="pf-abajo">
    <section class="card card-pad pf-logro"><header class="pf-tit"><h2>Cómo van tus aulas</h2><span></span></header>
      <p class="pf-cifra"><b>95 %</b> aprobados <small>Promedio 15,2 · 171 estudiantes</small></p>
      <div class="pf-barra" role="img" aria-label="${LOGRO.map((l) => `${l[1]}: ${l[3]} %`).join(', ')}">${LOGRO.map((l) => `<i class="c-${l[4]}" style="flex:${l[2]}"></i>`).join('')}</div>
      <ul>${LOGRO.map((l) => `<li><i class="c-${l[4]}"></i><b>${l[1]}</b><small>${l[0]}</small><span>${l[2]}</span></li>`).join('')}</ul>
      <p class="pf-top">${ico('star')}<span><small>Mejor promedio del bimestre</small><b>Lucía Castro Huamán</b></span><strong>18</strong></p></section>
    <section class="card card-pad"><header class="pf-tit"><h2>Novedades</h2><span></span></header>
      <ul class="pf-nov"><li>${ico('megaphone')}<div><b>Cronograma de evaluaciones del IV bimestre</b><small>Dirección académica · hace 2 h</small></div></li>
        <li>${ico('users')}<div><b>Reunión de docentes: jueves 12, 3:30 p. m.</b><small>Coordinación · ayer</small></div></li>
        <li>${ico('cake')}<div><b>Camila Alvarado cumple años hoy</b><small>3.º A · el lunes, Diego Benites (1.º A)</small></div></li></ul></section>
  </div>`;
}
