/* Lo que lleva por dentro cada actividad del profesor, dentro del formulario de agregar y editar:
   preguntas del examen o la encuesta, palabras del juego, términos del glosario y archivos. */
import { ico } from '../core/icons';
import { formato, guardarArchivo, MAXIMO, peso } from './archivos';
import { BANK } from './data/extras';
import { FORMATOS, iconoArchivo } from './formatos';
import type { Formato } from './formatos';
import { JUEGOS } from './jugar';
import { correcta, sirve } from './examen/corregir';
import { pts } from './examen/texto';
import { editorPregunta, familia, filas, galeria, leerFilas, leerPregunta, signo, vestirEditor } from './preguntas';
import { esc } from './render';
import type { Activity, ActivityType, Adjunto, BankQuestion, Juego, Par, TipoPregunta, Unit } from './types';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T | null;
const CON_ARCHIVOS: Partial<Record<ActivityType, [string, string, string]>> = {
  file: ['Archivo', '', 'Súbelo aquí, o pega arriba su enlace de Drive.'],
  folder: ['Archivos', '', 'Puedes elegir varios a la vez.'],
  video: ['Video', 'video/*', 'Sube un video corto, o pega arriba su enlace de YouTube.'],
  page: ['Imágenes', 'image/*', 'Aparecen debajo del texto.'],
  assign: ['Material de apoyo', '', 'Opcional. Por ejemplo, la ficha que deben resolver.'],
};
let tipo: ActivityType = 'assign', formato0: Formato | undefined;
let preguntas: BankQuestion[] = [], adjuntos: Adjunto[] = [], pares: Par[] = [], juego: Juego = 'relacionar', autores = new Map<string, string>();
let editando: number | 'tipos' | 'nueva' | 'banco' | null = null, tipoNuevo: TipoPregunta = 'Opción múltiple', quitada: { q: BankQuestion; i: number } | null = null;
let unidades: Unit[] = [], unidad = 1, alCrear: (q: BankQuestion) => void = () => { /* se asigna al abrir */ }, subiendo = 0;

/** Prepara las partes de una actividad nueva o de la que se va a editar. */
export function prepararPartes(t: ActivityType, a: Activity | undefined, us: Unit[], u: Unit | undefined, crear: (q: BankQuestion) => void, f?: Formato): void {
  tipo = t; formato0 = f; unidades = us; unidad = u?.number ?? 1; alCrear = crear; editando = null; quitada = null; subiendo = 0;
  preguntas = (a?.preguntas ?? []).map((q) => ({ ...q })); adjuntos = [...(a?.adjuntos ?? [])]; juego = a?.juego ?? 'relacionar';
  pares = t === 'glossary' ? (a?.terminos ?? []).map((x) => [x.t, x.d] as Par) : [...(a?.pares ?? [])];
  autores = new Map((a?.terminos ?? []).map((x) => [x.t, x.por]));
  pintar();
}

