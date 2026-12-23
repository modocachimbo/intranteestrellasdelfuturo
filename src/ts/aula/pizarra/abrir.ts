/* La pizarra a pantalla completa: para dar la clase (lápiz, puntero, mostrar por partes) y para armarla. */
import { ico } from '../../core/icons';
import { guardarArchivo, MAXIMO, peso } from '../archivos';
import { pedirEcuacion } from '../ecuaciones/ventana';
import { esc } from '../render';
import type { Activity, Adjunto, Hoja, Trazo } from '../types';
import { DIBUJOS } from './dibujos';
import { ajustar, ALTO, ANCHO, COLORES, contarPaginas, hojaHtml, hojaNueva, hojasDe, limpiar, trazoSvg, vestir } from './hoja';
import type { Pie } from './hoja';

type Uso = 'mano' | 'lapiz' | 'marca' | 'borra' | 'laser';
export interface AbrirPizarra {
  a: Activity; pie: Pie; armar?: boolean; hoja?: number;
  /** Sin esto solo se mira (estudiante). */
  guardar?: (c: Partial<Activity>) => boolean;
  aviso: (t: string) => void;
  alCerrar?: () => void;
}

export function abrirPizarra(o: AbrirPizarra): void {
  document.querySelector('.pz')?.remove();
  const edita = !!o.guardar, vuelve = document.activeElement as HTMLElement | null;
  const hojas: Hoja[] = structuredClone(hojasDe(o.a)), fotos: Adjunto[] = [...(o.a.adjuntos ?? [])];
  let n = Math.min(o.hoja ?? 0, hojas.length - 1), armar = !!o.armar && edita, uso: Uso = armar ? 'mano' : edita ? 'lapiz' : 'mano';
  let color = 'o', partes = false, paso = 0, sucio = false, reloj = 0, confirma = '';
  const hechos: { h: string; antes: Trazo[] }[] = [];
  const caja = document.createElement('div');
  caja.className = 'pz'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', `Pizarra: ${o.a.name}`); caja.tabIndex = -1;
  document.body.append(caja); document.body.classList.add('pz-abierta');
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => caja.querySelector<T>(s);

  // ---------- Guardar ----------
  const guardar = (): boolean => {
    clearTimeout(reloj);
    if (!sucio || !o.guardar) return true;
    sucio = !o.guardar({ pizarra: structuredClone(hojas), adjuntos: [...fotos] });
    if (sucio) o.aviso('No se pudo guardar: el navegador no tiene espacio.');
    return !sucio;
  };
  const cambio = () => { sucio = true; clearTimeout(reloj); reloj = window.setTimeout(guardar, 700); };

  // ---------- Dibujar ----------
  const b = (id: string, icono: string, t: string, extra = '') => `<button type="button" data-pz="${id}" title="${t}" aria-label="${t}"${extra}>${ico(icono)}</button>`;
  const util = (u: Uso, icono: string, t: string) => b(`uso-${u}`, icono, t, ` aria-pressed="${uso === u}"`);
  function riel(): string {
    const nav = `<div class="par">${b('antes', 'arrow', 'Hoja anterior', ' class="voltea"')}${b('despues', 'arrow', 'Hoja siguiente')}</div><span class="cuenta" aria-live="polite">${n + 1} de ${hojas.length}</span>`;
    const salir = b('salir', 'close', 'Salir (Esc)');
    if (!edita) return `${salir}${nav}`;
    if (armar) return `<button type="button" class="pz-modo" data-pz="presentar">${ico('expand')}<span>Presentar</span></button>${nav}
      <div class="par">${b('sube', 'arrow', 'Mover la hoja antes', ` class="arriba"${n ? '' : ' disabled'}`)}${b('baja', 'arrow', 'Mover la hoja después', ` class="abajo"${n < hojas.length - 1 ? '' : ' disabled'}`)}</div>
      ${b('nueva', 'plus', 'Agregar una hoja')}${b('duplica', 'copy', 'Duplicar la hoja')}${b('pdf', 'upload', 'Traer un PDF o foto como hojas')}${b('quita', 'trash', 'Eliminar la hoja', hojas.length > 1 ? '' : ' disabled')}<span class="crece"></span>${salir}`;
    return `<button type="button" class="pz-modo" data-pz="armar">${ico('edit')}<span>Editar</span></button>${nav}
      <button type="button" class="pz-txt" data-pz="partes" aria-pressed="${partes}">Por partes</button>
      <div class="par">${util('lapiz', 'pen', 'Lápiz')}${util('marca', 'stylus', 'Resaltador')}</div>
      <div class="pz-colores" role="group" aria-label="Color">${COLORES.map(([id, , t]) => `<button type="button" data-color="${id}" class="c-${id}" aria-pressed="${id === color}" aria-label="${t}" title="${t}"></button>`).join('')}</div>
      <div class="par">${util('borra', 'eraser', 'Borrador')}${util('laser', 'pin', 'Puntero')}</div>
      <div class="par">${b('deshacer', 'undo', 'Deshacer (Ctrl + Z)')}${b('limpia', 'trash', 'Borrar lo escrito a mano')}</div>
      ${b('nueva', 'plus', 'Agregar una hoja en blanco')}<span class="crece"></span>${salir}`;
  }
  const barra = () => (!armar ? '' : hojas[n].fondo ? '<div class="pz-barra"><p>Esta hoja es una página de tu archivo. Escribe encima con el lápiz al presentar.</p></div>' : `<div class="pz-barra" role="toolbar" aria-label="Formato">
    <div>${[['H1', 'Título'], ['H2', 'Recuadro'], ['H3', 'Subtítulo'], ['P', 'Texto']].map(([t, x]) => `<button type="button" data-bloque="${t}">${x}</button>`).join('')}<button type="button" data-cmd="insertUnorderedList">Lista</button></div>
    <div class="pz-colores">${COLORES.map(([id, h, t]) => `<button type="button" data-pinta="${h}" class="c-${id}" aria-label="Letra: ${t.toLowerCase()}" title="Letra: ${t.toLowerCase()}"></button>`).join('')}</div>
    <div><button type="button" data-cmd="bold" title="Negrita" aria-label="Negrita"><b>N</b></button><button type="button" data-cmd="underline" title="Subrayado" aria-label="Subrayado"><u>S</u></button><button type="button" data-cmd="superscript" title="Superíndice" aria-label="Superíndice">x<sup>2</sup></button><button type="button" data-cmd="subscript" title="Subíndice" aria-label="Subíndice">x<sub>2</sub></button></div>
    <div><button type="button" data-pz="ecua">Ecuación</button><button type="button" data-pone="caja">Fórmula</button><button type="button" data-pone="fr">Fracción</button><button type="button" data-pone="nu">Núclido</button>
      <select data-dibuja aria-label="Poner un dibujo"><option value="">Dibujo…</option>${Object.entries(DIBUJOS).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}</select><button type="button" data-pz="foto">Imagen</button></div></div>`);
  function pinta(): void {
    caja.className = `pz${armar ? ' armando' : ''}`; caja.dataset.uso = uso;
    caja.innerHTML = `${barra()}<nav class="pz-riel" aria-label="Herramientas de la pizarra">${riel()}</nav><div class="pz-sitio"><div class="pz-lienzo">${hojaHtml(hojas[n], o.pie, armar)}<i class="pz-laser" hidden></i></div></div>
      <input type="file" data-archivo="pdf" accept="application/pdf,image/*" hidden><input type="file" data-archivo="foto" accept="image/*" hidden>`;
    const foco = n; void vestir(caja, hojas, fotos).then(() => { if (foco === n) muestra(); }); muestra();
  }
  /** Solo la barra lateral, para no redibujar la hoja. */
  const repinta = () => { caja.dataset.uso = uso; $('.pz-riel')!.innerHTML = riel(); };

  // ---------- Por partes ----------
  const trozos = () => [...caja.querySelectorAll<HTMLElement>('.pz-col > *')].flatMap((x) => (x.tagName === 'UL' ? [...x.children] as HTMLElement[] : [x])).filter((x) => x.textContent!.trim() || x.querySelector('svg, img') || x.dataset.dibujo || x.dataset.img);
  const muestra = () => trozos().forEach((x, i) => x.classList.toggle('pz-oculto', partes && !armar && i > paso));
  function ir(d: number): void {
    if (partes && !armar) {
      const t = trozos().length;
      if (d > 0 && paso < t - 1) { paso++; muestra(); return; }
      if (d < 0 && paso > 0) { paso--; muestra(); return; }
    }
    const k = n + d;
    if (k < 0 || k >= hojas.length) return;
    recoge(); n = k; paso = d < 0 ? Infinity : 0; pinta();
    if (d < 0) paso = Math.max(0, trozos().length - 1);
  }

  // ---------- Escribir el texto ----------
  const recoge = () => { if (armar && !hojas[n].fondo) caja.querySelectorAll<HTMLElement>('.pz-col').forEach((c, i) => { hojas[n].cols[i] = limpiar(c.innerHTML); }); };
  let ultima: Range | null = null;
  const enCol = () => { const s = getSelection(), c = s?.rangeCount ? (s.anchorNode instanceof Element ? s.anchorNode : s.anchorNode?.parentElement)?.closest<HTMLElement>('.pz-col') : null; return c && caja.contains(c) ? c : null; };
  const guardaSitio = () => { if (enCol()) ultima = getSelection()!.getRangeAt(0).cloneRange(); };
  function vuelveAlSitio(): HTMLElement | null {
    let c = enCol();
    if (!c) {
      const s = getSelection()!; s.removeAllRanges();
      if (ultima && caja.contains(ultima.startContainer)) s.addRange(ultima);
      else { c = $('.pz-col'); if (!c) return null; const r = document.createRange(); r.selectNodeContents(c); r.collapse(false); s.addRange(r); }
      c = enCol(); c?.focus({ preventScroll: true });
    }
    return c;
  }
  const cmd = (x: string, v?: string) => { document.execCommand('styleWithCSS', false, 'false'); document.execCommand(x, false, v); };
  /** Bloque de primer nivel donde está el cursor. */
  const bloque = (c: HTMLElement) => { let x = getSelection()!.anchorNode; while (x && x.parentNode !== c) x = x.parentNode; return x instanceof HTMLElement ? x : null; };
  function trasEscribir(c: HTMLElement): void { recoge(); ajustar(c); cambio(); guardaSitio(); }
  function pone(html: string, elige = ''): void {
    const c = vuelveAlSitio(); if (!c) return;
    const enLinea = elige && !html.startsWith('<div') && !html.startsWith('<figure');
    const d = document.createElement('div'); d.innerHTML = html; const x = d.firstElementChild as HTMLElement, s = getSelection()!;
    if (enLinea) { const r = s.getRangeAt(0); r.deleteContents(); r.insertNode(x); x.after(' '); }
    else { const y = bloque(c); if (y) { if (!y.textContent!.trim() && !y.querySelector('svg, img')) y.replaceWith(x); else y.after(x); } else c.append(x); const p = document.createElement('p'); p.innerHTML = '<br>'; if (!x.nextElementSibling) x.after(p); }
    void vestir(c.parentElement!, hojas, fotos).then(() => ajustar(c));
    const z = elige ? x.querySelector(elige) ?? x : x.nextElementSibling!, r = document.createRange(); r.selectNodeContents(z); if (!elige) r.collapse(true); s.removeAllRanges(); s.addRange(r);
    trasEscribir(c);
  }

  /** Pone una ecuación, o corrige la que se tocó. */
  function ecua(ya?: HTMLElement): void {
    if (!ya) vuelveAlSitio();
    void pedirEcuacion(ya && { tex: ya.dataset.ec!, grande: ya.classList.contains('bloque') }).then((r) => {
      if (!r || !caja.isConnected) return;
      const t = r.grande ? 'div' : 'span', h = `<${t} class="ec${r.grande ? ' bloque' : ''}" data-ec="${esc(r.tex)}"></${t}>`;
      if (!ya) {
        pone(h, r.grande ? '' : '.ec');
        const s = getSelection()!, x = (s.anchorNode instanceof Element ? s.anchorNode : s.anchorNode?.parentElement)?.closest('.ec');
        if (x?.nextSibling) { s.collapse(x.nextSibling, x.nextSibling.textContent!.length); guardaSitio(); }   // se sigue escribiendo después de ella
        return;
      }
      const c = ya.closest<HTMLElement>('.pz-col')!; ya.outerHTML = h; recoge(); cambio();
      void vestir(c.parentElement!, hojas, fotos).then(() => ajustar(c));
    });
  }

  // ---------- Lápiz ----------
  const punto = (e: PointerEvent): [number, number] => { const r = $('.pz-hoja')!.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * ANCHO), Math.round(((e.clientY - r.top) / r.height) * ALTO)]; };
  const pintaTinta = () => { $('.pz-tinta')!.innerHTML = (hojas[n].trazos ?? []).map(trazoSvg).join(''); };
  const recuerda = () => { hechos.push({ h: hojas[n].id, antes: [...(hojas[n].trazos ?? [])] }); if (hechos.length > 60) hechos.shift(); };
  let trazo: Trazo | null = null, dedo = -1, borro = false, hayLapiz = false;
  function borra([x, y]: [number, number]): void {
    const xs = hojas[n].trazos ?? [], toca = (t: Trazo) => {
      for (let i = 0; i < t.p.length; i += 2) {
        const ax = t.p[i], ay = t.p[i + 1], bx = t.p[i + 2] ?? ax, by = t.p[i + 3] ?? ay, l = (bx - ax) ** 2 + (by - ay) ** 2, k = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
        if (Math.hypot(ax + k * (bx - ax) - x, ay + k * (by - ay) - y) < 14 + t.g / 2) return true;
      }
      return false;
    }, quedan = xs.filter((t) => !toca(t));
    if (quedan.length === xs.length) return;
    if (!borro) { recuerda(); borro = true; }
    hojas[n].trazos = quedan; pintaTinta(); cambio();
  }
  caja.addEventListener('pointerdown', (e) => {
    if (armar || !(e.target as HTMLElement).closest('.pz-lienzo') || e.button) return;
    if (e.pointerType === 'pen') hayLapiz = true;
    if (uso === 'mano') { ir(1); return; }
    if (uso === 'laser' || dedo >= 0 || (hayLapiz && e.pointerType === 'touch')) return;   // con lápiz de tablet, la palma no escribe
    e.preventDefault(); dedo = e.pointerId; caja.setPointerCapture(dedo);
    const p = punto(e);
    if (uso === 'borra') { borra(p); return; }
    trazo = { c: color, g: uso === 'marca' ? 26 : 5, p: [...p], ...(uso === 'marca' ? { marca: true } : {}) };
    $('.pz-tinta')!.insertAdjacentHTML('beforeend', trazoSvg(trazo));
  });
  caja.addEventListener('pointermove', (e) => {
    const l = $('.pz-laser');
    if (uso === 'laser' && l && !armar) { const r = $('.pz-lienzo')!.getBoundingClientRect(); l.hidden = false; l.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`; return; }
    if (e.pointerId !== dedo) return;
    for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = punto(x);
      if (uso === 'borra') { borra(p); continue; }
      if (!trazo) return;
      const q = trazo.p; if (Math.hypot(p[0] - q[q.length - 2], p[1] - q[q.length - 1]) >= 3) q.push(...p);
    }
    if (trazo) { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.innerHTML = trazoSvg(trazo); $('.pz-tinta')!.lastElementChild!.replaceWith(v.firstElementChild!); }
  });
  const suelta = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    dedo = -1; borro = false;
    if (trazo) { recuerda(); (hojas[n].trazos ??= []).push(trazo); trazo = null; pintaTinta(); cambio(); }
  };
  caja.addEventListener('pointerup', suelta); caja.addEventListener('pointercancel', suelta);

  // ---------- Botones ----------
  const completa = () => { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => { /* sin permiso: se ve igual en la ventana */ }); };
  function cerrar(): void {
    recoge(); if (!guardar() && confirma !== 'salir') { confirma = 'salir'; o.aviso('No se pudo guardar. Toca salir otra vez para cerrar sin guardar.'); return; }
    removeEventListener('keydown', tecla, true); removeEventListener('pagehide', alIrse); document.removeEventListener('selectionchange', guardaSitio);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => { /* ya salió */ });
    caja.remove(); document.body.classList.remove('pz-abierta'); o.alCerrar?.();
    if (vuelve?.isConnected) vuelve.focus(); else document.querySelector<HTMLElement>('[data-pz-abrir]')?.focus();
  }
  const alIrse = () => { recoge(); guardar(); };
  function accion(x: string): void {
    if (x !== confirma) confirma = '';
    if (x === 'salir') cerrar();
    else if (x === 'antes') ir(-1); else if (x === 'despues') ir(1);
    else if (x === 'armar' || x === 'presentar') { recoge(); guardar(); armar = x === 'armar'; uso = armar ? 'mano' : 'lapiz'; paso = 0; pinta(); if (!armar) completa(); caja.focus(); }
    else if (x === 'partes') { partes = !partes; paso = 0; muestra(); repinta(); if (partes) o.aviso('Avanza con la flecha → o la barra espaciadora'); }
    else if (x.startsWith('uso-')) { uso = x.slice(4) as Uso; $('.pz-laser')!.hidden = true; repinta(); }
    else if (x === 'deshacer') { const h = hechos.pop(); if (!h) return; const i = hojas.findIndex((y) => y.id === h.h); if (i < 0) return; hojas[i].trazos = h.antes; if (i !== n) { n = i; pinta(); } else pintaTinta(); cambio(); }
    else if (x === 'limpia') { if (!hojas[n].trazos?.length) return; recuerda(); hojas[n].trazos = []; pintaTinta(); cambio(); o.aviso('Borrado. Con deshacer lo recuperas.'); }
    else if (x === 'nueva' || x === 'duplica') { recoge(); const h = x === 'nueva' ? hojaNueva() : { ...structuredClone(hojas[n]), id: hojaNueva().id }; hojas.splice(n + 1, 0, h); n++; paso = 0; cambio(); pinta(); }
    else if (x === 'sube' || x === 'baja') { recoge(); const k = n + (x === 'sube' ? -1 : 1); [hojas[n], hojas[k]] = [hojas[k], hojas[n]]; n = k; cambio(); pinta(); }
    else if (x === 'quita') { if (confirma !== 'quita') { confirma = 'quita'; o.aviso('Toca otra vez para eliminar esta hoja'); return; } confirma = ''; hojas.splice(n, 1); n = Math.min(n, hojas.length - 1); cambio(); pinta(); }
    else if (x === 'ecua') ecua();
    else if (x === 'pdf' || x === 'foto') $<HTMLInputElement>(`[data-archivo="${x}"]`)!.click();
  }
  caja.addEventListener('mousedown', (e) => { if ((e.target as HTMLElement).closest('.pz-barra button')) e.preventDefault(); });   // no pierde lo elegido
  caja.addEventListener('click', (e) => {
    const el = e.target as HTMLElement, x = el.closest<HTMLElement>('[data-pz]'), c = el.closest<HTMLElement>('[data-color]'), f = el.closest<HTMLElement>('[data-bloque], [data-cmd], [data-pinta], [data-pone]');
    if (x) { accion(x.dataset.pz!); return; }
    const ec = armar ? el.closest<HTMLElement>('.pz-col .ec') : null;
    if (ec) { ecua(ec); return; }
    if (c) { color = c.dataset.color!; if (uso !== 'marca') uso = 'lapiz'; repinta(); return; }
    if (!f) return;
    if (f.dataset.pone === 'caja') { pone('<div class="caja">A = Z + n</div>', '.caja'); return; }
    if (f.dataset.pone === 'fr') { pone('<span class="fr"><i>1</i><i>2</i></span>', 'i'); return; }
    if (f.dataset.pone === 'nu') { pone('<span class="nu"><span class="nu-i"><i>A</i><i>Z</i></span><b>X</b><span class="nu-d"><i>q</i><i>n</i></span></span>', 'b'); return; }
    const col = vuelveAlSitio(); if (!col) return;
    if (f.dataset.bloque) cmd('formatBlock', f.dataset.bloque); else if (f.dataset.pinta) cmd('foreColor', f.dataset.pinta); else cmd(f.dataset.cmd!);
    trasEscribir(col);
  });
  caja.addEventListener('change', async (e) => {
    const el = e.target as HTMLInputElement;
    if (el.matches('[data-dibuja]')) { const v = el.value; el.value = ''; if (v) pone(`<figure data-dibujo="${v}"></figure>`); return; }
    const f = el.files?.[0], que = el.dataset.archivo; el.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf' && !/^image\/(png|jpe?g|gif|webp|avif|bmp)$/.test(f.type)) { o.aviso('Elige un PDF o una foto. Si es PowerPoint, guárdalo antes como PDF.'); return; }
    if (f.size > MAXIMO) { o.aviso(`Pesa más de ${peso(MAXIMO)}.`); return; }
    o.aviso('Abriendo el archivo…');
    try {
      const adj = await guardarArchivo(f);
      if (!caja.isConnected) return;
      if (que === 'foto') { fotos.push(adj); pone(`<figure data-img="${adj.id}"></figure>`); return; }
      const t = await contarPaginas(adj); recoge();
      const vacia = !hojas[n].fondo && !hojas[n].trazos?.length && !limpiar(hojas[n].cols.join('')).replace(/<h1>.*?<\/h1>|<[^f][^>]*>/g, '').trim();
      hojas.splice(vacia ? n : n + 1, vacia ? 1 : 0, ...Array.from({ length: t }, (_, i) => ({ ...hojaNueva(), cols: [], fondo: { adj, pag: i + 1 } })));
      if (!vacia) n++;
      cambio(); pinta(); o.aviso(`${t} ${t === 1 ? 'hoja agregada' : 'hojas agregadas'}`);
    } catch { o.aviso('No se pudo abrir ese archivo.'); }
  });
  caja.addEventListener('input', (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>('.pz-col'); if (c) trasEscribir(c); });
  caja.addEventListener('paste', (e) => { if (!(e.target as HTMLElement).closest('.pz-col')) return; e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? ''); });
  caja.addEventListener('drop', (e) => { if ((e.target as HTMLElement).closest('.pz-col')) e.preventDefault(); });
  function tecla(e: KeyboardEvent): void {
    if (!caja.isConnected || document.querySelector('dialog[open]')) return;
    const escribe = (e.target as HTMLElement).closest?.('.pz-col, select, input');
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
    if (e.key === 'Tab') {
      const xs = [...caja.querySelectorAll<HTMLElement>('button:not(:disabled), select, .pz-col[contenteditable=true]')].filter((x) => x.offsetParent), i = xs.indexOf(document.activeElement as HTMLElement);
      e.preventDefault(); xs[(i + (e.shiftKey ? -1 : 1) + xs.length) % xs.length]?.focus(); return;
    }
    if (escribe) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); accion('deshacer'); return; }
    if (e.key === ' ' && (e.target as HTMLElement).closest?.('button')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(-1); }
  }
  addEventListener('keydown', tecla, true); addEventListener('pagehide', alIrse); document.addEventListener('selectionchange', guardaSitio);
  document.execCommand('defaultParagraphSeparator', false, 'p');
  pinta(); if (!armar) completa(); caja.focus();
}
