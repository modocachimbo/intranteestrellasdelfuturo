/* Cuestionario o examen como lo maneja el profesor: preguntas con su acierto real, resultados, respuestas libres por calificar
   y otra oportunidad para quien la necesite. */
import { ico } from '../../core/icons';
import { fechaHora } from '../calendar';
import { shortName, submissionsFor } from '../data/students';
import { entregaDe } from '../entregas';
import { esc } from '../render';
import type { Activity, Intento, Submission } from '../types';
import { cierreDe, configDe, cuantas, intentosDe } from './config';
import { calificar, correcta } from './corregir';
import { analisis, cuandoVe, elegido, finDe, guardarIntentos, porCalificar, resultadosListos } from './intentos';
import { preguntasDe } from './preguntas-de';
import { hidratarFotos } from './rendir';
import { revisionJuego, cuentaJuego } from '../juego-resultado';
import { conteo, mostrarRevision, notaGrande, revision, tarjeta, tonoNota, verRespuestas } from './resultado';
import { pts, rico } from './texto';

const clsNota = (g: number) => (g >= 18 ? 'g-ad' : g >= 14 ? 'g-a' : g >= 11 ? 'g-b' : 'g-c');
/** La nota de un estudiante como la ve el profesor, con sus respuestas cerradas dentro. */
const suNota = (n: number, dice: string, cuenta: string, rev: string) => tarjeta(notaGrande(n), n >= 18 ? 'Destacado' : n >= 14 ? 'Logrado' : n >= 11 ? 'En proceso' : 'Necesita apoyo', dice, `${cuenta}<div class="al-pie corto">${verRespuestas('btn-primary', 'sus respuestas', 'sus-respuestas')}</div>${rev}`, tonoNota(n), 'Su nota');
const dato = (i: string, t: string, d: string) => `<li>${ico(i, 'ico-sm')}<span><b>${t}</b><small>${d}</small></span></li>`;

/** Cómo quedó configurado, en una mirada. */
export function resumenConfig(a: Activity): string {
  const c = configDe(a), n = preguntasDe(a).length, k = cuantas(a, n), max = intentosDe(a);
  const orden = [c.mezclaPreguntas && 'preguntas', c.mezclaOpciones && 'alternativas'].filter(Boolean).join(' y ');
  return `<ul class="pf-conf">${[
    dato('timer', c.tiempo === 'duracion' ? `${a.minutes ?? 20} minutos` : c.tiempo === 'horario' ? 'Hasta la hora de cierre' : 'Sin límite', c.tiempo === 'duracion' ? 'por estudiante' : c.tiempo === 'horario' ? 'todos terminan juntos' : 'mientras esté abierto'),
    dato('undo', max === Infinity ? 'Intentos libres' : `${max} ${max === 1 ? 'intento' : 'intentos'}`, { mejor: 'vale la mejor nota', ultima: 'vale el último', promedio: 'vale el promedio' }[c.vale]),
    dato('dice', orden ? 'Al azar' : 'Mismo orden', orden ? `${orden}${k < n ? `, ${k} de ${n} a cada uno` : ''}` : 'para todos'),
    dato('eye', 'Ven su nota', cuandoVe(a).replace('tu docente la publique', 'tú la publiques').replace('terminas', 'terminan')),
  ].join('')}</ul>`;
}
export function preguntasProfe(a: Activity, subs?: Submission[]): string {
  const qs = preguntasDe(a), m = subs ? analisis(a, subs) : new Map<string, { p: number; n: number }>(), total = qs.reduce((t, q) => t + (q.puntos ?? 1), 0);
  return `<ol class="pf-qs">${qs.map((q) => { const x = m.get(q.id); return `<li><div><p>${rico(q.text.replace(/\[\[(.+?)\]\]/g, '_____'))}</p><small>${q.type} · ${pts(((q.puntos ?? 1) / total) * 20)} puntos${q.anulada ? ' · anulada' : ''}</small>${q.type === 'Respuesta libre' ? '' : `<small class="pf-ok">${ico('checkc', 'ico-sm')}<b>${esc(q.type === 'Calculada' ? `${q.answer}${q.unidad ? ` (${q.unidad})` : ''}` : correcta(q)).replace(/\n/g, ' · ')}</b></small>`}</div>${x ? `<span class="pf-hit ${x.p < 40 ? 'bajo' : x.p < 70 ? 'medio' : ''}" title="Acierto del aula"><b>${x.p} %</b><i><i style="width:${x.p}%"></i></i></span>` : ''}</li>`; }).join('')}</ol>`;
}
/** Lo que espera al profesor: respuestas libres y publicar resultados. */
export function avisosProfe(a: Activity, subs: Submission[], now: Date): string {
  const n = porCalificar(a, subs).length, r = configDe(a).resultados, van = subs.some((s) => s.examen?.length), listos = resultadosListos(a, subs, now);
  return `${n ? `<section class="card pf-aviso"><span class="ic">${ico('edit')}</span><p><b>${n} ${n === 1 ? 'respuesta libre espera' : 'respuestas libres esperan'} tu calificación</b><small>Lo demás ya se calificó solo.</small></p><button class="btn btn-primary" type="button" data-calificar>Calificar</button></section>` : ''}
    ${van && !listos && r !== 'terminar' ? `<section class="card pf-aviso suave"><span class="ic">${ico('eyeoff')}</span><p><b>Todavía no ven su nota</b><small>La verán ${cuandoVe(a).replace('tu docente la publique', 'tú la publiques')}.</small></p><button class="btn btn-ghost" type="button" data-publicar="1">Mostrar ahora</button></section>` : a.publicado ? `<section class="card pf-aviso suave"><span class="ic">${ico('eye')}</span><p><b>Ya ven su nota y sus errores</b></p><button class="btn btn-ghost" type="button" data-publicar="">Volver a ocultar</button></section>` : ''}`;
}
export function filaResultado(a: Activity, x: Submission, i: number, avatar: string, now: Date): string {
  const its = x.examen ?? [], sal = its.reduce((t, it) => t + (it.salidas ?? 0), 0), curso = x.status === 'open' && its.some((it) => !finDe(a, it, x.student.id, now));
  const [lbl, tone] = curso ? ['Rindiendo', 'blue'] : x.status === 'open' ? ['Aún no rinde', 'gray'] : x.status === 'missing' ? ['No rindió', 'red'] : x.porRevisar ? ['Por calificar', 'yellow'] : ['Terminó', 'green'];
  return `<tr><td><div class="person">${avatar}<span><b>${esc(x.student.name)}</b><small>${x.student.code}</small></span></div></td><td><span class="chip ${tone}">${lbl}</span>${sal ? `<small class="when pf-sal">${ico('eyeoff', 'ico-sm')}Salió ${sal === 1 ? 'una vez' : `${sal} veces`}</small>` : ''}</td><td>${x.when ? `${x.when}<small class="when">${x.min} min${its.length > 1 ? ` · ${its.length} intentos` : ''}</small>` : '—'}</td><td>${x.grade !== undefined ? `<span class="grade ${clsNota(x.grade)}">${x.grade}</span>` : '<span class="muted">—</span>'}</td>
    <td><button class="btn btn-ghost" type="button" data-intento="${i}">${its.length ? 'Ver' : 'Dar plazo'}</button></td></tr>`;
}

