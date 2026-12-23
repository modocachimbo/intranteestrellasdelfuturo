/* Herramientas de edición del aula en la intranet del profesor: formulario corto, cómo se divide el curso, cómo son las clases,
   orden de las actividades y copia a otras secciones. En los colegios se usan las ventanas de render.ts y views/share.ts. */
import { botonEcuacion } from './ecuaciones/ventana';
import { ico } from '../core/icons';
import { misAulas } from '../profesor/aulas';
import type { AulaProf } from '../profesor/aulas';
import { COMPETENCIAS, TYPES } from './catalog';
import { MODOS as MODOS_EXAMEN, RECOMENDADO, configDe } from './examen/config';
import { numero } from './examen/calculo';
import { MEET } from './data/quimica-3a';
import { campoFecha, con, corta, duracion, escucharFechas, local, panelFecha, pintarFechas } from './fechas';
import { FORMATOS, hoja } from './formatos';
import type { Formato } from './formatos';
import { cuantasPreguntas, escucharPartes, leerPartes, prepararPartes } from './partes';
import { alCambiarDePaso, irAPaso, navegacion, pieDePasos, prepararPasos, resumirPasos, titulosDePasos } from './pasos';
import { corte, forma, nombreDe, parte, tramosDe, unidades } from './estructura';
import { esc } from './render';
import { Store, allWeeks } from './store';
import type { Modo } from './store';
import type { Activity, ActivityType, BankQuestion, ConfigExamen, Course, Period, Unit, Week } from './types';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const campo = (id: string) => $(`#${id}`) as unknown as HTMLInputElement;

// ---------- Formulario de actividades ----------
const CON_ENLACE: ActivityType[] = ['file', 'folder', 'url', 'video', 'live'];
const CON_ENTREGA: ActivityType[] = ['assign', 'quiz', 'h5p'];
const cabeza = (id: string, icono: string, titulo: string, sub: string, idIcono = '') => `<div class="win-head"><span class="ico-tile"${idIcono ? ` id="${idIcono}"` : ''}>${ico(icono)}</span>
  <div class="grow"><h2 id="${id}-t">${titulo}</h2><p id="${id}-sub">${sub}</p></div><button class="win-close" type="button" data-close aria-label="Cerrar">${ico('close')}</button></div>`;

/** Todo lo que se puede agregar, a la vista: lo que hace el estudiante y lo que solo consulta. */
const ELEGIR: [string, [ActivityType, string][]][] = [
  ['Actividades', [['assign', 'Entregan y calificas'], ['quiz', ''], ['h5p', 'Crucigrama o relacionar'], ['forum', 'Debate o consultas'], ['live', 'Clase por Meet o Zoom'], ['survey', 'Opinión rápida del aula'], ['glossary', 'Términos entre todos']]],
  ['Recursos', [['pizarra', 'Presenta y escribe en clase'], ['video', 'De YouTube o tu equipo'], ['url', 'Sitio web o simulador'], ['folder', 'Varios archivos juntos'], ['page', 'Texto escrito en el aula']]],
];
const ARCHIVOS: Formato[] = ['pdf', 'word', 'powerpoint', 'excel', 'imagen', 'audio', 'otro'];
export const elegirTipo = (): string => {
  const [act, rec] = ELEGIR.map(([t, xs]) => `<section><h3>${t}</h3><div>${xs.map(([id, d]) => id === 'quiz' ? (['cuestionario', 'examen'] as const).map((m) => `<button class="chooser-item cat-eval" type="button" data-type="quiz" data-modo="${m}"><span class="ic">${ico(m === 'examen' ? 'exam' : 'checkc')}</span><span><b>${MODOS_EXAMEN[m][0]}</b><small>${m === 'examen' ? 'Formal, a una hora fija' : 'Práctica, varios días'}</small></span></button>`).join('') : `<button class="chooser-item cat-${TYPES[id].cat}" type="button" data-type="${id}"><span class="ic">${ico(TYPES[id].icon)}</span><span><b>${TYPES[id].name}</b><small>${d}</small></span></button>`).join('')}</div></section>`);
  const arch = `<section class="el-arch"><h3>Archivos</h3><div>${ARCHIVOS.map((f) => `<button class="chooser-item" type="button" data-type="file" data-formato="${f}">${hoja(f)}<b>${FORMATOS[f].nombre}</b></button>`).join('')}</div></section>`;
  return `<dialog class="win" id="win-chooser" aria-labelledby="win-chooser-t">${cabeza('win-chooser', 'plus', '¿Qué quieres agregar?', '')}
  <div class="win-body pa-elegir">${act}${arch}${rec}</div></dialog>`;
};

