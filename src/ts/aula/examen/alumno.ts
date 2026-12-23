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
import { animo, conteo, notaGrande, redondo, revision, tarjeta, tonoNota, verRespuestas } from './resultado';

interface Quien { s: Student; i: number; mira: boolean }
const VALE = { mejor: 'vale tu mejor nota', ultima: 'vale el último', promedio: 'vale el promedio' };
/** Lo que se toca: al costado si es un solo botón (`corto`), o al pie. */
const pie = (h: string, corto = !h.includes('al-clave')) => (h ? `<div class="al-pie${corto ? ' corto' : ''}">${h}</div>` : '');

/** Lo que conviene saber antes de empezar. */
export function reglas(a: Activity, sid?: string): string {
  const c = configDe(a), n = cuantas(a, preguntasDe(a).length), max = intentosDe(a, sid);
  const datos: [icono: string, color: string, t: string, d: string][] = [
    ['tasks', 'cielo', String(n), n === 1 ? 'pregunta' : 'preguntas'],
    c.tiempo === 'duracion' ? ['timer', 'oro', String(a.minutes ?? 20), 'minutos'] : ['timer', 'oro', c.tiempo === 'horario' ? 'Hasta el cierre' : 'Sin límite', c.tiempo === 'horario' ? 'todos terminan juntos' : 'de tiempo'],
    ['redo', 'rosa', max === Infinity ? 'Libres' : String(max), max === 1 ? 'intento' : `intentos, ${VALE[c.vale]}`],
  ];
  const xs: [string, string][] = [];
  if (!c.regresa) xs.push(['arrow', 'Sale <b>una pregunta por vez</b>. Al pasar a la siguiente ya no puedes regresar.']);
  if (c.tiempo === 'duracion') xs.push(['clock', 'El tiempo corre desde que comienzas y <b>sigue aunque salgas</b>.']);
  if (c.vigilar) xs.push(['lock', '<b>No salgas de la pantalla:</b> queda registrado.']);
  if (c.descuento) xs.push(['close', `Una incorrecta <b>resta ${c.descuento === 1 ? 'todo' : c.descuento === 0.5 ? 'la mitad de' : 'un cuarto de'} su puntaje</b>. En blanco no resta.`]);
  xs.push(['eye', `Ves tu nota <b>${cuandoVe(a)}</b>.`]);
  return `<ul class="al-datos">${datos.map(([i, g, t, d]) => `<li class="g-${g}">${ico(i)}<b${/^\d+$/.test(t) ? '' : ' class="t"'}>${t}</b><span>${d}</span></li>`).join('')}</ul>
    <div class="al-ojo"><h3>Antes de empezar</h3><ul class="al-reglas">${xs.map(([i, t]) => `<li>${ico(i)}<span>${t}</span></li>`).join('')}</ul></div>`;
}
const clave = (a: Activity) => (configDe(a).clave ? `<label class="fld al-clave">Clave que te dio tu docente<input type="text" id="al-clave" autocomplete="off" autocapitalize="off"></label><p class="pa-error" id="al-error" role="alert" hidden></p>` : '');
const boton = (t: string, v: string) => `<button class="btn btn-primary al-ir" type="button" data-rendir="${v}">${t}${ico('arrow', 'ico-sm')}</button>`;
const practicar = (t: string) => `<button class="btn btn-ghost" type="button" data-rendir="practica">${ico('redo', 'ico-sm')}${t}</button>`;