// ---------- Ventanas ----------
interface Mano { a: Activity; ahora: Date; guardar: (c: Partial<Activity>, t: string) => void; dibujar: () => void; aviso: (t: string) => void }
function ventana(titulo: string, sub: string, clase = ''): { d: HTMLDialogElement; body: HTMLElement; pie: HTMLElement } {
  const d = document.createElement('dialog');
  d.className = `win ${clase}`; d.setAttribute('aria-label', titulo);
  d.innerHTML = `<div class="win-form"><div class="win-head"><div class="grow"><h2>${esc(titulo)}</h2><p>${sub}</p></div><button class="win-close" type="button" data-cierra aria-label="Cerrar">${ico('close')}</button></div><div class="win-body"></div><div class="win-foot"></div></div>`;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d || (e.target as HTMLElement).closest('[data-cierra]')) d.close(); });
  document.body.append(d); d.showModal();
  return { d, body: d.querySelector('.win-body')!, pie: d.querySelector('.win-foot')! };
}
/** Al abrir una foto se ve en grande. */
const fotos = (d: HTMLElement) => d.addEventListener('click', (e) => { const i = (e.target as HTMLElement).closest('[data-foto-ver]')?.querySelector('img'); if (i?.src) window.open(i.src, '_blank', 'noopener'); });
/** Pone el puntaje de una pregunta en un intento y lo guarda (los de ejemplo se guardan recién aquí). */
function poner(a: Activity, s: Submission, k: number, qid: string, m: { p: number; t?: string } | null): void {
  const its: Intento[] = JSON.parse(JSON.stringify(entregaDe(a.id, s.student.id)?.examen ?? s.examen)) as Intento[], man = (its[k].manual ??= {});
  if (m) man[qid] = m; else delete man[qid];
  s.examen = its; guardarIntentos(a, s.student.id, its);
}