/** Una sola elección, con todas las opciones a la vista. Con ayuda son tarjetas; sin ayuda, botones en fila. */
type Op = [valor: string, titulo: string, ayuda?: string];
const elegirDe = (paso: number, id: string, t: string, xs: Op[], cols = 0) => `<fieldset class="full ep-ops${cols ? '' : ' fila'}" data-solo="examen" data-paso="${paso}" id="${id}"><legend>${t}</legend><div${cols ? ` style="--c:${cols}"` : ''}>${xs.map(([v, b, d]) => `<label><input type="radio" name="${id}" value="${v}"><span><b>${b}</b>${d ? `<small>${d}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
const elegida = (id: string) => $<HTMLInputElement>(`#act-form [name="${id}"]:checked`)!;
const elegir = (id: string, v: string) => { ($<HTMLInputElement>(`#act-form [name="${id}"][value="${v}"]`) ?? $<HTMLInputElement>(`#act-form [name="${id}"]`)!).checked = true; };
const interruptor = (paso: number, id: string, t: string, d: string) => `<label class="ep-si full" data-solo="examen" data-paso="${paso}"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" role="switch" id="${id}"></label>`;

// ---------- Configuración del cuestionario o examen ----------
const modoElegido = () => elegida('ex-modo').value as ConfigExamen['modo'];
function ponerExamen(c: ConfigExamen, minutos: number, intentos: number): void {
  elegir('ex-modo', c.modo); elegir('f-int', String(intentos)); campo('f-min').value = String(minutos);
  for (const k of ['tiempo', 'vale', 'resultados', 'muestra'] as const) elegir(`ex-${k}`, c[k]);
  elegir('ex-descuento', String(c.descuento)); elegir('ex-avance', c.regresa ? 'libre' : 'sigue'); campo('ex-sacar').value = c.sacar ? String(c.sacar) : ''; campo('ex-clave').value = c.clave;
  campo('ex-mp').checked = c.mezclaPreguntas; campo('ex-mo').checked = c.mezclaOpciones; campo('ex-vigilar').checked = c.vigilar;
}
const leerExamen = (): ConfigExamen => ({
  modo: modoElegido(), tiempo: elegida('ex-tiempo').value as ConfigExamen['tiempo'], vale: elegida('ex-vale').value as ConfigExamen['vale'],
  resultados: elegida('ex-resultados').value as ConfigExamen['resultados'], muestra: elegida('ex-muestra').value as ConfigExamen['muestra'], descuento: numero(elegida('ex-descuento').value), sacar: Math.max(0, Math.floor(Number(campo('ex-sacar').value) || 0)), clave: campo('ex-clave').value.trim(),
  mezclaPreguntas: campo('ex-mp').checked, mezclaOpciones: campo('ex-mo').checked, regresa: elegida('ex-avance').value === 'libre', vigilar: campo('ex-vigilar').checked });
const titulo = (id: string) => elegida(id).nextElementSibling!.querySelector('b')!.textContent!;
/** Resume cada paso en su botón y esconde lo que no aplica. */
function contarExamen(): void {
  const c = leerExamen(), n = cuantasPreguntas(), desde = new Date(campo('f-from').value), min = Number(campo('f-min').value) || 20;
  $('#f-min-c')!.hidden = c.tiempo !== 'duracion'; $('#ex-vale')!.hidden = elegida('f-int').value === '1';
  document.querySelectorAll<HTMLElement>('[data-minutos]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.minutos === campo('f-min').value)));
  $('#ex-ojo')!.hidden = c.resultados !== 'terminar';
  const nombre = campo('f-name').value.trim();
  resumirPasos([
    [nombre || 'Falta el nombre', !nombre],
    [n ? `${n} ${n === 1 ? 'pregunta' : 'preguntas'}` : 'Falta agregar', !n],
    [isNaN(+desde) ? 'Falta la fecha' : `${corta(desde)} · ${c.tiempo === 'duracion' ? `${min} min` : c.tiempo === 'horario' ? 'hasta el cierre' : 'sin límite'}`, isNaN(+desde) || !!tiempoAbierto()?.mal],
    [[c.mezclaPreguntas || c.mezclaOpciones ? 'Al azar' : 'Mismo orden', c.regresa ? 'libre' : 'sin regresar', c.clave ? 'con clave' : ''].filter(Boolean).join(' · '), false],
    [titulo('ex-resultados'), false],
  ]);
}
/** Cuánto queda abierto, o por qué no puede ser. */
function tiempoAbierto(): { t: string; mal: boolean } | null {
  const a = new Date(campo('f-from').value), b = new Date(campo('f-due').value);
  if (isNaN(+a) || isNaN(+b)) return null;
  return b <= a ? { t: 'El cierre tiene que ser después del inicio.', mal: true } : { t: `Queda abierto ${duracion(+b - +a)}.`, mal: false };
}
function contarFechas(): void {
  pintarFechas();
  const d = $('#f-dura')!, x = tiempoAbierto();
  d.textContent = x?.t ?? ''; d.classList.toggle('mal', !!x?.mal);
}

export function formulario(): string {
  return `<dialog class="win corta" id="win-form" aria-labelledby="win-form-t"><form id="act-form" class="win-form">
    ${cabeza('win-form', 'tasks', '', '', 'win-form-ic')}
    ${navegacion()}
    <div class="win-body"><div class="form-grid" style="padding:0">
      ${titulosDePasos()}
      ${elegirDe(1, 'ex-modo', '¿Qué vas a crear?', (['cuestionario', 'examen'] as const).map((m) => [m, ...MODOS_EXAMEN[m]] as Op), 2)}
      <label class="fld full" data-paso="1">Nombre<input type="text" id="f-name" placeholder="Ej. Ficha: nomenclatura de alcanos" required></label>
      <label class="fld full" data-paso="1"><span id="f-desc-t">Indicaciones</span><textarea id="f-desc"></textarea><span class="pp-fmt" data-solo="formato"><button type="button" data-fmt="## ">Título</button><button type="button" data-fmt="- ">Lista</button><button type="button" data-fmt="**">Negrita</button></span><span class="pp-fmt">${botonEcuacion()}</span></label>
      <label class="fld full" data-solo="enlace">Enlace<input type="url" id="f-url" placeholder="https://…"><span class="hint" id="f-url-h"></span></label>
      ${campoFecha('f-from', 'Disponible desde', 'desde', 3)}${campoFecha('f-due', 'Fecha de entrega', 'entrega', 3, 'f-from')}
      <p class="full ep-dura" id="f-dura" data-solo="entrega" data-paso="3" aria-live="polite"></p>
      ${elegirDe(3, 'ex-tiempo', 'Tiempo para responder', [['duracion', 'Minutos por estudiante', 'Desde que comienza.'], ['horario', 'Hasta la hora de cierre', 'Todos terminan juntos.'], ['libre', 'Sin límite', 'Hasta que cierre.']], 3)}
      <div class="full" id="f-min-c" data-solo="minutos" data-paso="3"><label class="fld"><span id="f-min-t">Minutos</span><input type="number" id="f-min" min="1" max="240"></label><span class="ep-min" data-solo="examen">${[10, 15, 20, 30, 45, 60, 90].map((m) => `<button type="button" data-minutos="${m}">${m}</button>`).join('')}</span></div>
      ${elegirDe(3, 'f-int', 'Intentos', [['1', '1'], ['2', '2'], ['3', '3'], ['5', '5'], ['0', 'Sin límite']])}
      ${elegirDe(3, 'ex-vale', '¿Cuál nota vale?', [['mejor', 'La mejor'], ['ultima', 'La última'], ['promedio', 'El promedio']])}
      <label class="fld" data-solo="entrega" data-paso="1">Competencia<select id="f-comp">${COMPETENCIAS.map((c) => `<option value="${c.split(' · ')[0]}">${c}</option>`).join('')}</select></label>
      <label class="fld" data-solo="entrega" data-paso="1">Columna del registro<select id="f-des"><option>D1</option><option>D2</option></select></label>
      <label class="fld full" data-solo="grabacion">Enlace de la grabación<input type="url" id="f-grab" placeholder="Opcional, después de la clase"></label>
      <label class="check full" data-solo="dentro"><input type="checkbox" id="f-dentro">Abrir dentro del aula (ideal para simuladores como PhET)</label>
      <label class="check full" data-solo="solo"><input type="checkbox" id="f-solo">Solo yo publico (para avisos)</label>
      <div class="full pp" id="f-partes" data-paso="2"></div>
      ${elegirDe(4, 'ex-avance', '¿Cómo pasan de una pregunta a otra?', [['sigue', 'Solo con Siguiente', 'Responden, pasan y ya no regresan.'], ['libre', 'Libre', 'Con números, Anterior y Siguiente.']], 2)}
      ${interruptor(4, 'ex-mp', 'Preguntas en distinto orden', 'La 1 de uno es la 5 de otro.')}${interruptor(4, 'ex-mo', 'Alternativas en distinto orden', 'La “A” de uno puede ser la “C” de otro.')}${interruptor(4, 'ex-vigilar', 'Avisarme si salen de la pantalla', 'Y no dejar copiar ni pegar.')}
      <label class="fld" data-solo="examen" data-paso="4">¿Cuántas le tocan a cada uno?<input type="number" id="ex-sacar" min="0" max="200" placeholder="Todas"><span class="hint">Si escribes más de las que tomas, cada uno recibe unas distintas.</span></label>
      <label class="fld" data-solo="examen" data-paso="4">Clave para entrar<input type="text" id="ex-clave" maxlength="20" autocomplete="off" placeholder="Opcional"><span class="hint">La dices en el salón al empezar.</span></label>
      ${elegirDe(5, 'ex-resultados', '¿Cuándo ven su nota?', [['todos', 'Cuando terminen todos', 'O al llegar la hora de cierre.'], ['cierre', 'Solo después del cierre', 'Aunque todos ya hayan entregado.'], ['terminar', 'Apenas entregan', 'Bueno para practicar.'], ['manual', 'Cuando yo la muestre', 'Tú tocas el botón.']], 2)}
      <p class="full ex-ojo" id="ex-ojo" data-solo="examen" data-paso="5" hidden>Quien termine primero podría contar las respuestas a los demás.</p>
      ${elegirDe(5, 'ex-muestra', '¿Qué ven?', [['todo', 'Todo', 'Nota, errores, respuesta y explicación.'], ['errores', 'Nota y errores', 'En qué fallaron, sin la respuesta.'], ['nota', 'Solo la nota', 'Nada más.']], 3)}
      ${elegirDe(5, 'ex-descuento', 'Si responden mal', [['0', 'No resta'], ['0.25', 'Resta un cuarto'], ['0.5', 'Resta la mitad'], ['1', 'Resta todo']])}
    </div></div>
    <p class="pa-error" id="f-error" role="alert" hidden></p>
    <div class="win-foot">${pieDePasos()}<span class="left" id="win-form-note"></span>
      <button class="btn btn-ghost" type="submit" value="draft">Guardar oculta</button>
      <button class="btn btn-primary" type="submit" value="publish">${ico('checkc', 'ico-sm')}Publicar</button></div>
  </form>${panelFecha()}</dialog>`;
}

let tipoAbierto: ActivityType = 'assign', sucio = false;
/** Prepara el formulario: vacío para algo nuevo o con todo lo que ya tenía la actividad. */
export function llenar(type: ActivityType, w: Week, a: Activity | undefined, sala: string, us: Unit[], u: Unit | undefined, crear: (q: BankQuestion) => void, fm?: Formato, modo: ConfigExamen['modo'] = 'cuestionario'): void {
  const entrega = CON_ENTREGA.includes(type);
  tipoAbierto = type;
  const ver: Record<string, boolean> = { enlace: CON_ENLACE.includes(type), desde: entrega || type === 'live', entrega, examen: type === 'quiz', minutos: type === 'quiz' || type === 'live', grabacion: type === 'live', dentro: type === 'url', solo: type === 'forum', formato: type === 'page' };
  document.querySelectorAll<HTMLElement>('#act-form [data-solo]').forEach((x) => { x.hidden = !ver[x.dataset.solo!]; });
  $('#f-desc-t')!.textContent = type === 'page' ? 'Texto de la página' : 'Indicaciones';
  $('#f-from-t')!.textContent = type === 'live' ? 'Fecha y hora' : 'Disponible desde';
  $('#f-due-t')!.textContent = type === 'assign' ? 'Fecha de entrega' : 'Cierra';
  $('#f-url-h')!.textContent = type === 'live' ? 'Sala de Meet o Zoom.' : type === 'video' ? 'De YouTube, Vimeo o Drive.' : type === 'url' ? '' : 'Opcional: si el archivo está en Drive, pega aquí su enlace.';
  $('#act-form')!.classList.toggle('con-archivo', type === 'file');
  $('#win-form-note')!.textContent = '';
  $('#f-error')!.hidden = true;
  campo('f-name').value = a?.name ?? '';
  campo('f-desc').value = (type === 'page' && a?.body ? a.body.join('\n\n') : a?.description) ?? '';
  campo('f-url').value = type === 'live' ? a?.meet ?? sala : a?.url ?? '';
  campo('f-from').value = local(type === 'live' ? a?.start ?? con(w.start, 8, 0) : a?.open ?? con(w.start, 8, 0));
  campo('f-due').value = local(a?.close ?? a?.due ?? con(w.end, 23, 59));
  campo('f-min').value = String(a?.minutes ?? (type === 'live' ? 90 : 20)); $('#f-min-t')!.textContent = type === 'live' ? 'Duración en minutos' : 'Minutos';
  if (type === 'quiz') {
    const r = RECOMENDADO[modo];
    if (a) ponerExamen(configDe(a), a.minutes ?? 20, a.attempts ?? 1); else ponerExamen(r, r.minutos, r.intentos);
    if (!a && modo === 'examen') campo('f-due').value = local(con(w.start, 9, 0));
  }
  campo('f-grab').value = a?.grabacion ?? ''; campo('f-dentro').checked = !!a?.dentro; campo('f-solo').checked = !!a?.soloDocente;
  prepararPartes(type, a, us, u, crear, fm);
  const [c, d] = (a?.competency ?? 'C1 · D1').split(' · ');
  campo('f-comp').value = c; campo('f-des').value = d ?? 'D1';
  contarFechas(); prepararPasos(type === 'quiz'); if (type === 'quiz') contarExamen();
  sucio = false;
}
/** Lo escrito en el formulario, o null (con el aviso a la vista) si algo no cuadra. */
export function leer(type: ActivityType, oculta: boolean, a?: Activity): Partial<Activity> | null {
  const error = (t: string, id: string) => { const e = $('#f-error')!; e.textContent = t; e.hidden = false; const p = id && campo(id).closest<HTMLElement>('[data-paso]')?.dataset.paso; if (type === 'quiz' && p) irAPaso(Number(p)); if (id) campo(id).focus(); return null; };
  const v = (id: string) => campo(id).value.trim();
  if (!v('f-name')) return error('Escribe el nombre.', 'f-name');
  const x: Partial<Activity> = { name: v('f-name'), description: v('f-desc'), info: '' };
  if (type === 'page') { x.body = v('f-desc').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean); x.description = ''; }
  if (CON_ENLACE.includes(type)) {
    const url = v('f-url');
    if (url && !/^https?:\/\/\S+$/i.test(url)) return error('El enlace debe empezar con https://', 'f-url');
    if (type === 'live') x.meet = url; else x.url = url;
  }
  if (type === 'live' || CON_ENTREGA.includes(type)) {
    const desde = new Date(v('f-from')), hasta = new Date(v('f-due'));
    if (isNaN(+desde)) return error('Falta la fecha de inicio.', 'f-from');
    if (type === 'live') { x.start = desde; x.minutes = Number(v('f-min')) || 90; x.grabacion = v('f-grab'); if (x.grabacion && !/^https?:\/\/\S+$/i.test(x.grabacion)) return error('El enlace debe empezar con https://', 'f-grab'); } else {
      if (isNaN(+hasta)) return error('Falta la fecha de entrega.', 'f-due');
      if (hasta <= desde) return error(type === 'quiz' ? 'El cierre debe ser después del inicio.' : 'La entrega debe ser después de la fecha de inicio.', 'f-due');
      x.open = desde; x[type === 'assign' || (a?.due && !a.close) ? 'due' : 'close'] = hasta;
      x.competency = `${v('f-comp')} · ${v('f-des')}`;
      if (type === 'quiz') {
        const c = leerExamen(), hay = Math.round((+hasta - +desde) / 60000);
        x.minutes = Number(v('f-min')) || 20; x.attempts = Number(elegida('f-int').value); x.examen = c;
        if (c.tiempo === 'duracion' && x.minutes > hay) return error(`Desde que abre hasta que cierra hay ${hay} minutos: no alcanza para ${x.minutes}.`, 'f-min');
      }
    }
  }
  if (type === 'url') { x.dentro = campo('f-dentro').checked; if (!x.url && !oculta) return error('Pega el enlace.', 'f-url'); }
  if (type === 'forum') x.soloDocente = campo('f-solo').checked;
  const p = leerPartes(oculta);
  if ('error' in p) { if (type === 'quiz') irAPaso(2); return error(p.error, ''); }
  Object.assign(x, p.x);
  if (type === 'quiz') { x.questions = x.preguntas!.length; const sacar = x.examen!.sacar ?? 0; if (!oculta && sacar > x.questions) return error(`Pides ${sacar} preguntas para cada uno, pero hay ${x.questions}.`, 'ex-sacar'); }
  if (x.juego === 'tarjetas') x.competency = '';   // son para repasar: no llevan nota
  if (['file', 'folder', 'video'].includes(type) && !oculta && !x.url && !x.adjuntos?.length && !a?.files) return error(type === 'video' ? 'Sube el video o pega su enlace.' : 'Sube un archivo o pega su enlace.', '');
  return x;
}
/** Botones de formato de la página: marcan el texto elegido. */
export function escucharFormulario(): void {
  escucharPartes();
  const f = $('#act-form')!, v = $<HTMLDialogElement>('#win-form')!, examen = () => tipoAbierto === 'quiz';
  escucharFechas(f);
  f.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement; sucio = true;
    if (el.name === 'ex-modo') { const r = RECOMENDADO[modoElegido()]; ponerExamen({ ...r, clave: campo('ex-clave').value.trim() }, r.minutos, r.intentos); }
    if (el.type === 'datetime-local') contarFechas();
    if (examen()) contarExamen();
  });
  f.addEventListener('input', (e) => { sucio = true; if (examen() && ['f-name', 'f-min', 'ex-clave'].includes((e.target as HTMLElement).id)) contarExamen(); });
  f.addEventListener('preguntas', () => { sucio = true; $('#f-error')!.hidden = true; if (examen()) contarExamen(); });
  alCambiarDePaso(f, () => { $('#f-error')!.hidden = true; });
  // Enter pasa al siguiente campo del examen en vez de publicarlo a medias
  f.addEventListener('keydown', (e) => { if (examen() && e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault(); });
  // Un examen a medio escribir no se pierde por cerrar sin querer: el primer intento avisa
  const cuida = (e: Event) => {
    if (!examen() || !sucio) return;
    e.preventDefault(); e.stopPropagation(); sucio = false;
    const x = $('#f-error')!; x.textContent = 'Tienes cambios sin guardar. Toca “Guardar oculta” para no perderlos, o cierra otra vez para descartarlos.'; x.hidden = false;
  };
  v.addEventListener('cancel', (e) => { if (e.target === v) cuida(e); });
  v.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-close]')) cuida(e); }, true);
  f.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-minutos]'); if (b) { campo('f-min').value = b.dataset.minutos!; sucio = true; contarExamen(); } });
  $('#act-form')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fmt]');
    if (!b) return;
    e.preventDefault();
    const t = $<HTMLTextAreaElement>('#f-desc')!, m = b.dataset.fmt!, i = t.selectionStart, f = t.selectionEnd, sel = t.value.slice(i, f);
    if (m === '**') t.setRangeText(`**${sel || 'texto'}**`, i, f, 'select');
    else { const ini = t.value.lastIndexOf('\n', i - 1) + 1, bloque = t.value.slice(ini, f); t.setRangeText(bloque.split('\n').map((l) => (l.startsWith(m) ? l : m + l)).join('\n'), ini, f, 'end'); }
    t.focus();
  });
}

