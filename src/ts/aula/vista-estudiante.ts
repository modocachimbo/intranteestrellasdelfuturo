/* El aula del profesor como la usa el estudiante.
   - Con su cuenta (`yo`): resuelve, entrega, escribe y ve su nota.
   - Con el ojito, desde la cuenta del profesor: la misma vista en general, sin datos de nadie y sin guardar nada. */
import { iconoArchivo } from './formatos';
import { ico } from '../core/icons';
import { peso } from './archivos';
import { fechaHora, relativo } from './calendar';
import { entregaDe } from './entregas';
import { tarjetaExamen } from './examen/alumno';
import { finDe } from './examen/intentos';
import { animo, notaGrande, redondo, tarjeta, tonoNota, verRespuestas } from './examen/resultado';
import { cuentaJuego, revisionJuego } from './juego-resultado';
import { RUBRICA, rubricFromGrade } from './reviews';
import type { Review } from './reviews';
import { esc } from './render';
import { corto, color } from './vista-profesor';
import { tieneJuego } from './views/contenido';
import type { Activity, Course, Student, Submission, Week } from './types';

/** Quien está usando el aula: el estudiante, o su familia (que solo mira). */
export interface Yo { s: Student; i: number; mira: boolean }
export interface MiEstado { sub: Submission; rv?: Review }
type Estado = (a: Activity) => MiEstado;

const conNota = (a: Activity) => ['assign', 'quiz', 'h5p'].includes(a.type);
/** La nota que el estudiante ya puede ver. */
export function miNota({ sub, rv }: MiEstado): number | undefined {
  if (sub.oculta) return undefined;
  return rv ? (rv.state === 'graded' && rv.grade !== null ? rv.grade : undefined) : sub.grade;
}
const entrego = (s: Submission) => s.status === 'ontime' || s.status === 'late';

/** Actividades de una semana como las ve el estudiante. */
export const visibles = (w: Week, now?: Date, mio?: Estado): Activity[] => w.activities.filter((a) => !a.hidden).map((a) => {
  if (a.restriction) a = { ...a, restriction: a.restriction.replace('el estudiante entregue', 'entregues') };
  if (!mio || !conNota(a)) return { ...a, stat: undefined };
  const m = mio(a), n = miNota(m), repaso = a.juego === 'tarjetas';
  return { ...a, stat: m.rv?.state === 'returned' ? 'Corrige y vuelve a entregar' : m.sub.examen?.some((i) => !finDe(a, i, m.sub.student.id, now)) ? 'A medias continúa' : n !== undefined && !repaso ? `${n} tu nota` : m.sub.oculta && entrego(m.sub) ? 'Entregado falta tu nota' : entrego(m.sub) ? (repaso ? 'Listo ya repasaste' : 'Entregado en revisión') : now! < (a.open ?? now!) ? undefined : m.sub.status === 'missing' ? 'Faltó no entregaste' : 'Pendiente por hacer' };
});

export const cabeceraEstudiante = (c: Course, yo?: Yo): string => `${yo ? '' : `<div class="pa-ojo" role="region" aria-label="Vista del estudiante">${ico('eye')}<b>Así lo ven tus estudiantes</b>
      <button type="button" id="ojo-salir">${ico('close', 'ico-sm')}Volver a mi vista</button></div>`}
  <header class="pa-cab g-${color}"><div class="pa-fila">${yo ? `<a class="pa-volver" href="estudiante.html" aria-label="Volver a mi inicio" title="Volver a mi inicio">${ico('arrow')}</a>` : ''}<span class="pa-sec" aria-hidden="true">${esc(corto(c))}</span>
      <div class="pa-tit"><h1>${esc(c.name)} ${esc(c.grade)} ${esc(c.section)}</h1><p>${esc(c.campus)} · ${esc(c.teacher)}</p></div></div></header>`;