const titulo = (t: string, d = '') => `<div class="pp-t"><h3>${t}</h3>${d ? `<p>${d}</p>` : ''}</div>`;
export const cuantasPreguntas = () => preguntas.length;
/** Cuánto vale cada una sobre 20. */
function puntajes(): string {
  const ps = preguntas.map((q) => q.puntos ?? 1), t = ps.reduce((n, p) => n + p, 0), libres = preguntas.filter((q) => q.type === 'Respuesta libre').length;
  return !t ? 'Se califican solas, menos las de respuesta libre.' : `${ps.every((p) => p === ps[0]) ? `Cada una vale ${pts((ps[0] / t) * 20)} puntos` : 'Los puntajes se ajustan solos para sumar 20'}.${libres ? ` ${libres === 1 ? 'Una la calificas' : `${libres} las calificas`} tú.` : ''}`;
}
function filaPregunta(q: BankQuestion, i: number, enc: boolean): string {
  const t = preguntas.reduce((n, p) => n + (p.puntos ?? 1), 0), op = (que: string, icono: string, n: string, fuera = false) => `<button class="icon-btn" type="button" data-pp-${que}="${i}" aria-label="${n} pregunta ${i + 1}" title="${n}"${fuera ? ' disabled' : ''}>${ico(icono, 'ico-sm')}</button>`;
  const resumen = enc ? (q.type === 'Opción múltiple' ? `${q.options?.length ?? 0} opciones` : 'Respuesta libre') : `${q.type}<i>${q.type === 'Respuesta libre' ? 'La calificas tú' : esc(q.type === 'Calculada' ? q.answer : correcta(q).replace(/\n/g, ' · '))}</i>`;
  return `<li${enc ? '' : ` class="${familia(q.type)}"`}><b class="n">${i + 1}</b><span data-pp-editar="${i}"><b>${esc(q.text)}</b><small>${enc ? '' : `<em>${signo(q.type)}</em>`}${resumen}</small></span>${enc ? '' : `<strong>${pts(((q.puntos ?? 1) / t) * 20)}<small>pts</small></strong>`}
    <div>${op('antes', 'chevron', 'Subir', !i)}${op('despues', 'chevron', 'Bajar', i === preguntas.length - 1)}${op('copia', 'copy', 'Duplicar')}${op('editar', 'edit', 'Editar')}${op('quitar', 'trash', 'Quitar')}</div></li>`;
}
function pintar(): void {
  const f = $('#f-partes')!, enc = tipo === 'survey';
  let h = '';
  if (tipo === 'quiz' || enc) {
    const n = preguntas.length, volver = (t: string, d = '') => `<header class="pp-cab"><button class="icon-btn" type="button" data-pp-cancelar aria-label="Volver a las preguntas">${ico('arrow')}</button><div><h3>${t}</h3>${d ? `<p>${d}</p>` : ''}</div></header>`;
    if (editando === 'tipos') h = volver('¿Qué tipo de pregunta?') + galeria();
    else if (editando === 'nueva') h = volver('Pregunta nueva') + editorPregunta(undefined, enc, tipoNuevo) + pieEditor(!enc);
    else if (typeof editando === 'number') h = volver(`Pregunta ${editando + 1} <small>de ${n}</small>`) + editorPregunta(preguntas[editando], enc) + pieEditor(false);
    else if (editando === 'banco') h = volver('Preguntas que ya tienes', 'Marca las que quieras agregar.') + banco();
    else {
      const mas = `<div class="pp-mas">${enc ? '' : `<button class="btn btn-ghost" type="button" data-pp-banco>${ico('folder', 'ico-sm')}Usar una ya hecha</button>`}<button class="btn btn-soft" type="button" data-pp-nueva>${ico('plus', 'ico-sm')}Escribir pregunta</button></div>`;
      h = `<header class="pp-cab"><div><h3>${n ? `${n} ${n === 1 ? 'pregunta' : 'preguntas'}` : 'Preguntas'}</h3>${enc ? '' : `<p>${puntajes()}</p>`}</div>${n ? mas : ''}</header>
        ${quitada ? `<p class="pp-quitada" role="status">Pregunta quitada.<button type="button" data-pp-deshacer>${ico('undo', 'ico-sm')}Deshacer</button></p>` : ''}
        ${n ? `<ol class="pp-qs">${preguntas.map((q, i) => filaPregunta(q, i, enc)).join('')}</ol>` : `<div class="pp-vacio">${ico('tasks')}<b>Todavía no hay preguntas</b><p>${enc ? 'Escribe la primera.' : 'Escribe la primera, o usa una que ya tengas guardada.'}</p>${mas}</div>`}`;
    }
  } else if (tipo === 'h5p') {
    h = `<fieldset class="pa-modos pp-juegos"><legend>¿Qué tipo de actividad?</legend>${(Object.keys(JUEGOS) as Juego[]).map((j) => `<label><input type="radio" name="juego" value="${j}"${j === juego ? ' checked' : ''}><span><b>${JUEGOS[j][0]}</b><small>${JUEGOS[j][1]}</small></span></label>`).join('')}</fieldset>
      ${titulo('Palabras y pistas', 'Con las mismas palabras puedes cambiar de tipo cuando quieras.')}${filas(pares, 'Palabra', 'Pista o significado', 3)}`;
  } else if (tipo === 'glossary') h = titulo('Términos', 'Puedes empezar con algunos y seguir agregando.') + filas(pares, 'Término', 'Significado', 1);
  else if (CON_ARCHIVOS[tipo]) {
    const fm = tipo === 'file' && formato0 ? FORMATOS[formato0] : undefined, [t, acepta, d] = fm ? [fm.nombre, fm.ext.map((x) => `.${x}`).join(','), fm.ayuda] : CON_ARCHIVOS[tipo]!;
    h = titulo(t, d) + `<ul class="pp-arch">${adjuntos.map((x, i) => `<li>${iconoArchivo(x)}<span><b>${esc(x.name)}</b><small>${formato(x)} · ${peso(x.size)}</small></span><button class="icon-btn" type="button" data-pp-sacar="${i}" aria-label="Quitar ${esc(x.name)}">${ico('trash', 'ico-sm')}</button></li>`).join('')}</ul>
      <label class="pp-subir">${ico('upload')}<span><b>${subiendo ? 'Guardando…' : adjuntos.length ? (tipo === 'file' || tipo === 'video' ? 'Cambiar por otro' : 'Agregar otro') : 'Elegir de tu equipo'}</b><small>o arrástralo aquí · hasta ${peso(MAXIMO)}</small></span><input type="file" id="f-archivos"${acepta ? ` accept="${acepta}"` : ''}${tipo === 'file' || tipo === 'video' ? '' : ' multiple'}></label><p class="pa-error" id="f-arch-error" role="alert" hidden></p>`;
  }
  f.innerHTML = h; f.hidden = !h; vestirEditor(f);
  f.closest('dialog')!.classList.toggle('con-editor', tipo === 'quiz' && editando !== null);   // su propio pie reemplaza al de la ventana
}
const pieEditor = (guardar: boolean) => `<div class="pp-pie">${guardar ? '<label class="check"><input type="checkbox" id="pp-al-banco" checked>Guardarla para otros exámenes</label>' : ''}<button class="btn btn-ghost" type="button" data-pp-cancelar>Cancelar</button><button class="btn btn-soft" type="button" data-pp-lista>${ico('checkc', 'ico-sm')}Listo</button></div>`;
function banco(): string {
  const xs = BANK.filter((q) => q.unit === unidad && sirve(q)), ya = new Set(preguntas.map((q) => q.id));
  return `<label class="fld">Unidad<select id="pp-unidad">${unidades.map((u) => `<option value="${u.number}"${u.number === unidad ? ' selected' : ''}>Unidad ${u.number} · ${esc(u.name)}</option>`).join('')}</select></label>
    ${xs.length ? `<div class="pp-banco">${xs.map((q) => `<label class="check"><input type="checkbox" value="${q.id}"${ya.has(q.id) ? ' checked' : ''}><span><b>${esc(q.text)}</b><small>${q.type} · ${q.difficulty}</small></span></label>`).join('')}</div>` : '<p class="hint">Todavía no tienes preguntas guardadas de esta unidad.</p>'}
    <div class="pp-pie"><button class="btn btn-soft" type="button" data-pp-cancelar>${ico('checkc', 'ico-sm')}Listo</button></div>`;
}