// ---------- Nombres, división del curso y cómo son las clases ----------
const MODOS: [Modo, string, string][] = [['presencial', 'Presencial', 'En el colegio. Sin clases en vivo.'], ['mixta', 'Mixta', 'En el colegio, y agregas una clase en vivo cuando la necesites.'], ['virtual', 'Virtual', 'Cada semana tiene su clase en vivo.']];
export const nombreModo = (m: Modo) => MODOS.find((x) => x[0] === m)![1];
const opciones = (nombre: string, xs: [string, string, string][]) => xs.map(([id, t, d]) => `<label><input type="radio" name="${nombre}" value="${id}"><span><b>${t}</b><small>${d}</small></span></label>`).join('');
/** Ventana corta con un nombre y a dónde pertenece: sirve para un tema y para un módulo. */
const nombrar = (id: string) => `<dialog class="win chica" id="win-${id}" aria-labelledby="win-${id}-t"><form id="${id}-form" class="win-form">
    ${cabeza(`win-${id}`, 'edit', '', '')}
    <div class="win-body"><div class="form-grid" style="padding:0"><label class="fld full">Nombre<input type="text" id="${id}-nombre" maxlength="80" required></label>
      <label class="fld full" id="${id}-en-f"><span id="${id}-en-t"></span><select id="${id}-en"></select></label><p class="pa-nota full" id="${id}-nota" hidden></p></div></div>
    <div class="win-foot"><button class="btn btn-ghost left" type="button" id="${id}-borrar">${ico('trash', 'ico-sm')}Eliminar</button><button class="btn btn-ghost" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${ico('checkc', 'ico-sm')}Guardar</button></div></form></dialog>`;
