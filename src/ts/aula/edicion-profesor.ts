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
import { FORMATOS, hoja } from './formatos';
import type { Formato } from './formatos';
import { escucharPartes, leerPartes, prepararPartes } from './partes';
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

const elegirDe = (id: string, t: string, xs: [string, string][]) => `<label class="fld" data-solo="examen">${t}<select id="${id}">${xs.map(([v, d]) => `<option value="${v}">${d}</option>`).join('')}</select></label>`;
const marca = (id: string, t: string) => `<label class="check full"><input type="checkbox" id="${id}">${t}</label>`;

// ---------- Configuración del cuestionario o examen ----------
const modoElegido = () => $<HTMLInputElement>('#act-form [name=ex-modo]:checked')!.value as ConfigExamen['modo'];
function ponerExamen(c: ConfigExamen, minutos: number, intentos: number): void {
  $<HTMLInputElement>(`#act-form [name=ex-modo][value=${c.modo}]`)!.checked = true;
  campo('f-min').value = String(minutos); campo('f-int').value = String(intentos);
  for (const k of ['tiempo', 'vale', 'vista', 'resultados', 'muestra'] as const) campo(`ex-${k}`).value = c[k];
  campo('ex-descuento').value = String(c.descuento); campo('ex-sacar').value = c.sacar ? String(c.sacar) : ''; campo('ex-clave').value = c.clave;
  campo('ex-mp').checked = c.mezclaPreguntas; campo('ex-mo').checked = c.mezclaOpciones; campo('ex-volver').checked = c.volver; campo('ex-vigilar').checked = c.vigilar;
  contarExamen();
}
const leerExamen = (): ConfigExamen => ({
  modo: modoElegido(), tiempo: campo('ex-tiempo').value as ConfigExamen['tiempo'], vale: campo('ex-vale').value as ConfigExamen['vale'], vista: campo('ex-vista').value as ConfigExamen['vista'],
  resultados: campo('ex-resultados').value as ConfigExamen['resultados'], muestra: campo('ex-muestra').value as ConfigExamen['muestra'], descuento: numero(campo('ex-descuento').value), sacar: Math.max(0, Math.floor(Number(campo('ex-sacar').value) || 0)), clave: campo('ex-clave').value.trim(),
  mezclaPreguntas: campo('ex-mp').checked, mezclaOpciones: campo('ex-mo').checked, volver: campo('ex-volver').checked, vigilar: campo('ex-vigilar').checked });
/** Resume lo elegido en cada grupo cerrado y esconde lo que no aplica. */
function contarExamen(): void {
  const c = leerExamen(), sel = (id: string) => { const s = $<HTMLSelectElement>(`#${id}`)!; return s.options[s.selectedIndex]?.text ?? ''; };
  campo('f-min').closest('label')!.hidden = c.tiempo !== 'duracion'; campo('ex-vale').closest('label')!.hidden = campo('f-int').value === '1'; campo('ex-volver').closest('label')!.hidden = c.vista === 'todas';
  $('#ex-copia')!.textContent = [c.mezclaPreguntas || c.mezclaOpciones ? 'Orden al azar' : 'Mismo orden para todos', c.sacar ? `${c.sacar} a cada uno` : '', c.vista === 'una' ? 'una a la vez' : '', c.vigilar ? 'aviso si salen' : '', c.clave ? 'con clave' : ''].filter(Boolean).join(' · ');
  $('#ex-res')!.textContent = `${sel('ex-resultados')} · ${sel('ex-muestra').toLowerCase()}`;
  const o = $('#ex-ojo')!; o.hidden = c.resultados !== 'terminar'; o.textContent = 'Quien termine primero podría contar las respuestas a los demás.';
}