/** Guarda lo tecleado antes de volver a dibujar. */
const recoger = () => { if (tipo === 'h5p' || tipo === 'glossary') pares = leerFilas($('#f-partes')!); };

async function subir(fs: File[]): Promise<void> {
  const uno = tipo === 'file' || tipo === 'video', lista = uno ? fs.slice(0, 1) : fs;
  if (!lista.length) return;
  const malo = lista.find((f) => f.size > MAXIMO) ?? lista.find((f) => (tipo === 'page' && !f.type.startsWith('image/')) || (tipo === 'video' && !f.type.startsWith('video/')));
  const aviso = (t: string) => { const e = $('#f-arch-error'); if (e) { e.textContent = t; e.hidden = false; } };
  if (malo) { aviso(malo.size > MAXIMO ? `“${malo.name}” pesa más de ${peso(MAXIMO)}. Súbelo a Drive y pega el enlace.` : `“${malo.name}” no es ${tipo === 'page' ? 'una imagen' : 'un video'}.`); return; }
  subiendo++; pintar();
  try {
    const nuevos = await Promise.all(lista.map(guardarArchivo));
    adjuntos = uno ? nuevos : [...adjuntos, ...nuevos]; subiendo--; pintar();
    const n = $<HTMLInputElement>('#f-name')!; if (!n.value.trim()) n.value = nuevos[0].name.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
  } catch { subiendo--; pintar(); aviso('No se pudo guardar: el navegador no tiene espacio. Súbelo a Drive y pega el enlace.'); }
}

/** Lo elegido, listo para guardar en la actividad; o el aviso de lo que falta. */
export function leerPartes(oculta: boolean): { x: Partial<Activity> } | { error: string } {
  recoger();
  if (subiendo) return { error: 'Espera a que termine de guardarse el archivo.' };
  if (typeof editando === 'number' || editando === 'nueva') return { error: 'Termina la pregunta que está abierta: toca “Listo” o “Cancelar”.' };
  if (tipo === 'quiz' || tipo === 'survey') return preguntas.length || oculta ? { x: { preguntas } } : { error: 'Agrega al menos una pregunta, o guárdala oculta para seguir después.' };
  if (tipo === 'h5p') {
    const j = $<HTMLInputElement>('#f-partes [name=juego]:checked')!.value as Juego;
    if (pares.some((p) => !p[0] || !p[1])) return { error: 'Hay una palabra sin pista, o una pista sin palabra.' };
    if (j === 'crucigrama' && pares.some((p) => /\s/.test(p[0]) || p[0].length > 14)) return { error: 'En el crucigrama cada palabra va sin espacios y con 14 letras como máximo.' };
    return pares.length >= 3 || oculta ? { x: { juego: j, pares } } : { error: 'Escribe al menos tres palabras con su pista.' };
  }
  if (tipo === 'glossary') return pares.some((p) => !p[0] || !p[1]) ? { error: 'Hay un término sin significado.' } : { x: { terminos: pares.map(([t, d]) => ({ t, d, por: autores.get(t) ?? 'Prof. Javier Rojas' })) } };
  return { x: CON_ARCHIVOS[tipo] ? { adjuntos, ...(tipo === 'file' && formato0 ? { formato: formato0 } : {}) } : {} };
}