/** Califica las respuestas libres una tras otra, por pregunta: así se compara con el mismo criterio. */
export function abrirCalificar(m: Mano): void {
  const { a } = m, qs = preguntasDe(a), cola = porCalificar(a, submissionsFor(a, m.ahora)), total = cola.length;
  if (!total) return;
  let i = 0, hechas = 0;
  const { d, body, pie } = ventana('Calificar respuestas libres', '', 'corta'), sub = d.querySelector('.win-head p')!;
  fotos(d);
  const pinta = () => {
    const x = cola[i], r = calificar(a, qs, x.it).partes.find((p) => p.q.id === x.q.id)!;
    sub.textContent = `${i + 1} de ${total} · ${shortName(x.s.student)}`;
    body.innerHTML = `<div class="cf"><p class="rs-t">${rico(x.q.text)}</p>${x.q.answer ? `<p class="cf-guia"><b>Debe tener:</b> ${rico(x.q.answer)}</p>` : ''}
      <blockquote>${x.it.resp[x.q.id]?.[0] ? rico(x.it.resp[x.q.id][0]) : 'Solo mandó foto.'}</blockquote>${(x.it.fotos?.[x.q.id] ?? []).length ? `<div class="rx-fotos">${x.it.fotos![x.q.id].map((f) => `<a data-foto-ver><img data-foto="${f.id}" alt="Foto del procedimiento"></a>`).join('')}</div>` : ''}
      <fieldset class="cf-p"><legend>Puntaje sobre ${pts(r.de)}</legend>${([[0, 'Nada'], [0.25, 'Poco'], [0.5, 'La mitad'], [0.75, 'Casi todo'], [1, 'Todo']] as const).map(([p, t]) => `<label><input type="radio" name="cf" value="${p}"><span><b>${pts(p * r.de)}</b><small>${t}</small></span></label>`).join('')}</fieldset>
      <label class="fld">Comentario para el estudiante<textarea id="cf-t" rows="2" placeholder="Opcional"></textarea></label><p class="pa-error" role="alert" hidden>Elige el puntaje.</p></div>`;
    pie.innerHTML = `<button class="btn btn-ghost left" type="button" data-saltar>Saltar</button><button class="btn btn-primary" type="button" data-sigue>${ico('checkc', 'ico-sm')}${i < total - 1 ? 'Guardar y seguir' : 'Guardar y terminar'}</button>`;
    hidratarFotos(body, [], [x.it]); body.scrollTop = 0; body.querySelector<HTMLElement>('input')!.focus();
  };
  const sigue = () => { i++; if (i < total) pinta(); else d.close(); };
  pie.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (el.closest('[data-saltar]')) sigue();
    if (!el.closest('[data-sigue]')) return;
    const v = body.querySelector<HTMLInputElement>('[name=cf]:checked'), x = cola[i];
    if (!v) { body.querySelector<HTMLElement>('.pa-error')!.hidden = false; return; }
    poner(a, x.s, x.k, x.q.id, { p: Number(v.value), t: body.querySelector<HTMLTextAreaElement>('#cf-t')!.value.trim() || undefined }); hechas++; sigue();
  });
  d.addEventListener('close', () => { m.dibujar(); if (hechas) m.aviso(`${hechas} ${hechas === 1 ? 'respuesta calificada' : 'respuestas calificadas'}`); });
  pinta();
}