/** Lo que se hace en una tarea, un examen o una actividad interactiva, según la fecha y lo que ya hizo. */
export function entrega(a: Activity, now: Date, yo?: Yo, m?: MiEstado): string {
  if (a.type === 'quiz') return tarjetaExamen(a, now, yo, m?.sub);
  const cierra = (a.due ?? a.close)!, abre = a.open ?? cierra, juego = tieneJuego(a), cerrada = now > cierra;
  const plazo = `${cerrada ? 'Cerró' : a.type === 'assign' ? 'Vence' : 'Cierra'} ${relativo(cierra, now)}`, fecha = fechaHora(cierra);
  if (now < abre) return tarjeta(redondo('clock'), 'Aún no abre', `Abre: <b>${fechaHora(abre)}</b>`, '', 'cielo');
  const n = m && a.juego !== 'tarjetas' ? miNota(m) : undefined, mio = yo && entregaDe(a.id, yo.s.id), hecho = !!m && entrego(m.sub);
  const nota = n === undefined ? '' : notaGrande(n), tono = n === undefined ? undefined : tonoNota(n), sobre = n === undefined ? '' : 'Tu nota';
  if (a.type !== 'assign') {
    const det = n !== undefined && m!.sub.detalle?.length ? m!.sub.detalle : undefined;
    const boton = (t: string, practica: boolean) => (juego && !yo?.mira ? `<button class="btn ${det ? 'btn-ghost' : 'btn-primary al-ir'}" type="button" data-jugar${practica ? '="practica"' : ''}>${t}${ico('arrow', 'ico-sm')}</button>` : ''), resto = (b: string) => `${det ? cuentaJuego(a, det) : ''}${b || det ? `<div class="al-pie corto">${b}${det ? verRespuestas() : ''}</div>` : ''}${det ? revisionJuego(a, det, { respuestas: cerrada }) : ''}`;
    const datos = 'Puedes repetirla: vale tu mejor nota.';
    if (cerrada) return tarjeta(nota || redondo('clock'), n !== undefined ? animo(n) : yo && !hecho ? 'No lo hiciste a tiempo' : 'Plazo cerrado', `Cerró: ${fecha} ${juego ? 'Puedes practicar: ya no cambia la nota.' : ''}`, resto(boton('Practicar otra vez', true)), tono ?? (yo && !hecho ? 'rojo' : 'gris'), sobre);
    if (hecho) return tarjeta(nota || redondo('checkc'), n !== undefined ? animo(n) : 'Listo', `${plazo}. ${a.juego === 'tarjetas' ? 'Repasa las veces que quieras.' : 'Vale tu mejor nota.'}`, resto(boton('Intentar otra vez', false)), tono ?? 'verde', sobre);
    return tarjeta(redondo('timer'), plazo, `${fecha} ${a.juego === 'tarjetas' ? 'Es para repasar, no lleva nota.' : datos}`, resto(boton('Comenzar', false)), 'lima');
  }
  // Tarea
  const devuelta = m?.rv?.state === 'returned', mira = !!yo?.mira;
  const suyo = mio && (mio.adjuntos?.length || mio.texto) ? `<div class="co-adj co-mio">${mio.texto ? `<p class="desc">${esc(mio.texto)}</p>` : ''}${(mio.adjuntos ?? []).length ? `<ul class="file-list co-arch">${mio.adjuntos!.map((x) => `<li><span class="ic con-fm">${iconoArchivo(x)}</span><span class="grow">${esc(x.name)}<small>${peso(x.size)}</small></span></li>`).join('')}</ul>` : ''}</div>` : '';
  const enlace = (t: string) => `<a class="btn btn-ghost" href="#e-${a.id}-${yo!.i}">${ico('eye', 'ico-sm')}${t}</a>`, ver = yo && devuelta ? enlace('Ver comentarios y correcciones') : '';
  if (n !== undefined) {
    const pts = m!.rv ? m!.rv.rubric : rubricFromGrade(n), rubrica = pts.every((x) => x !== null) ? `<ul class="rs-rub">${RUBRICA.map((c, i) => { const p = pts[i]!, l = c.levels.find((x) => x[1] === p); return `<li class="${p > 3 ? 'bien' : p > 2 ? 'medio' : 'mal'}"><b>${c.name}</b><span>${p}<small> de 5</small></span><i style="--p:${p * 20}%"></i><p>${l ? `${l[0]}: ${l[2].toLowerCase()}` : ''}</p></li>`; }).join('')}</ul>` : '';
    const abrir = yo && m!.sub.file ? enlace('Abrir mi trabajo con las marcas') : '', hay = rubrica || suyo || abrir;
    return tarjeta(nota, animo(n), esc(m!.rv?.feedback || m!.sub.feedback || 'Tu docente ya la revisó.'), hay ? `<div class="al-pie corto">${verRespuestas('btn-primary', 'mis correcciones')}</div><section class="rs-caja" id="mis-respuestas" hidden><div class="rs-cab"><div><h2>${rubrica ? 'Cómo se calificó' : 'Tu trabajo'}</h2></div>${abrir}</div>${rubrica}${suyo}</section>` : '', tono, sobre);
  }
  const form = mira ? '' : `<form class="card card-pad ent" id="entrega-form"><h2 class="sec-t">${ico('upload', 'ico-sm')}${hecho || devuelta ? 'Cambiar mi entrega' : 'Tu trabajo'}</h2>
    <ul class="pp-arch" id="ent-lista"></ul><label class="pp-subir">${ico('upload')}<span><b>Elegir archivos o tomar foto</b><small>PDF, fotos o Word</small></span><input type="file" id="ent-archivos" multiple></label>
    <label class="fld">Escribe algo a tu docente<textarea id="ent-texto" rows="2" placeholder="Opcional">${esc(devuelta ? '' : mio?.texto ?? '')}</textarea></label><p class="pa-error" id="ent-error" role="alert" hidden></p>
    <button class="btn btn-primary" type="submit">${ico('checkc', 'ico-sm')}${hecho || devuelta ? 'Volver a entregar' : 'Entregar'}</button></form>`;
  if (devuelta) return tarjeta(redondo('undo'), 'Corrige y vuelve a entregar', esc(m!.rv!.feedback || 'Tu docente te pide cambios.'), ver ? `<div class="al-pie corto">${ver}</div>` : '', 'naranja') + form;
  if (hecho) return tarjeta(redondo('checkc'), `Entregado${m!.sub.status === 'late' ? ' tarde' : ''}`, `${esc(m!.sub.when ?? '')} Tu docente lo está revisando.`, suyo, 'verde') + (cerrada || !mio ? '' : form);
  return tarjeta(redondo('clock'), plazo, `${fecha}${cerrada ? ' Todavía puedes entregar, pero saldrá como tarde.' : ''}`, '', cerrada ? 'rojo' : 'lima') + form;
}