export const ventanas = (c: Course): string => `${nombrar('tema')}${nombrar('corte')}
  <dialog class="win corta" id="win-clases" aria-labelledby="win-clases-t"><form id="clases-form" class="win-form">
    ${cabeza('win-clases', 'gear', 'Ajustes del aula', `${esc(c.name)} ${c.grade} ${c.section} · ${esc(c.campus)}`)}
    <div class="win-body"><fieldset class="pa-modos tres"><legend>¿Cómo divides el curso?</legend>${opciones('corte', [['bimestre', 'Bimestres', 'Como el colegio'], ['modulo', 'Módulos', 'Los que tú armes'], ['unidad', 'Unidades', 'Las que tú armes']])}</fieldset>
      <fieldset class="pa-modos tres"><legend>¿Y dentro de cada parte?</legend>${opciones('parte', [['semana', 'Semanas', 'Con sus fechas'], ['tema', 'Temas', 'Sin fechas'], ['clase', 'Clases', 'Sin fechas']])}</fieldset>
      <p class="pa-nota">${ico('checkc', 'ico-sm')}Lo que ya subiste no se pierde. Las notas siguen yendo a su bimestre.</p>
      <fieldset class="pa-modos tres"><legend>¿Cómo son las clases?</legend>${opciones('modo', MODOS)}</fieldset>
      <label class="fld" id="c-enlace-f">Sala de Meet o Zoom<input type="url" id="c-enlace" placeholder="https://meet.google.com/…"></label><p class="pa-error" id="c-error" role="alert" hidden></p></div>
    <div class="win-foot"><button class="btn btn-ghost" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${ico('checkc', 'ico-sm')}Guardar</button></div></form></dialog>`;