export function formulario(): string {
  return `<dialog class="win corta" id="win-form" aria-labelledby="win-form-t"><form id="act-form" class="win-form">
    ${cabeza('win-form', 'tasks', '', '', 'win-form-ic')}
    <div class="win-body"><div class="form-grid" style="padding:0">
      <label class="fld full">Nombre<input type="text" id="f-name" placeholder="Ej. Ficha: nomenclatura de alcanos" required></label>
      <label class="fld full"><span id="f-desc-t">Indicaciones</span><textarea id="f-desc"></textarea><span class="pp-fmt" data-solo="formato"><button type="button" data-fmt="## ">Título</button><button type="button" data-fmt="- ">Lista</button><button type="button" data-fmt="**">Negrita</button></span><span class="pp-fmt">${botonEcuacion()}</span></label>
      <label class="fld full" data-solo="enlace">Enlace<input type="url" id="f-url" placeholder="https://…"><span class="hint" id="f-url-h"></span></label>
      <fieldset class="pa-modos dos full" data-solo="examen"><legend>¿Qué vas a crear?</legend>${(['cuestionario', 'examen'] as const).map((m) => `<label><input type="radio" name="ex-modo" value="${m}"><span><b>${MODOS_EXAMEN[m][0]}</b><small>${MODOS_EXAMEN[m][1]}</small></span></label>`).join('')}</fieldset>
      <label class="fld" data-solo="desde"><span id="f-from-t">Disponible desde</span><input type="datetime-local" id="f-from"></label>
      <label class="fld" data-solo="entrega"><span id="f-due-t">Fecha de entrega</span><input type="datetime-local" id="f-due"></label>
      ${elegirDe('ex-tiempo', 'Tiempo', [['duracion', 'Minutos desde que cada uno comienza'], ['horario', 'Todos terminan a la hora de cierre'], ['libre', 'Sin límite hasta el cierre']])}
      <label class="fld" data-solo="minutos"><span id="f-min-t">Minutos</span><input type="number" id="f-min" min="1" max="240"></label>
      <label class="fld" data-solo="examen">Intentos<select id="f-int"><option>1</option><option>2</option><option>3</option><option>5</option><option value="0">Los que quieran</option></select></label>
      ${elegirDe('ex-vale', 'Si rinde varias veces, vale', [['mejor', 'La mejor nota'], ['ultima', 'La última'], ['promedio', 'El promedio']])}
      <label class="fld" data-solo="entrega">Competencia<select id="f-comp">${COMPETENCIAS.map((c) => `<option value="${c.split(' · ')[0]}">${c}</option>`).join('')}</select></label>
      <label class="fld" data-solo="entrega">Columna del registro<select id="f-des"><option>D1</option><option>D2</option></select></label>
      <label class="fld full" data-solo="grabacion">Enlace de la grabación<input type="url" id="f-grab" placeholder="Opcional, después de la clase"></label>
      <label class="check full" data-solo="dentro"><input type="checkbox" id="f-dentro">Abrir dentro del aula (ideal para simuladores como PhET)</label>
      <label class="check full" data-solo="solo"><input type="checkbox" id="f-solo">Solo yo publico (para avisos)</label>
      <div class="full pp" id="f-partes"></div>
      <details class="full ex-mas" data-solo="examen"><summary>${ico('dice', 'ico-sm')}<span><b>Para que no copien</b><small id="ex-copia"></small></span>${ico('chevron', 'ico-sm')}</summary><div class="form-grid" style="padding:0">
        ${marca('ex-mp', 'Preguntas en distinto orden para cada estudiante')}${marca('ex-mo', 'Alternativas en distinto orden')}
        <label class="fld">¿Cuántas le tocan a cada uno?<input type="number" id="ex-sacar" min="0" max="200" placeholder="Todas"><span class="hint">Escribe más preguntas de las que tomas y cada uno recibe unas distintas.</span></label>
        ${elegirDe('ex-vista', '¿Cómo las ve?', [['todas', 'Todas en una página'], ['una', 'Una a la vez']])}
        ${marca('ex-volver', 'Puede regresar a las preguntas anteriores')}${marca('ex-vigilar', 'Avisarme si sale de la pantalla, y no dejar copiar ni pegar')}
        <label class="fld full">Clave para entrar<input type="text" id="ex-clave" maxlength="20" autocomplete="off" placeholder="Opcional: la dices en el salón al empezar"></label></div></details>
      <details class="full ex-mas" data-solo="examen"><summary>${ico('grade', 'ico-sm')}<span><b>Nota y resultados</b><small id="ex-res"></small></span>${ico('chevron', 'ico-sm')}</summary><div class="form-grid" style="padding:0">
        ${elegirDe('ex-resultados', '¿Cuándo ven su nota?', [['todos', 'Cuando terminen todos, o al cierre'], ['cierre', 'Solo después del cierre'], ['terminar', 'Apenas entregan'], ['manual', 'Cuando yo la muestre']])}
        ${elegirDe('ex-muestra', '¿Qué ven?', [['todo', 'Nota, errores, respuesta y explicación'], ['errores', 'Nota y en qué fallaron'], ['nota', 'Solo la nota']])}
        ${elegirDe('ex-descuento', 'Si responde mal', [['0', 'No resta'], ['0.25', 'Resta un cuarto de su puntaje'], ['0.5', 'Resta la mitad'], ['1', 'Resta todo su puntaje']])}<p class="pa-nota ex-ojo" id="ex-ojo" hidden></p></div></details>
      <p class="pa-error full" id="f-error" role="alert" hidden></p>
    </div></div>
    <div class="win-foot"><span class="left" id="win-form-note"></span>
      <button class="btn btn-ghost" type="submit" value="draft">Guardar oculta</button>
      <button class="btn btn-primary" type="submit" value="publish">${ico('checkc', 'ico-sm')}Publicar</button></div>
  </form></dialog>`;
}

