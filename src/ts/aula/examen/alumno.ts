/* Cuestionario o examen como lo ve el estudiante: reglas antes de empezar, espera y resultado. */
import { ico } from '../../core/icons';
import { fechaHora, relativo } from '../calendar';
import { submissionsFor } from '../data/students';
import { entregaDe } from '../entregas';
import { esc } from '../render';
import type { Activity, Intento, Student, Submission } from '../types';
import { MODOS, cierreDe, configDe, cuantas, intentosDe, plazo } from './config';
import { cuandoVe, elegido, empezar, finDe, guardarIntentos, limiteDe, resultadosListos, veRespuestas, ya } from './intentos';
import { preguntasDe } from './preguntas-de';
import { hidratarFotos, rendir } from './rendir';
import { notaGrande, revision } from './resultado';

interface Quien { s: Student; i: number; mira: boolean }
const tarjeta = (icono: string, h2: string, p: string, resto = '') => `<section class="card st-result pending">${icono}<div class="st-grade-info"><h2>${h2}</h2><p>${p}</p>${resto}</div></section>`;
const redondo = (i: string) => `<div class="st-icon">${ico(i)}</div>`;
const veces = (n: number) => (n === Infinity ? 'los intentos que quieras' : n === 1 ? '1 intento' : `${n} intentos`);
const VALE = { mejor: 'vale tu mejor nota', ultima: 'vale el último', promedio: 'vale el promedio' };

/** Lo que conviene saber antes de empezar. */
export function reglas(a: Activity, sid?: string): string {
  const c = configDe(a), n = cuantas(a, preguntasDe(a).length), max = intentosDe(a, sid);
  const xs: [string, string][] = [
    ['exam', `${n} ${n === 1 ? 'pregunta' : 'preguntas'}${c.vista === 'una' ? ', una a la vez' : ''}${c.vista === 'una' && !c.volver ? '. No puedes regresar a la anterior' : ''}`],
    ['timer', c.tiempo === 'duracion' ? `${a.minutes ?? 20} minutos desde que comienzas. Si sales, el tiempo sigue` : c.tiempo === 'horario' ? 'Todos terminan a la hora de cierre' : 'Sin límite de tiempo hasta el cierre'],
    ['undo', `${veces(max)[0].toUpperCase()}${veces(max).slice(1)}${max > 1 ? `: ${VALE[c.vale]}` : ''}`],
    ['eye', `Ves tu nota ${cuandoVe(a)}`],
  ];
  if (c.descuento) xs.push(['close', `Una respuesta incorrecta resta ${c.descuento === 1 ? 'todo' : c.descuento === 0.5 ? 'la mitad de' : 'un cuarto de'} su puntaje. En blanco no resta`]);
  if (c.vigilar) xs.push(['lock', 'No salgas de la pantalla: queda registrado']);
  return `<ul class="al-reglas">${xs.map(([i, t]) => `<li>${ico(i, 'ico-sm')}<span>${t}</span></li>`).join('')}</ul>`;
}
const clave = (a: Activity) => (configDe(a).clave ? `<label class="fld al-clave">Clave que te dio tu docente<input type="text" id="al-clave" autocomplete="off" autocapitalize="off"></label><p class="pa-error" id="al-error" role="alert" hidden></p>` : '');
const boton = (t: string, v: string) => `<button class="btn btn-primary" type="button" data-rendir="${v}">${t}</button>`;