function preparar(id: 'tema' | 'corte', titulo: string, sub: string, nombre: string, en: { t: string; xs: [string, string][]; sel: string } | null, borrar: 'si' | 'no' | string): void {
  $(`#win-${id}-t`)!.textContent = titulo; $(`#win-${id}-sub`)!.textContent = sub; campo(`${id}-nombre`).value = nombre;
  $(`#${id}-en-f`)!.hidden = !en; $(`#${id}-en-t`)!.textContent = en?.t ?? '';
  $(`#${id}-en`)!.innerHTML = (en?.xs ?? []).map(([v, t]) => `<option value="${v}"${v === en!.sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
  $(`#${id}-borrar`)!.hidden = borrar !== 'si';
  const n = $(`#${id}-nota`)!; n.hidden = borrar === 'si' || borrar === 'no'; n.textContent = n.hidden ? '' : borrar;
  $<HTMLDialogElement>(`#win-${id}`)!.showModal(); campo(`${id}-nombre`).select();
}
/** Cambia un tema (nombre y módulo donde va) o crea uno en la unidad `u`. */
export function abrirTema(c: Course, w: Week | null, u: Unit | undefined): void {
  const us = unidades(c), solo = !w?.number && !!w;
  $('#tema-form')!.dataset.id = w?.id ?? '';
  preparar('tema', w ? `Cambiar ${nombreDe(w)}` : parte().nuevo, w ? '' : `En: ${u!.name}`, w?.title ?? '',
    solo ? null : { t: corte().uno, sel: u!.id, xs: us.map((x, i) => [x.id, `${i + 1}. ${x.name}`]) },
    !w || solo || forma.parte === 'semana' ? 'no' : w.activities.length ? 'Para eliminarlo, primero quita o mueve lo que tiene dentro.' : 'si');
}
/** Cambia un bimestre (solo el nombre) o un módulo (y a qué bimestre van sus notas), o crea un módulo en `per`. */
export function abrirCorte(c: Course, id: string, per: string): void {
  const p = c.periods.find((x) => x.id === id), u = unidades(c).find((x) => x.id === id), dueno = c.periods.find((x) => x.units.includes(u!))?.id ?? per;
  $('#corte-form')!.dataset.id = id;
  preparar('corte', p ? 'Cambiar nombre' : u ? `Cambiar ${corte().uno.toLowerCase()}` : corte().nuevo, '', p?.name ?? u?.name ?? '',
    p ? null : { t: 'Sus notas van al', sel: dueno, xs: c.periods.map((x) => [x.id, x.name]) }, p || !u ? 'no' : u.weeks.length ? 'Para eliminarlo, primero mueve sus temas a otro lado.' : 'si');
}
export function abrirClases(s: Store): void {
  for (const [n, v] of [['modo', s.modo], ['corte', forma.corte], ['parte', forma.parte]]) $<HTMLInputElement>(`#clases-form [name=${n}][value="${v}"]`)!.checked = true;
  campo('c-enlace').value = s.enlace; $('#c-error')!.hidden = true; $('#c-enlace-f')!.hidden = s.modo === 'presencial';
  $<HTMLDialogElement>('#win-clases')!.showModal();
}
/** Muestra u oculta las clases en vivo de ejemplo según cómo se dictan. Las que agrega el profesor se ven siempre. */
export function ajustarClases(c: Course, { modo, enlace }: Store): void {
  for (const w of allWeeks(c)) {
    w.activities = w.activities.filter((a) => !((a.type === 'live' && !/^[nu]/.test(a.id) && modo !== 'virtual') || (a.url === MEET && modo === 'presencial')));
    if (enlace) for (const a of w.activities) { if (a.meet === MEET) a.meet = enlace; if (a.url === MEET) a.url = enlace; }
  }
}

// ---------- Orden ----------
/** Arrastrar por el tirador, con mouse o con el dedo, dentro de su grupo. */
export function arrastrar(raiz: HTMLElement, alSoltar: (ids: string[], movida: string) => void): void {
  raiz.addEventListener('pointerdown', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-semana] .drag'), li = t?.closest<HTMLElement>('.act');
    if (!t || !li || e.button) return;
    e.preventDefault();
    const lista = li.parentElement!; let movio = false;
    li.classList.add('moviendo');
    const mover = (m: PointerEvent) => {
      if (m.clientY < 90) window.scrollBy(0, -12); else if (m.clientY > innerHeight - 60) window.scrollBy(0, 12);
      const otra = ([...lista.children] as HTMLElement[]).find((x) => { const r = x.getBoundingClientRect(); return x !== li && m.clientY > r.top && m.clientY < r.bottom; });
      if (!otra) return;
      const r = otra.getBoundingClientRect(), antes = m.clientY < r.top + r.height / 2;
      const sitio = antes ? otra : otra.nextElementSibling;
      if (sitio !== li && sitio !== li.nextElementSibling) { lista.insertBefore(li, sitio); movio = true; }
    };
    const fin = () => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin);
      li.classList.remove('moviendo');
      if (movio) alSoltar(idsEnPantalla(li), li.dataset.id!);
    };
    addEventListener('pointermove', mover); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  });
}
/** Ids de la semana donde está `li`, en el orden en que se ven. */
export const idsEnPantalla = (li: HTMLElement) => [...li.closest('[data-semana]')!.querySelectorAll<HTMLElement>('.act')].map((x) => x.dataset.id!);
export function ordenar(w: Week, ids: string[]): void { w.activities.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); }