const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const con = (d: Date, h: number, m: number) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
/** Prepara el formulario: vacío para algo nuevo o con todo lo que ya tenía la actividad. */
export function llenar(type: ActivityType, w: Week, a: Activity | undefined, sala: string, us: Unit[], u: Unit | undefined, crear: (q: BankQuestion) => void, fm?: Formato, modo: ConfigExamen['modo'] = 'cuestionario'): void {
  const entrega = CON_ENTREGA.includes(type);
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
  campo('f-min').value = String(a?.minutes ?? (type === 'live' ? 90 : 20)); campo('f-int').value = String(a?.attempts ?? 1); $('#f-min-t')!.textContent = type === 'live' ? 'Duración en minutos' : 'Minutos';
  if (type === 'quiz') {
    const r = RECOMENDADO[modo];
    if (a) ponerExamen(configDe(a), a.minutes ?? 20, a.attempts ?? 1); else ponerExamen(r, r.minutos, r.intentos);
    if (!a && modo === 'examen') campo('f-due').value = local(con(w.start, 9, 0));
    document.querySelectorAll<HTMLDetailsElement>('.ex-mas').forEach((d) => { d.open = false; });
  }
  campo('f-grab').value = a?.grabacion ?? ''; campo('f-dentro').checked = !!a?.dentro; campo('f-solo').checked = !!a?.soloDocente;
  prepararPartes(type, a, us, u, crear, fm);
  const [c, d] = (a?.competency ?? 'C1 · D1').split(' · ');
  campo('f-comp').value = c; campo('f-des').value = d ?? 'D1';
}
/** Lo escrito en el formulario, o null (con el aviso a la vista) si algo no cuadra. */
export function leer(type: ActivityType, oculta: boolean, a?: Activity): Partial<Activity> | null {
  const error = (t: string, id: string) => { const e = $('#f-error')!; e.textContent = t; e.hidden = false; if (id) { const d = campo(id).closest('details'); if (d) d.open = true; campo(id).focus(); } e.scrollIntoView({ block: 'nearest' }); return null; };
  const v = (id: string) => campo(id).value.trim();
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
      if (hasta <= desde) return error('La entrega debe ser después de la fecha de inicio.', 'f-due');
      x.open = desde; x[type === 'assign' || (a?.due && !a.close) ? 'due' : 'close'] = hasta;
      x.competency = `${v('f-comp')} · ${v('f-des')}`;
      if (type === 'quiz') {
        const c = leerExamen(), hay = Math.round((+hasta - +desde) / 60000);
        x.minutes = Number(v('f-min')) || 20; x.attempts = Number(v('f-int')); x.examen = c;
        if (c.tiempo === 'duracion' && x.minutes > hay) return error(`Desde que abre hasta que cierra hay ${hay} minutos: no alcanza para ${x.minutes}.`, 'f-min');
      }
    }
  }
  if (type === 'url') { x.dentro = campo('f-dentro').checked; if (!x.url && !oculta) return error('Pega el enlace.', 'f-url'); }
  if (type === 'forum') x.soloDocente = campo('f-solo').checked;
  const p = leerPartes(oculta);
  if ('error' in p) return error(p.error, '');
  Object.assign(x, p.x);
  if (type === 'quiz') { x.questions = x.preguntas!.length; const sacar = x.examen!.sacar ?? 0; if (!oculta && sacar > x.questions) return error(`Pides ${sacar} preguntas para cada uno, pero hay ${x.questions}.`, 'ex-sacar'); }
  if (x.juego === 'tarjetas') x.competency = '';   // son para repasar: no llevan nota
  if (['file', 'folder', 'video'].includes(type) && !oculta && !x.url && !x.adjuntos?.length && !a?.files) return error(type === 'video' ? 'Sube el video o pega su enlace.' : 'Sube un archivo o pega su enlace.', '');
  return x;
}
/** Botones de formato de la página: marcan el texto elegido. */
export function escucharFormulario(): void {
  escucharPartes();
  $('#act-form')!.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === 'ex-modo') { const r = RECOMENDADO[modoElegido()]; ponerExamen({ ...r, clave: campo('ex-clave').value.trim() }, r.minutos, r.intentos); } else if (/^(ex-|f-int)/.test(el.id)) contarExamen();
  });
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

