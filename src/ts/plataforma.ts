/* Panel central (plataforma.html): crear, configurar, suspender y separar las intranets que se alquilan.
   Solo lo usa el dueño de la plataforma. Todavía sin ingreso propio: eso llega con el servidor. */
import { ALL_MODULES } from './admin/modules';
import { ico, injectSprite } from './core/icons';
import { borrarDatos, clavesDe, contraste, elegir, esRespaldo, exportar, getIntranets, importar, INICIALES, inicialesDe, legible, logoDe, normCodigo, normDominio, saveIntranets } from './core/intranet';
import type { Intranet, TipoIntranet } from './core/intranet';

injectSprite();
const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const root = document.getElementById('plataforma')!;
const LISTOS = ALL_MODULES.filter((m) => m.listo);
const FIJOS = ['institucion', 'usuarios'];          // sin estos no se puede administrar nada
const DE_PROFESOR = ['institucion', 'escala', 'usuarios'];
const TIPO: Record<TipoIntranet, string> = { institucion: 'Institución', profesor: 'Profesor' };

function toast(m: string): void {
  let el = document.querySelector<HTMLElement>('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = m; el.classList.add('show');
  clearTimeout(Number(el.dataset.timer)); el.dataset.timer = String(window.setTimeout(() => el!.classList.remove('show'), 3600));
}
function guardar(l: Intranet[], ok: string): boolean {
  if (!saveIntranets(l)) { toast('No se pudo guardar: este navegador no tiene espacio. Usa un logo más liviano.'); return false; }
  render(); toast(ok); return true;
}

function tarjeta(x: Intranet): string {
  const n = x.modulos ? LISTOS.filter((m) => x.modulos!.includes(m.id)).length : LISTOS.length;
  return `<article class="card pl-card${x.estado === 'suspendida' ? ' off' : ''}" style="--c:${esc(legible(x.color))};--a:${esc(x.acento)}">
    <header><img src="${esc(logoDe(x))}" alt=""><div><h2>${esc(x.corto)}</h2><p>${TIPO[x.tipo]}${x.lugar ? ` · ${esc(x.lugar)}` : ''}</p></div>
      <span class="chip ${x.estado === 'activa' ? 'green' : 'red'}">${x.estado === 'activa' ? 'Activa' : 'Suspendida'}</span></header>
    <dl><div><dt>Iniciales</dt><dd><code>${esc(x.codigo.toUpperCase())}</code></dd></div><div><dt>Dominio</dt><dd>${x.dominios.length ? esc(x.dominios.join(', ')) : 'Sin dominio propio'}</dd></div><div><dt>Módulos</dt><dd>${n} de ${LISTOS.length}</dd></div></dl>
    <footer><button type="button" class="btn btn-primary sm" data-act="abrir" data-id="${esc(x.id)}"${x.estado === 'suspendida' ? ' disabled' : ''}>Abrir</button>
      <button type="button" class="btn btn-ghost sm" data-act="editar" data-id="${esc(x.id)}">${ico('edit', 'ico-sm')}Configurar</button>
      <button type="button" class="btn btn-ghost sm" data-act="estado" data-id="${esc(x.id)}">${x.estado === 'activa' ? 'Suspender' : 'Activar'}</button>
      <button type="button" class="btn btn-ghost sm" data-act="separar" data-id="${esc(x.id)}">${ico('download', 'ico-sm')}Separar</button></footer>
  </article>`;
}

function render(): void {
  const l = getIntranets();
  const act = l.filter((x) => x.estado === 'activa').length;
  root.innerHTML = `<header class="pl-top"><div><h1>Mis intranets</h1><p>${l.length} en total · ${act} ${act === 1 ? 'activa' : 'activas'}</p></div>
      <button type="button" class="btn btn-star" data-act="nueva">${ico('plus', '', '--ico-fill:#fff')}Nueva intranet</button></header>
    <section class="pl-nota" role="note"><b>Versión de prueba.</b> Las intranets y sus datos se guardan solo en este navegador y este panel aún no pide contraseña. No registres datos reales de estudiantes.</section>
    ${l.length ? `<section class="pl-grid">${l.map(tarjeta).join('')}</section>` : '<section class="card card-pad vacio"><h2>Todavía no tienes intranets</h2><p>Crea la primera con el botón Nueva intranet.</p></section>'}`;
}

function dialogo(html: string): HTMLDialogElement {
  const d = document.createElement('dialog'); d.className = 'pl-dlg'; d.innerHTML = html;
  document.body.appendChild(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-cerrar]')) d.close(); });
  d.showModal();
  return d;
}

function formulario(x?: Intranet): void {
  const v: Intranet = x ?? { id: '', codigo: '', tipo: 'institucion', nombre: '', corto: '', lugar: '', logo: '', color: '#0F766E', acento: '#FBBF24', dominios: [], modulos: null, estado: 'activa', datos: 'vacio', admin: { dni: '', nombres: '', apellidos: '' }, creado: '' };
  let logo = v.logo;
  const on = (id: string) => FIJOS.includes(id) || !v.modulos || v.modulos.includes(id);
  const campo = (k: string, label: string, val: string, extra = '', hint = '') => `<div class="field-col"><label for="f-${k}">${label}</label><input class="input" id="f-${k}" name="${k}" value="${esc(val)}" autocomplete="off" ${extra}>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  const d = dialogo(`<form novalidate>
    <header><h2>${x ? `Configurar ${esc(x.corto)}` : 'Nueva intranet'}</h2><button type="button" class="icon-btn" data-cerrar aria-label="Cerrar">${ico('close')}</button></header>
    <div class="pl-form">
      <fieldset class="pl-tipo"${x ? ' disabled' : ''}><legend>Plantilla</legend>
        <label><input type="radio" name="tipo" value="institucion"${v.tipo === 'institucion' ? ' checked' : ''}><span><b>Institución</b><small>Sedes, matrícula, personal, docentes y familias</small></span></label>
        <label><input type="radio" name="tipo" value="profesor"${v.tipo === 'profesor' ? ' checked' : ''}><span><b>Profesor</b><small>Sus cursos, estudiantes, tareas y notas</small></span></label></fieldset>
      <div class="pl-dos">${campo('corto', 'Nombre que se ve', v.corto, 'maxlength="40" placeholder="Colegio San Martín"')}${campo('codigo', 'Iniciales', v.codigo.toUpperCase(), 'maxlength="6" placeholder="CSM" autocapitalize="characters" spellcheck="false"', x ? 'Si las cambias, cambia el usuario de todos.' : 'Van delante del DNI en cada usuario: CSM12345678.')}</div>
      <div class="pl-dos">${campo('nombre', 'Nombre completo', v.nombre, 'maxlength="120"', 'Sale en documentos. Si lo dejas vacío, se usa el de arriba.')}${campo('lugar', 'Lugar o especialidad', v.lugar, 'maxlength="60" placeholder="Huacho"')}</div>
      <section class="pl-marca"><img id="f-prev" alt="Vista previa del logo"><div>
        <div class="pl-colores"><label>Color principal<input type="color" name="color" value="${esc(v.color)}"></label><label>Color de acento<input type="color" name="acento" value="${esc(v.acento)}"></label><label>Fondo<select class="select" name="tema"><option value="claro">Claro</option><option value="oscuro"${v.tema === 'oscuro' ? ' selected' : ''}>Oscuro</option></select></label></div>
        <div class="pl-logo"><label class="btn btn-soft sm">Subir logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr-only"></label><button type="button" class="btn btn-ghost sm" data-sin-logo>Usar iniciales</button></div>
        <p class="hint" id="f-aviso"></p></div></section>
      ${campo('dominios', 'Dominio propio (opcional)', v.dominios.join(', '), 'placeholder="intranet.sanmartin.edu.pe" autocapitalize="none" spellcheck="false"', 'Al entrar por ese dominio sale directo su logo, y basta el DNI.')}
      ${x ? '' : `<fieldset class="pl-admin"><legend>Quién la administra</legend><div class="pl-tres">${campo('dni', 'DNI', '', 'inputmode="numeric" maxlength="12"', 'Será su usuario y su primera contraseña.')}${campo('nombres', 'Nombres', '', 'maxlength="60"')}${campo('apellidos', 'Apellidos', '', 'maxlength="60"')}</div></fieldset>`}
      <fieldset class="pl-mods"><legend>Módulos</legend>${LISTOS.map((m) => `<label><input type="checkbox" name="mod" value="${m.id}"${on(m.id) ? ' checked' : ''}${FIJOS.includes(m.id) ? ' disabled' : ''}><span>${esc(m.name)}</span></label>`).join('')}</fieldset>
      <p class="login-msg error" role="alert" hidden></p>
    </div>
    <footer>${x ? '<button type="button" class="btn btn-ghost pl-borrar" data-borrar>Eliminar</button>' : ''}<button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button><button type="submit" class="btn btn-primary">${x ? 'Guardar' : 'Crear intranet'}</button></footer></form>`);
  const f = d.querySelector('form')!;
  const el = <T extends HTMLElement = HTMLInputElement>(n: string) => f.elements.namedItem(n) as unknown as T;
  const tema = (): 'claro' | 'oscuro' => (el<HTMLSelectElement>('tema').value === 'oscuro' ? 'oscuro' : 'claro');
  const val = (n: string) => el(n).value.trim().replace(/\s+/g, ' ');
  const prev = () => {
    const color = el('color').value;
    d.querySelector<HTMLImageElement>('#f-prev')!.src = logoDe({ logo, corto: val('corto') || 'Intranet', color, acento: el('acento').value, tema: tema() });
    d.querySelector('#f-aviso')!.textContent = tema() === 'claro' && contraste(color, '#ffffff') < 4.5 ? 'Este color es muy claro: se oscurecerá un poco para que los textos se lean.' : '';
  };
  prev();
  let codigoPropio = !!x;
  f.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'codigo') codigoPropio = !!t.value;
    if (t.name === 'corto' && !codigoPropio) el('codigo').value = inicialesDe(t.value).toUpperCase();
    if (t.name === 'tipo') f.querySelectorAll<HTMLInputElement>('[name=mod]').forEach((c) => { c.checked = t.value === 'profesor' ? DE_PROFESOR.includes(c.value) : true; });
    if (['corto', 'color', 'acento', 'tema'].includes(t.name)) prev();
  });
  el('logo').addEventListener('change', () => {
    const file = el('logo').files?.[0]; if (!file) return;
    if (file.size > 300 * 1024) { toast('El logo pesa más de 300 KB. Usa una imagen más liviana.'); return; }
    const r = new FileReader(); r.onload = () => { logo = String(r.result); prev(); }; r.readAsDataURL(file);
  });
  d.querySelector('[data-sin-logo]')!.addEventListener('click', () => { logo = ''; prev(); });
  d.querySelector('[data-borrar]')?.addEventListener('click', () => { d.close(); eliminar(x!); });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = d.querySelector<HTMLElement>('.login-msg')!;
    const err = (t: string, campoMal: string) => { msg.textContent = t; msg.hidden = false; el(campoMal).focus(); };
    const lista = getIntranets(); const otras = lista.filter((y) => y.id !== v.id);
    const corto = val('corto'); if (corto.length < 3) return err('Escribe el nombre de la intranet.', 'corto');
    const codigo = normCodigo(val('codigo')); if (!INICIALES.test(codigo)) return err('Las iniciales deben tener de 2 a 6 letras, sin números ni espacios.', 'codigo');
    if (otras.some((y) => y.codigo === codigo)) return err(`Las iniciales ${codigo.toUpperCase()} ya están en uso. Prueba con otras.`, 'codigo');
    const dominios = [...new Set(val('dominios').split(/[\s,;]+/).map(normDominio).filter(Boolean))];
    const malo = dominios.find((y) => !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(y)); if (malo) return err(`"${malo}" no es un dominio válido. Ejemplo: intranet.sanmartin.edu.pe`, 'dominios');
    const usado = dominios.find((y) => otras.some((z) => z.dominios.includes(y))); if (usado) return err(`El dominio ${usado} ya lo usa otra intranet.`, 'dominios');
    let admin = v.admin;
    if (!x) {
      admin = { dni: val('dni').toUpperCase().replace(/[\s.-]+/g, ''), nombres: val('nombres'), apellidos: val('apellidos') };
      if (!/^\d{8}$/.test(admin.dni) && !/^[A-Z0-9]{9,12}$/.test(admin.dni)) return err('El DNI debe tener 8 dígitos (o un carné de extranjería de 9 a 12).', 'dni');
      if (!admin.nombres) return err('Escribe el nombre de quien administrará la intranet.', 'nombres');
    }
    const mods = [...f.querySelectorAll<HTMLInputElement>('[name=mod]')].filter((c) => c.checked).map((c) => c.value);
    const tipo = x ? x.tipo : (f.querySelector<HTMLInputElement>('[name=tipo]:checked')!.value as TipoIntranet);
    let id = v.id || codigo; for (let i = 2; !x && lista.some((y) => y.id === id); i++) id = `${codigo}-${i}`;
    const nuevo: Intranet = { ...v, id, codigo, tipo, corto, nombre: val('nombre') || corto, lugar: val('lugar'), logo, color: el('color').value, acento: el('acento').value, tema: tema(), dominios, admin, modulos: mods.length === LISTOS.length ? null : mods, creado: v.creado || new Date().toISOString().slice(0, 10) };
    if (guardar(x ? lista.map((y) => (y.id === x.id ? nuevo : y)) : [...lista, nuevo], x ? 'Cambios guardados.' : `${corto} ya está lista. Su administrador entra con el usuario ${codigo.toUpperCase()}${admin.dni}.`)) d.close();
  });
}

function eliminar(x: Intranet): void {
  const d = dialogo(`<form><header><h2>¿Eliminar ${esc(x.corto)}?</h2></header><div class="pl-form"><p>Se borran la intranet y todos sus datos (${clavesDe(x.id).length ? 'usuarios, matrículas y documentos guardados' : 'todavía no tiene cambios guardados'}). No se puede deshacer. Si puede que la necesites, usa <b>Separar</b> antes para descargar su respaldo.</p>
    <div class="field-col"><label for="b-cod">Escribe <b>${esc(x.codigo.toUpperCase())}</b> para confirmar</label><input class="input" id="b-cod" autocomplete="off" autocapitalize="none"></div></div>
    <footer><button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button><button type="submit" class="btn pl-peligro" disabled>Eliminar</button></footer></form>`);
  const inp = d.querySelector<HTMLInputElement>('#b-cod')!; const ok = d.querySelector<HTMLButtonElement>('[type=submit]')!;
  inp.addEventListener('input', () => { ok.disabled = inp.value.trim().toLowerCase() !== x.codigo; });
  d.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); if (ok.disabled) return; borrarDatos(x.id); guardar(getIntranets().filter((y) => y.id !== x.id), `${x.corto} fue eliminada.`); d.close(); });
}

function separar(x: Intranet): void {
  const archivo = `respaldo-${x.codigo}.json`;
  const d = dialogo(`<form method="dialog"><header><h2>Separar ${esc(x.corto)}</h2><button type="button" class="icon-btn" data-cerrar aria-label="Cerrar">${ico('close')}</button></header>
    <div class="pl-form"><p>Cuando te la compren, entregas una copia independiente con solo esta intranet. La plataforma y las demás no cambian.</p>
      <ol class="pl-pasos"><li><b>Descarga su respaldo.</b> Trae su marca y todos sus datos, sin los de otras intranets.<br><button type="button" class="btn btn-primary sm" data-bajar>${ico('download', 'ico-sm', '--ico-fill:#fff')}Descargar ${esc(archivo)}</button></li>
        <li><b>Crea el código separado</b> en la carpeta del proyecto:<code>npm run separar -- ${esc(archivo)} ../intranet-${esc(x.codigo)}</code></li>
        <li><b>Sube esa carpeta</b> a un repositorio nuevo y carga el respaldo desde su pantalla de ingreso.</li></ol>
      <p class="hint">El respaldo contiene datos personales. Compártelo solo con el comprador.</p>
      <label class="link-btn">Restaurar un respaldo en esta intranet<input type="file" accept="application/json,.json" class="sr-only" data-restaurar></label></div></form>`);
  d.querySelector('[data-bajar]')!.addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(exportar(x), null, 2)], { type: 'application/json' })); a.download = archivo;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  d.querySelector<HTMLInputElement>('[data-restaurar]')!.addEventListener('change', async (e) => {
    let r: unknown = null; try { r = JSON.parse(await (e.target as HTMLInputElement).files![0].text()); } catch { /* archivo inválido */ }
    if (!esRespaldo(r) || r.intranet.id !== x.id) { toast('Ese archivo no es un respaldo de esta intranet.'); return; }
    if (!window.confirm(`Los datos actuales de ${x.corto} se reemplazan por los del respaldo. ¿Continuar?`)) return;
    toast(importar(x.id, r) ? 'Respaldo restaurado.' : 'No hay espacio en este navegador. No se cambió nada.'); d.close();
  });
}

root.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]'); if (!b) return;
  if (b.dataset.act === 'nueva') { formulario(); return; }
  const l = getIntranets(); const x = l.find((y) => y.id === b.dataset.id); if (!x) return;
  if (b.dataset.act === 'abrir') { elegir(x.id); location.href = `index.html?i=${encodeURIComponent(x.codigo)}`; }
  else if (b.dataset.act === 'editar') formulario(x);
  else if (b.dataset.act === 'separar') separar(x);
  else if (b.dataset.act === 'estado') { const s = x.estado === 'activa'; x.estado = s ? 'suspendida' : 'activa'; guardar(l, s ? `${x.corto} quedó suspendida. Sus datos se conservan.` : `${x.corto} está activa otra vez.`); }
});
render();