const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** Todo lo de un estudiante: sus intentos, cambiar un puntaje, comentario y otra oportunidad. */
export function abrirIntento(i: number, m: Mano): void {
  const { a } = m, qs = preguntasDe(a), leer = () => submissionsFor(a, m.ahora)[i];
  let s = leer(), k = elegido(a, qs, s, m.ahora)?.k ?? 0, cambio = false;
  const { d, body, pie } = ventana(s.student.name, '', 'corta');
  fotos(d);
  const pinta = () => {
    s = leer();
    const its = s.examen ?? [], it = its[k], fin = it && finDe(a, it, s.student.id, m.ahora), c = cierreDe(a, s.student.id), p = a.permisos?.[s.student.id], r = it && calificar(a, qs, it);
    d.querySelector('.win-head p')!.textContent = it ? `${fin ? `Terminó: ${fechaHora(fin)}` : 'Está rindiendo'}${it.salidas ? ` · salió ${it.salidas === 1 ? 'una vez' : `${it.salidas} veces`} de la pantalla` : ''}` : 'Todavía no lo rinde';
    body.innerHTML = `${its.length > 1 ? `<div class="filters" role="group" aria-label="Intentos">${its.map((x, j) => `<button class="filter" type="button" data-k="${j}" aria-pressed="${j === k}">Intento ${j + 1} · ${calificar(a, qs, x).nota}</button>`).join('')}</div>` : ''}
      ${it && fin ? `${suNota(r!.nota, r!.pendientes ? `Falta calificar ${r!.pendientes === 1 ? 'una respuesta' : `${r!.pendientes} respuestas`}.` : 'Todo está calificado.', conteo(r!, it), revision(a, qs, it, { errores: true, respuestas: true, docente: true }))}<label class="fld pf-com">Comentario general<textarea id="pf-com" rows="2" placeholder="Lo ve junto a su nota">${esc(it.comentario ?? '')}</textarea></label>` : ''}
      <fieldset class="pf-mas"><legend>Otra oportunidad</legend><p class="hint">Solo para ${esc(shortName(s.student))}: por salud, porque se fue el internet o para recuperar.</p><div class="pe-dos"><label class="fld">Intentos de más<select id="pf-int">${[0, 1, 2, 3].map((n) => `<option${n === (p?.intentos ?? 0) ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="fld">Puede rendir hasta<input type="datetime-local" id="pf-hasta" value="${local(c)}"></label></div><p class="pa-nota">${ico('lock', 'ico-sm')}Mientras le des plazo, los demás no verán las respuestas correctas todavía.</p></fieldset>`;
    hidratarFotos(body, qs, it ? [it] : []);
  };
  pie.innerHTML = `<button class="btn btn-ghost" type="button" data-cierra>Cerrar</button><button class="btn btn-primary" type="button" data-guarda>${ico('checkc', 'ico-sm')}Guardar</button>`;
  body.addEventListener('click', (e) => {
    const el = e.target as HTMLElement, t = el.closest<HTMLElement>('[data-k]'), b = el.closest<HTMLElement>('[data-poner]');
    if (t) { k = Number(t.dataset.k); pinta(); }
    if (b) { const y = body.scrollTop, com = body.querySelector<HTMLTextAreaElement>('#pf-com')!.value, abiertas = [...body.querySelectorAll<HTMLElement>('.rs.abierta')].map((x) => x.dataset.q!), qid = b.closest<HTMLElement>('[data-q]')!.dataset.q!, ya = s.examen![k].manual?.[qid]; poner(a, s, k, qid, b.dataset.poner === '' ? null : { p: Number(b.dataset.poner), t: ya?.t }); cambio = true; pinta(); body.querySelector<HTMLTextAreaElement>('#pf-com')!.value = com; mostrarRevision(body.querySelector('.al')!, true, abiertas); body.scrollTop = y; }
  });
  pie.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('[data-guarda]')) return;
    const com = body.querySelector<HTMLTextAreaElement>('#pf-com')?.value.trim(), it = s.examen?.[k], extra = Number(body.querySelector<HTMLSelectElement>('#pf-int')!.value), hasta = new Date(body.querySelector<HTMLInputElement>('#pf-hasta')!.value), base = (a.close ?? a.due)!;
    if (it && (it.comentario ?? '') !== (com ?? '')) { const its = JSON.parse(JSON.stringify(s.examen)) as Intento[]; its[k].comentario = com || undefined; guardarIntentos(a, s.student.id, its); cambio = true; }
    const per = { ...a.permisos }, nuevo = { ...(extra ? { intentos: extra } : {}), ...(!isNaN(+hasta) && +hasta > +base + 59000 ? { hasta: hasta.toISOString() } : {}) };
    if (Object.keys(nuevo).length) per[s.student.id] = nuevo; else delete per[s.student.id];
    cambio = false; d.close(); m.guardar({ permisos: per }, 'Cambios guardados');
  });
  d.addEventListener('close', () => { if (cambio) m.dibujar(); });
  pinta();
}

/** Lo que respondió un estudiante en un crucigrama o al relacionar. */
function abrirJuego(i: number, { a, ahora }: Mano): void {
  const s = submissionsFor(a, ahora)[i], { body, pie } = ventana(s.student.name, s.when ? `Terminó: ${s.when}` : '', 'corta');
  body.innerHTML = suNota(s.grade!, s.min ? `Le tomó ${s.min} min.` : 'Es su mejor intento.', cuentaJuego(a, s.detalle!), revisionJuego(a, s.detalle!, { respuestas: true, docente: true }));
  pie.innerHTML = '<button class="btn btn-primary" type="button" data-cierra>Cerrar</button>';
}

/** Botones de la página del examen. Devuelve true si atendió el toque. */
export function clicProfe(el: HTMLElement, m: Mano): boolean {
  const p = el.closest<HTMLElement>('[data-publicar]'), i = el.closest<HTMLElement>('[data-intento]');
  if (el.closest('[data-calificar]')) { abrirCalificar(m); return true; }
  if (p) { m.guardar({ publicado: !!p.dataset.publicar }, p.dataset.publicar ? 'Tus estudiantes ya ven su nota' : 'Resultados ocultos'); return true; }
  const j = el.closest<HTMLElement>('[data-juego-de]');
  if (j) { abrirJuego(Number(j.dataset.juegoDe), m); return true; }
  if (i) { abrirIntento(Number(i.dataset.intento), m); return true; }
  return false;
}