// ---------- Usar en otras secciones ----------
const otras = (): AulaProf[] => misAulas().filter((a) => !a.lista);
const almacen = (id: string) => new Store(`quimica-${id}-2026`);
export function ventanaCopiar(c: Course): string {
  const xs = otras(), num = parseInt(c.grade, 10), colegios = [...new Map(xs.map((a) => [a.sede.id, a.sede.name])).entries()];
  const op = (id: string, t: string, d: string, extra = '') => `<label${extra}><input type="radio" name="que" value="${id}"><span><b>${t}</b><small>${d}</small></span></label>`;
  return `<dialog class="win corta" id="win-share" aria-labelledby="win-share-t"><form id="copiar-form" class="win-form">
    ${cabeza('win-share', 'copy', 'Usar en otras secciones', `Copia lo de ${esc(c.name)} ${c.grade} ${c.section}. Tu aula no cambia.`)}
    <div class="win-body"><fieldset class="pa-modos dos"><legend>¿Qué quieres copiar?</legend>${op('una', 'Esta actividad', '<i id="que-una"></i>', ' id="que-una-f"')}${op('semana', parte().este, '<i id="que-semana"></i>')}${op('bimestre', 'Este bimestre', '<i id="que-bimestre"></i>')}${op('todo', 'Todo el curso', 'La presentación y todo el año')}</fieldset>
      <fieldset class="pa-destinos"><legend>¿A qué secciones?</legend>${colegios.map(([id, n]) => `<div><h3>${esc(n)}</h3>${xs.filter((a) => a.sede.id === id).map((a) => `<label class="g-${a.g}"><input type="checkbox" name="a" value="${a.id}"><span class="pa-sec">${esc(a.corto)}</span><span class="t">${parseInt(a.corto, 10) === num ? '<b>Mismo grado</b>' : 'Otro grado'}<small data-tiene="${a.id}"></small></span></label>`).join('')}</div>`).join('')}</fieldset>
      <label class="check"><input type="checkbox" id="copiar-ocultas">Que lleguen ocultas, para revisarlas antes</label>
      <p class="pa-nota">${ico('lock', 'ico-sm')}No se copian entregas, notas ni mensajes.</p></div>
    <div class="win-foot"><span class="left" id="copiar-res"></span><button class="btn btn-ghost" type="button" data-close>Cancelar</button><button class="btn btn-primary" type="submit" id="copiar-ya" disabled>${ico('copy', 'ico-sm')}<span>Copiar</span></button></div>
  </form></dialog>`;
}
interface Que { c: Course; w: Week; p?: Period; una?: Activity }
let que: Que;
/** Semanas y actividades de lo elegido. */
function alcance(): { semanas: Week[]; acts: (w: Week) => Activity[]; temas: boolean } {
  const v = $<HTMLInputElement>('#copiar-form [name=que]:checked')!.value;
  const semanas = v === 'todo' ? allWeeks(que.c) : v === 'bimestre' && que.p ? que.p.units.flatMap((u) => u.weeks) : [que.w];
  return { semanas, acts: (w) => (v === 'una' ? [que.una!] : w.activities.filter((a) => a.type !== 'live')), temas: v !== 'una' };
}
export function resumenCopia(): void {
  const { semanas, acts } = alcance(), n = semanas.reduce((t, w) => t + acts(w).length, 0), a = document.querySelectorAll('#copiar-form [name=a]:checked').length;
  $('#copiar-res')!.textContent = `${n} ${n === 1 ? 'actividad' : 'actividades'} a ${a} ${a === 1 ? 'sección' : 'secciones'}`;
  ($('#copiar-ya') as HTMLButtonElement).disabled = !a || !n;
}
export function abrirCopiar(q: Que): void {
  que = q;
  $('#que-una-f')!.hidden = !q.una; $('#que-una')!.textContent = q.una?.name ?? '';
  $('#que-semana')!.textContent = `${nombreDe(q.w)}: ${q.w.title}`;
  $('#que-bimestre')!.textContent = q.p?.name ?? ''; $('#que-bimestre')!.closest('label')!.hidden = !q.p;
  $<HTMLFormElement>('#copiar-form')!.reset();
  $<HTMLInputElement>(`#copiar-form [name=que][value=${q.una ? 'una' : 'semana'}]`)!.checked = true;
  document.querySelectorAll<HTMLElement>('[data-tiene]').forEach((x) => { const n = almacen(x.dataset.tiene!).count; x.textContent = n ? `Ya tiene ${n} copiadas` : ''; });
  resumenCopia(); $<HTMLDialogElement>('#win-share')!.showModal();
}
/** Guarda la copia en cada sección, en la misma semana. Lo que ya está allá con el mismo nombre no se repite. */
export function copiar(): string {
  const { semanas, acts, temas } = alcance(), ocultas = campo('copiar-ocultas').checked;
  const ids = [...document.querySelectorAll<HTMLInputElement>('#copiar-form [name=a]:checked')].map((x) => x.value);
  let n = 0;
  for (const id of ids) {
    const s = almacen(id);
    if (forma.tramos) s.heredarForma(forma, tramosDe(que.c));   // para que los temas nuevos también existan allá
    for (const w of semanas) {
      const ya = s.agregadas(w.id);
      if (temas && w.number) s.setTitle(w.id, w.title);
      for (const a of acts(w)) if (!ya.some((b) => b.type === a.type && b.name === a.name)) {
        const { stat: _s, info: _i, hilos: _h, ...datos } = a;   // los mensajes del foro se quedan
        s.add(w.id, { ...datos, id: `n${Date.now()}${n++}`, graded: a.type === 'assign' ? 0 : undefined, hidden: ocultas || a.hidden });
      }
    }
  }
  const nombres = misAulas().filter((a) => ids.includes(a.id)).map((a) => a.grado).join(', ');
  return n ? `${n} ${n === 1 ? 'actividad copiada' : 'actividades copiadas'} a ${nombres}. Quedan guardadas para cuando se abra su aula.` : `${nombres} ya tenía todo eso: no se repitió nada.`;
}

