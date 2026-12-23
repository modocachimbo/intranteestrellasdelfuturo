/* La pantalla donde el estudiante rinde: ocupa toda la ventana, guarda solo cada respuesta y no contiene ninguna clave.
   El tiempo sigue corriendo aunque cierre la página: al volver, continúa donde se quedó. */
import { ico } from '../../core/icons';
import { guardarArchivo, urlDe } from '../archivos';
import { tieneEcuacion } from '../ecuaciones/motor';
import { botonEcuacion } from '../ecuaciones/ventana';
import { esc } from '../render';
import type { Activity, BankQuestion, Intento } from '../types';
import { bonita, ecuacion, numero } from './calculo';
import { MODOS, configDe } from './config';
import { aMedias, enunciado, opciones, respondida, suyas, trozos } from './corregir';
import { limiteDe, ya } from './intentos';
import { pts, rico } from './texto';

const LETRA = (i: number) => String.fromCharCode(65 + i);
export interface Rendir { a: Activity; qs: BankQuestion[]; it: Intento; sid?: string; prueba: boolean; guardar: (it: Intento) => boolean; fin: (it: Intento, porTiempo: boolean) => void; salir?: () => void }

/** Dónde se responde cada pregunta. */
function campo(q: BankQuestion, it: Intento, mezcla: boolean): string {
  const v = it.resp[q.id] ?? [], ops = () => opciones(q, it.semilla, mezcla), n = `n-${q.id}`;
  // Una lista desplegable no puede mostrar ecuaciones: van arriba con su letra y abajo se elige la letra
  const conLetra = (q.type === 'Relacionar' || q.type === 'Etiquetar imagen') && ops().some(tieneEcuacion), leyenda = conLetra ? `<ul class="rx-letras">${ops().map((o, i) => `<li><i>${LETRA(i)}</i><span>${rico(o)}</span></li>`).join('')}</ul>` : '';
  const elegir = (k: number, t: string) => `<select data-k="${k}" aria-label="${esc(t)}"><option value="">Elige…</option>${ops().map((o, i) => `<option value="${esc(o)}"${v[k] === o ? ' selected' : ''}>${conLetra ? LETRA(i) : esc(o)}</option>`).join('')}</select>`;
  const casilla = (k: number, extra: string) => `<input type="text" data-k="${k}" value="${esc(v[k] ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false" ${extra}>`;
  switch (q.type) {
    case 'Opción múltiple': case 'Verdadero / Falso': case 'Varias correctas': {
      const varias = q.type === 'Varias correctas';
      // Las cortas van en columnas para que todo entre sin bajar la página
      const largo = Math.max(...ops().map((o) => (tieneEcuacion(o) ? 20 : o.length))), cols = largo > 34 ? 1 : largo <= 14 && ops().length % 2 ? 3 : 2;
      return `${varias ? '<p class="rx-pista">Tiene más de una respuesta correcta: márcalas todas.</p>' : ''}<div class="rx-ops c${cols}">${ops().map((o, i) => `<label><input type="${varias ? 'checkbox' : 'radio'}" name="${n}" value="${esc(o)}"${v.includes(o) ? ' checked' : ''}><i aria-hidden="true">${LETRA(i)}</i><span>${rico(o)}</span></label>`).join('')}</div>`;
    }
    case 'Completar': return `<p class="rx-completa">${trozos(q.text).map((t, k, l) => rico(t) + (k < l.length - 1 ? casilla(k, `aria-label="Espacio ${k + 1}"`) : '')).join('')}</p>`;
    case 'Numérica': case 'Calculada': { const us = [q.unidad!, ...(q.otrasUnidades ?? [])].sort(); return `<div class="rx-num">${casilla(0, 'inputmode="text" placeholder="Tu resultado" aria-label="Tu resultado"')}${q.otrasUnidades?.length ? `<select data-k="1" aria-label="Unidad"><option value="">Unidad…</option>${us.map((u) => `<option${v[1] === u ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>` : q.unidad ? `<b>${esc(q.unidad)}</b>` : ''}<button class="btn btn-ghost" type="button" data-diez>×10<sup>n</sup></button></div><p class="rx-pista" data-eco>${eco(q, v[0] ?? '')}</p>`; }
    case 'Fórmula química': return `<div class="rx-num">${casilla(0, 'placeholder="Ej. H2O" aria-label="Fórmula"')}</div><p class="rx-pista" data-eco>${eco(q, v[0] ?? '')}</p>`;
    case 'Balancear ecuación': { let k = 0; return `<div class="rx-ecu">${(ecuacion(q.answer) ?? []).map((l) => l.map((t) => `<span>${casilla(k++, 'inputmode="numeric" maxlength="3" placeholder="_" aria-label="Coeficiente de ' + esc(t.f) + '"')}<b>${esc(bonita(t.f))}</b></span>`).join('<em>+</em>')).join('<em>→</em>')}</div><p class="rx-pista">Si el coeficiente es 1, puedes dejarlo vacío.</p>`; }
    case 'Relacionar': return `${leyenda}<div class="rx-pares">${(q.pares ?? []).map((p, k) => `<label><span>${rico(p[0])}</span>${elegir(k, p[0])}</label>`).join('')}</div>`;
    case 'Ordenar': { const xs = v.length ? v : ops(); return `<p class="rx-pista">Usa las flechas para ponerlos en orden.</p><ol class="rx-orden">${xs.map((x, k) => `<li data-v="${esc(x)}"><span>${rico(x)}</span><button type="button" data-arriba aria-label="Subir"${k ? '' : ' disabled'}>${ico('chevron', 'ico-sm')}</button><button type="button" data-abajo aria-label="Bajar"${k < xs.length - 1 ? '' : ' disabled'}>${ico('chevron', 'ico-sm')}</button></li>`).join('')}</ol>`; }
    case 'Etiquetar imagen': return `${leyenda}<div class="rx-pares num">${(q.etiquetas ?? []).map((_, k) => `<label><i>${k + 1}</i>${elegir(k, `Parte ${k + 1}`)}</label>`).join('')}</div>`;
    case 'Respuesta libre': return `<textarea data-k="0" rows="5" placeholder="Explica con tus palabras" aria-label="Tu respuesta">${esc(v[0] ?? '')}</textarea><div class="rx-fotos">${botonEcuacion('btn btn-ghost')}${q.foto ? `${(it.fotos?.[q.id] ?? []).map((f, i) => `<span><img data-foto="${f.id}" alt="${esc(f.name)}"><button type="button" data-foto-menos="${i}" aria-label="Quitar foto">${ico('close', 'ico-sm')}</button></span>`).join('')}<label class="btn btn-ghost">${ico('upload', 'ico-sm')}Foto de tu procedimiento<input type="file" accept="image/*" multiple></label>` : ''}</div><p class="rx-pista">Esta la califica tu docente.</p>`;
    default: return casilla(0, 'placeholder="Escribe tu respuesta" aria-label="Tu respuesta"');
  }
}
/** Le muestra cómo se entendió lo que escribió. */
const eco = (q: BankQuestion, v: string) => { if (q.type === 'Fórmula química') return v ? `Se lee: ${esc(bonita(v))}` : 'Escribe los números normal: H2O.'; return v && isNaN(numero(v)) ? 'Escribe solo el número.' : 'Puedes usar coma o punto.'; };
/** La imagen de la pregunta, con sus números si hay que etiquetarla. */
export const figura = (q: BankQuestion) => (q.imagen ? `<div class="rx-img${q.type === 'Etiquetar imagen' ? ' mapa' : ''}"><img data-foto="${q.imagen.id}" alt="${esc(q.type === 'Etiquetar imagen' ? 'Imagen con partes numeradas' : 'Imagen de la pregunta')}" draggable="false">${q.type === 'Etiquetar imagen' ? (q.etiquetas ?? []).map((e, i) => `<i style="left:${e.x}%;top:${e.y}%">${i + 1}</i>`).join('') : ''}</div>` : '');
export const hidratarFotos = (raiz: ParentNode, qs: BankQuestion[], its: Intento[]): void => {
  const todas = [...qs.flatMap((q) => (q.imagen ? [q.imagen] : [])), ...its.flatMap((it) => Object.values(it.fotos ?? {}).flat())];
  raiz.querySelectorAll<HTMLImageElement>('img[data-foto]:not([src])').forEach((img) => { const f = todas.find((x) => x.id === img.dataset.foto); if (f) void urlDe(f).then((u) => { if (u) img.src = u; else img.replaceWith('Imagen subida en otro equipo.'); }); });
};

let abierto: (() => void) | null = null;
export function rendir(o: Rendir): void {
  abierto?.();
  const { a, it } = o, c = configDe(a), qs = suyas(o.qs, it), limite = c.tiempo === 'libre' ? null : limiteDe(a, it, o.sid), libreT = !limite;
  let i = Math.min(it.pos ?? 0, qs.length - 1), fin = false, revisando = false, aviso = 0, subiendo = 0, espera = 0, seguro = -1, fuera = false, eligiendo = false;
  const rx = document.createElement('div');
  rx.className = `rx${c.regresa ? '' : ' sola'}${c.vigilar && !o.prueba ? ' vigilada' : ''}`; rx.setAttribute('role', 'dialog'); rx.setAttribute('aria-modal', 'true'); rx.setAttribute('aria-label', a.name);
  rx.innerHTML = `<header class="rx-top"><div class="rx-t"><small>${MODOS[c.modo][0]}${o.prueba ? ' · prueba, no se guarda' : ''}</small><b>${esc(a.name)}</b></div>
      <span class="rx-guardado" role="status"></span><span class="rx-hechas"></span>${libreT ? '' : `<span class="rx-reloj" role="timer">${ico('timer')}<b></b></span>`}${o.salir ? `<button class="btn btn-ghost" type="button" data-salir>${ico('close', 'ico-sm')}Salir</button>` : ''}${c.regresa ? '<button class="btn btn-primary" type="button" data-terminar>Terminar</button>' : ''}
      <i class="rx-barra"><i></i></i></header>
    <p class="rx-aviso" role="alert" hidden></p>
    <div class="rx-medio"><div class="rx-caja"><main class="rx-main" tabindex="-1"></main><footer class="rx-pie"></footer></div>${c.regresa ? '<nav class="rx-nav" aria-label="Preguntas"></nav>' : ''}</div>`;
  const $ = <T extends Element = HTMLElement>(s: string) => rx.querySelector(s) as T | null;
  const main = $('.rx-main')!, foto = (q: BankQuestion) => it.fotos?.[q.id]?.length ?? 0, lista = (q: BankQuestion) => respondida(q, it.resp[q.id], foto(q));
  const luego = () => (it.luego ??= []);

  const guardar = () => { clearTimeout(espera); espera = 0; if (fin) return; const ok = o.guardar(it), g = $('.rx-guardado')!; g.innerHTML = ok ? `${ico('checkc', 'ico-sm')}<span>Guardado</span>` : `${ico('close', 'ico-sm')}<span>No se pudo guardar</span>`; g.classList.toggle('mal', !ok); };
  const pregunta = (q: BankQuestion, k: number) => `<section class="rx-p" data-q="${esc(q.id)}"><header><b>Pregunta ${k + 1} de ${qs.length}</b><span>${pts(q.puntos ?? 1)} ${(q.puntos ?? 1) === 1 ? 'punto' : 'puntos'}</span></header>
      ${q.type === 'Completar' ? '' : `<h2>${rico(enunciado(q, it.semilla))}</h2>`}${figura(q)}<div class="rx-r">${campo(q, it, c.mezclaOpciones)}</div></section>`;
  const pintaNav = () => {
    const hechas = qs.filter(lista).length;
    if (c.regresa) $('.rx-nav')!.innerHTML = `<h2>${qs.length === 1 ? 'Tu pregunta' : `Tus ${qs.length} preguntas`}</h2><p>Toca un número para ir a esa pregunta.</p><div>${qs.map((q, k) => `<button type="button" data-ir="${k}" class="${lista(q) ? 'hecha' : ''}${luego().includes(q.id) ? ' luego' : ''}"${k === i && !revisando ? ' aria-current="step"' : ''} aria-label="Pregunta ${k + 1}${lista(q) ? ', respondida' : ', sin responder'}${luego().includes(q.id) ? ', para revisar' : ''}">${k + 1}</button>`).join('')}</div><ul><li class="hecha">Respondida</li><li>En blanco</li><li class="luego">Para revisar</li></ul>`;
    $('.rx-hechas')!.innerHTML = `<b>${hechas}</b>/${qs.length}<span> respondidas</span>`;
    // En el celular los números van en una fila: se corre hasta el actual
    const n = $<HTMLElement>('.rx-nav [aria-current]'); if (n) n.parentElement!.scrollLeft = n.offsetLeft - n.parentElement!.clientWidth / 2;
    $<HTMLElement>('.rx-barra i')!.style.width = `${(hechas / (qs.length || 1)) * 100}%`;
  };
  const pinta = (foco = true) => {
    if (revisando) {
      const sin = qs.map((q, k) => ({ q, k })).filter((x) => !lista(x.q)), medias = qs.map((q, k) => ({ q, k })).filter((x) => aMedias(x.q, it.resp[x.q.id])), marcadas = qs.map((q, k) => ({ q, k })).filter((x) => luego().includes(x.q.id));
      const grupo = (t: string, xs: typeof sin) => (xs.length ? `<div><h3>${t}</h3><p>${xs.map((x) => (c.regresa ? `<button type="button" data-ir="${x.k}">${x.k + 1}</button>` : `<span>${x.k + 1}</span>`)).join('')}</p></div>` : '');
      main.innerHTML = `<section class="rx-fin"><h2>${sin.length ? (c.regresa ? `Te ${sin.length === 1 ? 'falta 1 pregunta' : `faltan ${sin.length} preguntas`}` : 'Llegaste al final') : '¿Listo para entregar?'}</h2><p>${sin.length ? c.regresa ? 'Si entregas ahora, quedan sin puntaje.' : 'Las pasaste en blanco: quedan sin puntaje.' : 'Respondiste todo. Después de entregar no podrás cambiar nada.'}</p>${grupo('Sin responder', sin)}${grupo('Incompletas', medias)}${grupo('Para revisar', marcadas)}</section>`;
      $('.rx-pie')!.innerHTML = `${c.regresa ? `<button class="btn btn-ghost" type="button" data-volver>${ico('undo', 'ico-sm')}Volver a las preguntas</button>` : '<span></span>'}<button class="btn btn-primary" type="button" data-entregar>${ico('checkc', 'ico-sm')}Entregar</button>`;
    } else {
      main.innerHTML = qs[i] ? pregunta(qs[i], i) : '';
      const ult = i === qs.length - 1;
      $('.rx-pie')!.innerHTML = `${c.regresa ? `<button type="button" class="btn btn-ghost rx-luego" data-luego="${i}" aria-pressed="${luego().includes(qs[i]?.id)}">${ico('flag', 'ico-sm')}<span>Revisar después</span></button>` : ''}${c.regresa ? `<button class="btn btn-ghost" type="button" data-ir="${i - 1}"${i ? '' : ' disabled'}>Anterior</button>` : ''}${c.regresa ? '' : '<span class="rx-nota">Al pasar, ya no puedes regresar.</span>'}<button class="btn btn-primary" type="button" ${ult ? 'data-terminar' : `data-ir="${i + 1}"`}>${ult ? 'Terminar' : 'Siguiente'}</button>`;
      hidratarFotos(main, qs, [it]);
    }
    pintaNav();
    rx.classList.toggle('revisa', revisando);
    $('.rx-medio')!.scrollTop = 0; if (foco) main.focus({ preventScroll: true });
  };
  const terminar = (porTiempo: boolean) => {
    if (fin) return;
    guardar(); fin = true; it.fin = (porTiempo && limite ? limite : ya()).toISOString(); delete it.pos;
    o.guardar(it); cerrar(); o.fin(it, porTiempo);
  };
  const decir = (t: string, tono = '') => { const p = $('.rx-aviso')!; p.textContent = t; p.className = `rx-aviso ${tono}`; p.hidden = !t; };
  const tic = () => {
    if (!limite) return;
    const s = Math.max(0, Math.ceil((+limite - +ya()) / 1000)), h = Math.floor(s / 3600), r = $('.rx-reloj')!;
    r.querySelector('b')!.textContent = `${h ? `${h}:` : ''}${String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
    r.classList.toggle('poco', s <= 300); r.classList.toggle('nada', s <= 60);
    if (s <= 60 && aviso < 2) { aviso = 2; decir('Queda 1 minuto. Lo que respondiste se entrega solo.', 'mal'); } else if (s <= 300 && s > 60 && aviso < 1) { aviso = 1; if (+limite - +new Date(it.inicio) > 360000) decir('Quedan 5 minutos.'); }
    if (!s) { if (subiendo && ya() < new Date(+limite + 15000)) return; terminar(true); }
  };
  const salio = () => { if (fuera || fin || !c.vigilar || o.prueba || eligiendo) return; fuera = true; it.salidas = (it.salidas ?? 0) + 1; guardar(); };
  const volvio = () => { setTimeout(() => { eligiendo = false; }, 500); if (!fuera || document.hidden) return; fuera = false; decir(`Saliste de la pantalla ${it.salidas === 1 ? 'una vez' : `${it.salidas} veces`}. Tu docente lo verá.`, 'mal'); };
  const visible = () => { if (document.hidden) { if (espera) guardar(); salio(); } else volvio(); };
  const tecla = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const xs = [...rx.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,textarea')].filter((x) => x.offsetParent), p = xs[0], u = xs[xs.length - 1];
    if (e.shiftKey && (document.activeElement === p || document.activeElement === main)) { e.preventDefault(); u?.focus(); } else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p?.focus(); }
  };
  const antes = () => { if (espera) guardar(); };
  function cerrar(): void { clearInterval(reloj); clearTimeout(espera); document.removeEventListener('visibilitychange', visible); removeEventListener('blur', salio); removeEventListener('focus', volvio); removeEventListener('pagehide', antes); document.body.classList.remove('rindiendo'); rx.remove(); abierto = null; }

  const poner = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const s = el.closest<HTMLElement>('.rx-p'), q = qs.find((x) => x.id === s?.dataset.q);
    if (!s || !q || el.type === 'file') return;
    if (el.type === 'radio' || el.type === 'checkbox') it.resp[q.id] = [...s.querySelectorAll<HTMLInputElement>('.rx-ops input:checked')].map((x) => x.value);
    else { const v: string[] = []; s.querySelectorAll<HTMLInputElement>('[data-k]').forEach((x) => { v[Number(x.dataset.k)] = x.value; }); it.resp[q.id] = v; const e = s.querySelector('[data-eco]'); if (e) e.innerHTML = eco(q, v[0]); }
    pintaNav(); clearTimeout(espera); espera = window.setTimeout(guardar, 350);
  };
  rx.addEventListener('input', (e) => poner(e.target as HTMLInputElement));
  rx.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement, q = qs.find((x) => x.id === el.closest<HTMLElement>('.rx-p')?.dataset.q);
    if (el.type !== 'file' || !q) return;
    const fs = [...(el.files ?? [])].filter((f) => f.type.startsWith('image/') && f.size < 15e6); el.value = '';
    if (!fs.length) { decir('Elige una foto de hasta 15 MB.', 'mal'); return; }
    subiendo++;
    Promise.all(fs.map(guardarArchivo)).then((xs) => { subiendo--; if (fin) return; ((it.fotos ??= {})[q.id] ??= []).push(...xs); guardar(); const y = $('.rx-medio')!.scrollTop; pinta(false); $('.rx-medio')!.scrollTop = y; }, () => { subiendo--; decir('No se pudo guardar la foto: el equipo no tiene espacio.', 'mal'); });
  });
  rx.addEventListener('click', (e) => {
    if ((e.target as HTMLInputElement).type === 'file') { eligiendo = true; return; }   // elegir una foto no es salirse
    const el = e.target as HTMLElement, b = (s: string) => el.closest<HTMLElement>(`[data-${s}]`), s = el.closest<HTMLElement>('.rx-p'), q = qs.find((x) => x.id === s?.dataset.q);
    const ir = b('ir'), lg = b('luego'), mv = b('arriba') ?? b('abajo'), fm = b('foto-menos');
    // Sin regreso, un toque de más la perdería: si está en blanco o a medias, avisa y pide tocar otra vez
    const pasa = ir ?? b('terminar'), actual = qs[i];
    if (pasa && !c.regresa && !revisando) {
      if (ir && Number(ir.dataset.ir) !== i + 1) return;
      if (subiendo) { decir('Espera a que termine de subir la foto.'); return; }
      const media = aMedias(actual, it.resp[actual.id]);
      if ((!lista(actual) || media) && seguro !== i) { seguro = i; decir(`${media ? 'Esta pregunta está a medias.' : 'No respondiste esta pregunta.'} Si pasas, ya no podrás regresar. Toca otra vez para pasar.`); return; }
      decir('');
    }
    if (ir) {
      const k = Number(ir.dataset.ir);
      i = k; it.pos = i; revisando = false; guardar(); pinta();
    } else if (lg) {
      const id = qs[Number(lg.dataset.luego)].id, xs = luego(); it.luego = xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id];
      lg.setAttribute('aria-pressed', String(it.luego.includes(id))); pintaNav(); guardar();
    } else if (mv && q) {
      const li = mv.closest('li')!, sube = 'arriba' in mv.dataset; if (sube) li.previousElementSibling!.before(li); else li.nextElementSibling!.after(li);
      it.resp[q.id] = [...li.parentElement!.children].map((x) => (x as HTMLElement).dataset.v!); [...li.parentElement!.children].forEach((x, k, l) => { x.querySelector<HTMLButtonElement>('[data-arriba]')!.disabled = !k; x.querySelector<HTMLButtonElement>('[data-abajo]')!.disabled = k === l.length - 1; });
      (mv as HTMLButtonElement).disabled ? li.querySelector<HTMLElement>('button:not([disabled])')?.focus() : mv.focus(); pintaNav(); guardar();
    } else if (fm && q) { it.fotos![q.id].splice(Number(fm.dataset.fotoMenos), 1); guardar(); pinta(false); }
    else if (b('diez') && s) { const x = s.querySelector<HTMLInputElement>('[data-k="0"]')!; x.value = `${x.value.trim() || '1'}×10^`; x.focus(); poner(x); }
    else if (b('terminar')) { guardar(); revisando = true; pinta(); }
    else if (b('volver')) { revisando = false; pinta(); }
    else if (b('entregar')) { if (subiendo) decir('Espera a que termine de subir la foto.'); else terminar(false); }
    else if (b('salir')) { cerrar(); o.salir!(); }
  });
  if (c.vigilar && !o.prueba) for (const t of ['copy', 'cut', 'paste', 'contextmenu', 'dragstart']) rx.addEventListener(t, (e) => { e.preventDefault(); if (t !== 'contextmenu' && t !== 'dragstart') decir('En este examen no se puede copiar ni pegar.'); });
  rx.addEventListener('keydown', tecla);
  document.addEventListener('visibilitychange', visible); addEventListener('blur', salio); addEventListener('focus', volvio); addEventListener('pagehide', antes);
  document.body.append(rx); document.body.classList.add('rindiendo'); abierto = cerrar;
  const reloj = window.setInterval(tic, 500);
  pinta(); guardar(); tic();
}
/** Con «Atrás» se cierra sin entregar: el intento sigue abierto y el tiempo corre. */
addEventListener('hashchange', () => abierto?.());