export function tarjetaExamen(a: Activity, now: Date, yo?: Quien, sub?: Submission): string {
  const qs = preguntasDe(a), sid = yo?.s.id, cierra = cierreDe(a, sid), abre = a.open ?? cierra, puede = !yo?.mira, tipo = MODOS[configDe(a).modo][0].toLowerCase();
  if (now < abre) return tarjeta(redondo('clock'), 'Aún no abre', `Abre ${relativo(abre, now)}: <b>${fechaHora(abre)}</b>`, reglas(a, sid), 'cielo');
  if (!qs.length) return tarjeta(redondo('clock'), 'Todavía no tiene preguntas', 'Tu docente lo está preparando.');
  const its = sub?.examen ?? [], hechos = its.filter((i) => finDe(a, i, sid, now)), curso = its.find((i) => !finDe(a, i, sid, now)), quedan = intentosDe(a, sid) - hechos.length, abierto = now <= cierra;
  if (curso) return tarjeta(redondo('timer'), 'Lo dejaste a medias', configDe(a).tiempo === 'libre' ? `Puedes seguir hasta: <b>${fechaHora(cierra)}</b>` : `El tiempo sigue corriendo. Termina: <b>${fechaHora(limiteDe(a, curso, sid))}</b>`, puede ? pie(boton('Continuar', 'seguir')) : '', 'naranja');
  const otra = abierto && quedan > 0 && puede ? `${clave(a)}${boton('Intentar otra vez', 'nuevo')}` : '';
  if (sub && (hechos.length || sub.status === 'ontime' || sub.status === 'late')) {
    const queda = abierto && quedan > 0 ? ` Te ${quedan === 1 ? 'queda 1 intento' : quedan === Infinity ? 'quedan intentos' : `quedan ${quedan} intentos`}.` : '';
    if (sub.oculta) {
      const r = configDe(a).resultados, van = r === 'todos' ? submissionsFor(a, now).filter((s) => s.status === 'ontime' || s.status === 'late').length : 0;
      return tarjeta(redondo('checkc'), 'Entregado', `Verás tu nota y tus errores ${cuandoVe(a)}${r === 'todos' || r === 'cierre' ? ` (${fechaHora(cierra)})` : ''}.${van ? ` Ya entregaron ${van}.` : ''}${queda}`, pie(otra), 'verde');
    }
    const x = elegido(a, qs, sub, now);
    if (!x) return sub.grade !== undefined ? tarjeta(notaGrande(sub.grade), animo(sub.grade), esc(sub.feedback ?? ''), pie(otra), tonoNota(sub.grade), 'Tu nota') : tarjeta(redondo('checkc'), 'Entregado', esc(sub.feedback ?? ''), pie(otra), 'verde');
    const c = configDe(a), falta = sub.porRevisar ?? 0, ok = veRespuestas(a, sub, now), practica = puede && !abierto && ok && c.muestra === 'todo' ? practicar('Practicar otra vez') : '', min = x.it.fin ? Math.max(1, Math.round((+new Date(x.it.fin) - +new Date(x.it.inicio)) / 60000)) : 0;
    const rev = c.muestra === 'nota' ? '' : revision(a, qs, x.it, { errores: true, respuestas: ok && c.muestra === 'todo' }), botones = pie(`${otra || practica}${rev ? verRespuestas(otra ? 'btn-ghost' : 'btn-primary') : ''}`);
    const cuenta = c.muestra === 'nota' ? '' : conteo(x.r, x.it), dice = x.it.comentario ? `<div class="rs-nota">${ico('chat')}<div><b>Tu docente te dice</b><p>${esc(x.it.comentario)}</p></div></div>` : '';
    return sub.grade !== undefined ? tarjeta(notaGrande(sub.grade), animo(sub.grade), `Terminaste el ${sub.when}${min ? ` en <b>${min} min</b>` : ''}.${hechos.length > 1 ? ` De ${hechos.length} intentos, ${VALE[c.vale]}.` : ''}${queda}`, `${cuenta}${dice}${botones}${rev}`, tonoNota(sub.grade), 'Tu nota')
      : tarjeta(redondo('clock'), `Falta calificar ${falta === 1 ? 'una respuesta' : `${falta} respuestas`}`, `Tu docente la está revisando. Hasta ahora llevas <b>${x.r.nota} de 20</b>.${queda}`, `${cuenta}${botones}${rev}`, 'oro');
  }
  if (!abierto) return tarjeta(redondo('clock'), yo ? 'No lo hiciste a tiempo' : 'Plazo cerrado', `Cerró: <b>${fechaHora(cierra)}</b>`, puede && resultadosListos(a, [], now) ? pie(practicar('Practicar sin nota')) : '', yo ? 'rojo' : 'gris');
  return tarjeta(redondo('timer'), `Tu ${tipo} está abierto`, `Cierra ${relativo(cierra, now)}: <b>${fechaHora(cierra)}</b>`, `${reglas(a, sid)}${puede ? pie(`${clave(a)}${boton('Comenzar', 'nuevo')}`, false) : ''}`, 'lima');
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
  return tarjeta(notaGrande(r.nota), animo(r.nota), `No se guarda. ${r.pendientes ? `Falta calificar ${r.pendientes} de respuesta libre.` : 'Todo se calificó solo.'}`, `${conteo(r, it)}${pie(verRespuestas())}${revision(a, qs, it, { errores: true, respuestas: true })}`, tonoNota(r.nota), 'Nota de la prueba');
}
/** Resumen de una línea para la portada del profesor. */
export const enCorto = (a: Activity) => `${cuantas(a, preguntasDe(a).length)} preguntas · ${plazo(a)}`;