export function escucharPartes(): void {
  const f = $('#f-partes')!;
  f.addEventListener('click', (e) => {
    const el = e.target as HTMLElement, d = (n: string) => el.closest<HTMLElement>(`[data-pp-${n}]`);
    const ir = (v: typeof editando, foco = '.pe-texto') => { editando = v; pintar(); f.querySelector<HTMLElement>(foco)?.focus(); f.closest('.win-body')!.scrollTop = 0; };
    const cambio = () => f.dispatchEvent(new Event('preguntas', { bubbles: true })), num = (n: string) => Number(d(n)!.dataset[`pp${n[0].toUpperCase()}${n.slice(1)}`]);
    const mover = (i: number, j: number, foco: string) => { const y = f.closest('.win-body')!.scrollTop; quitada = null; preguntas.splice(j, 0, ...preguntas.splice(i, 1)); pintar(); const b = f.querySelector<HTMLButtonElement>(`[data-pp-${foco}="${j}"]`)!; (b.disabled ? f.querySelector<HTMLElement>(`[data-pp-editar="${j}"].icon-btn`)! : b).focus(); f.closest('.win-body')!.scrollTop = y; cambio(); };
    if (!d('sacar') && !d('antes') && !d('despues') && el.closest('[data-pp-nueva], [data-pp-banco], [data-pp-editar], [data-pp-copia]')) quitada = null;
    if (d('nueva')) { if (tipo === 'quiz') ir('tipos', '.pp-tipos button'); else { tipoNuevo = 'Opción múltiple'; ir('nueva'); } }
    else if (d('tipo')) { tipoNuevo = d('tipo')!.dataset.ppTipo as TipoPregunta; ir('nueva'); }
    else if (d('antes')) mover(num('antes'), num('antes') - 1, 'antes');
    else if (d('despues')) mover(num('despues'), num('despues') + 1, 'despues');
    else if (d('copia')) { const i = num('copia'), q = preguntas[i]; preguntas.splice(i + 1, 0, { ...structuredClone(q), id: `q${Date.now()}` }); pintar(); f.querySelector<HTMLElement>(`[data-pp-editar="${i + 1}"].icon-btn`)!.focus(); cambio(); }
    else if (d('deshacer')) { if (quitada) preguntas.splice(quitada.i, 0, quitada.q); quitada = null; ir(null, '[data-pp-nueva]'); cambio(); }
    else if (d('banco')) ir('banco', '#pp-unidad');
    else if (d('cancelar')) ir(null, '[data-pp-nueva]');
    else if (d('editar')) ir(num('editar'));
    else if (d('quitar')) { const i = num('quitar'); quitada = { q: preguntas.splice(i, 1)[0], i }; ir(null, '[data-pp-deshacer]'); cambio(); }
    else if (d('sacar')) { adjuntos.splice(Number(d('sacar')!.dataset.ppSacar), 1); pintar(); }
    else if (d('lista')) {
      const q = leerPregunta(f, typeof editando === 'number' ? preguntas[editando] : undefined);
      if (!q) return;
      if (typeof editando === 'number') preguntas[editando] = q;
      else { q.unit = unidad; preguntas.push(q); if ($<HTMLInputElement>('#pp-al-banco')?.checked) alCrear({ ...q }); }
      ir(null, '[data-pp-nueva]'); cambio();
    }
  });
  f.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'f-archivos') void subir([...(el.files ?? [])]);
    else if (el.id === 'pp-unidad') { unidad = Number(el.value); pintar(); $('#pp-unidad')!.focus(); }
    else if (el.closest('.pp-banco')) {
      if (el.checked) preguntas.push({ ...BANK.find((q) => q.id === el.value)! }); else preguntas = preguntas.filter((q) => q.id !== el.value);
      const y = $('.pp-banco')!.scrollTop; pintar(); $('.pp-banco')!.scrollTop = y; $<HTMLInputElement>(`.pp-banco [value="${el.value}"]`)?.focus(); f.dispatchEvent(new Event('preguntas', { bubbles: true }));
    }
  });
  f.addEventListener('dragover', (e) => { if ((e.target as HTMLElement).closest('.pp-subir')) e.preventDefault(); });
  f.addEventListener('drop', (e) => { if ((e.target as HTMLElement).closest('.pp-subir')) { e.preventDefault(); void subir([...(e.dataTransfer?.files ?? [])]); } });
  // Enter en un campo de las partes no publica la actividad a medias
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault(); });
}