export function tarjetaExamen(a: Activity, now: Date, yo?: Quien, sub?: Submission): string {
  const qs = preguntasDe(a), sid = yo?.s.id, cierra = cierreDe(a, sid), abre = a.open ?? cierra, puede = !yo?.mira, tipo = MODOS[configDe(a).modo][0].toLowerCase();
  if (now < abre) return tarjeta(redondo('clock'), 'Aún no abre', `Abre: ${fechaHora(abre)}`, reglas(a, sid));
  if (!qs.length) return tarjeta(redondo('clock'), 'Todavía no tiene preguntas', 'Tu docente lo está preparando.');
  const its = sub?.examen ?? [], hechos = its.filter((i) => finDe(a, i, sid, now)), curso = its.find((i) => !finDe(a, i, sid, now)), quedan = intentosDe(a, sid) - hechos.length, abierto = now <= cierra;
  if (curso) return tarjeta(redondo('timer'), 'Lo dejaste a medias', configDe(a).tiempo === 'libre' ? `Puedes seguir hasta: ${fechaHora(cierra)}` : `El tiempo sigue corriendo. Termina: ${fechaHora(limiteDe(a, curso, sid))}`, puede ? boton('Continuar', 'seguir') : '');
  const otra = abierto && quedan > 0 && puede ? `${clave(a)}${boton('Intentar otra vez', 'nuevo')}` : '';
  if (sub && (hechos.length || sub.status === 'ontime' || sub.status === 'late')) {
    const queda = abierto && quedan > 0 ? ` Te ${quedan === 1 ? 'queda 1 intento' : quedan === Infinity ? 'quedan intentos' : `quedan ${quedan} intentos`}.` : '';
    if (sub.oculta) {
      const r = configDe(a).resultados, van = r === 'todos' ? submissionsFor(a, now).filter((s) => s.status === 'ontime' || s.status === 'late').length : 0;
      return tarjeta(redondo('checkc'), 'Entregado', `Verás tu nota y tus errores ${cuandoVe(a)}${r === 'todos' || r === 'cierre' ? ` (${fechaHora(cierra)})` : ''}.${van ? ` Ya entregaron ${van}.` : ''}${queda}`, otra);
    }
    const x = elegido(a, qs, sub, now);
    if (!x) return tarjeta(sub.grade !== undefined ? notaGrande(sub.grade) : redondo('checkc'), sub.grade !== undefined ? 'Tu nota' : 'Entregado', esc(sub.feedback ?? ''), otra);
    const c = configDe(a), falta = sub.porRevisar ?? 0, ok = veRespuestas(a, sub, now), practica = puede && !abierto && ok && c.muestra === 'todo' ? '<button class="btn btn-ghost" type="button" data-rendir="practica">Practicar</button>' : '';
    const h = sub.grade !== undefined ? tarjeta(notaGrande(sub.grade), 'Tu nota', `${x.it.comentario ? esc(x.it.comentario) : `Terminaste: ${sub.when}`}${hechos.length > 1 ? `. De ${hechos.length} intentos, ${VALE[c.vale]}` : ''}.${queda}`.replace('..', '.'), otra || practica)
      : tarjeta(redondo('clock'), `Falta calificar ${falta === 1 ? 'una respuesta' : `${falta} respuestas`}`, `Tu docente la está revisando. Hasta ahora llevas ${x.r.nota} de 20.${queda}`, otra);
    return h + (c.muestra === 'nota' ? '' : revision(a, qs, x.it, { errores: true, respuestas: ok && c.muestra === 'todo' }));
  }
  if (!abierto) return tarjeta(redondo('clock'), yo ? 'No lo hiciste a tiempo' : 'Plazo cerrado', `Cerró: ${fechaHora(cierra)}`, puede && resultadosListos(a, [], now) ? '<button class="btn btn-ghost" type="button" data-rendir="practica">Practicar sin nota</button>' : '');
  return tarjeta(redondo('timer'), `Tu ${tipo} está abierto`, `Cierra ${relativo(cierra, now)}: ${fechaHora(cierra)}`, `${reglas(a, sid)}${puede ? `${clave(a)}${boton('Comenzar', 'nuevo')}` : ''}`);
}

export interface Hacer { a: Activity; yo?: Student; ahora: Date; dibujar: () => void; aviso: (t: string) => void }
/** Empieza, sigue o practica. Sin `yo` es una prueba: nada se guarda. */
export function abrirExamen(que: string, m: Hacer): void {
  const { a, yo } = m, qs = preguntasDe(a), c = configDe(a);
  if (!yo || que === 'practica') { probar(m); return; }
  const its = [...(entregaDe(a.id, yo.id)?.examen ?? [])];
  let it = its.find((i) => !finDe(a, i, yo.id));
  if (!it) {
    const e = document.getElementById('al-error'), v = (document.getElementById('al-clave') as HTMLInputElement | null)?.value.trim();
    if (c.clave && v !== c.clave) { if (e) { e.textContent = v ? 'Esa clave no es.' : 'Escribe la clave.'; e.hidden = false; } return; }
    if (ya() > cierreDe(a, yo.id) || its.length >= intentosDe(a, yo.id)) { m.aviso('Ya cerró o ya usaste tus intentos.'); m.dibujar(); return; }
    it = empezar(a, yo.id, qs); its.push(it);
  }
  const suyo = it;
  rendir({ a, qs, it, sid: yo.id, prueba: false, guardar: () => guardarIntentos(a, yo.id, its), fin: (_, t) => { m.dibujar(); m.aviso(t ? 'Se acabó el tiempo: se entregó lo que respondiste' : 'Entregado'); void suyo; } });
}
/** Lo rinde sin guardar y ve el resultado en el momento. */
function probar(m: Hacer): void {
  const { a } = m, qs = preguntasDe(a), it: Intento = { ...empezar(a, 'prueba', qs) };
  // En una prueba el tiempo es el de cada estudiante, aunque ya haya cerrado
  const b: Activity = { ...a, close: new Date(+ya() + (configDe(a).tiempo === 'duracion' ? a.minutes ?? 20 : 180) * 60000 + 500), due: undefined, permisos: undefined };
  rendir({ a: b, qs, it, prueba: true, guardar: () => true, salir: () => { /* vuelve a la página */ }, fin: () => {
    const j = document.getElementById('jugar');
    if (!j) return;
    j.hidden = false; j.innerHTML = `<div class="rs-prueba"><h2>Así termina el estudiante</h2><button class="btn btn-ghost" type="button" data-cerrar-prueba>${ico('close', 'ico-sm')}Cerrar</button></div>${pruebaRes(b, it)}`;
    hidratarFotos(j, qs, [it]); j.scrollIntoView({ block: 'start' });
  } });
}
function pruebaRes(a: Activity, it: Intento): string {
  const qs = preguntasDe(a), r = elegido(a, qs, { student: { id: 'x' } as Student, status: 'ontime', examen: [it] })!.r;
  return tarjeta(notaGrande(r.nota), 'Nota de la prueba', `No se guarda. ${r.pendientes ? `Falta calificar ${r.pendientes} de respuesta libre.` : 'Todo se calificó solo.'}`) + revision(a, qs, it, { errores: true, respuestas: true });
}
/** Resumen de una línea para la portada del profesor. */
export const enCorto = (a: Activity) => `${cuantas(a, preguntasDe(a).length)} preguntas · ${plazo(a)}`;
