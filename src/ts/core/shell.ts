/* Estructura común de la intranet: menú lateral, barra superior y menú en celular. */
import { ES_PROFESOR, INTRANET, db, logoActual, moduloActivo } from './intranet';
import { ico } from './icons';
import { marcaDe } from './colegio';
import type { Marca } from './colegio';
import { cambiarCuenta, currentAccount, logout } from './session';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: string;
  count?: number;
  soon?: boolean;      // módulo todavía en diseño
}
export interface NavGroup {
  title: string;
  items: NavItem[];
  id?: string;         // con id, el grupo se puede plegar
}
export interface ShellUser { initials: string; name: string; role: string }
export interface ShellOptions {
  nav?: NavGroup[];
  user?: ShellUser;
  home?: string;
  page?: string;
  search?: string;
  topActions?: string;   // HTML extra en la barra superior (por ejemplo, el selector de sede)
}

export const NAV: NavGroup[] = [
  {
    title: '',
    items: [
      { id: 'inicio', label: 'Inicio', href: 'panel.html', icon: 'home' },
      { id: 'cursos', label: 'Mis cursos', href: 'cursos.html', icon: 'book' },
      { id: 'aula', label: 'Aula virtual', href: 'aula-virtual.html', icon: 'star' },
      { id: 'horario', label: 'Horario', href: 'horario.html', icon: 'clock' },
    ],
  },
  {
    title: 'Comunicación',
    items: [
      { id: 'agenda', label: 'Agenda', href: '#', icon: 'calendar' },
      { id: 'mensajes', label: 'Mensajes', href: '#', icon: 'chat', count: 3 },
      { id: 'comunicados', label: 'Comunicados', href: '#', icon: 'megaphone' },
    ],
  },
];

/** Con el diseño del profesor, "Mis cursos" y "Aula virtual" son una sola pantalla. */
const navProfesor = (): NavGroup[] => (document.documentElement.dataset.diseno === 'profesor' ? NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== 'cursos').map((i) => (i.id === 'aula' ? { ...i, icon: 'aula' as const } : i)) })) : NAV);

/** El profesor dueño de su intranet pasa de dar clases a administrarla (y al revés) desde el menú. */
export const NAV_AJUSTES: NavGroup = { title: 'Mi intranet', items: [{ id: 'cuenta-admin', label: 'Ajustes', href: 'admin.html', icon: 'gear' }] };
export const NAV_CLASES: NavGroup = { title: '', items: [{ id: 'cuenta-docente', label: 'Mis clases', href: 'panel.html', icon: 'arrow' }] };

/** Menú del estudiante (estudiante.html). */
export const NAV_ESTUDIANTE: NavGroup[] = [
  { title: '', items: [
    { id: 'inicio', label: 'Inicio', href: 'estudiante.html#inicio', icon: 'home' },
    ES_PROFESOR ? { id: 'aula', label: 'Aula virtual', href: 'curso.html', icon: 'aula' } : { id: 'cursos', label: 'Mis cursos', href: 'estudiante.html#cursos', icon: 'book' },
    { id: 'tareas', label: 'Tareas', href: 'estudiante.html#tareas', icon: 'tasks' },
    { id: 'notas', label: 'Calificaciones', href: 'estudiante.html#notas', icon: 'grade' },
    { id: 'horario', label: 'Horario', href: 'estudiante.html#horario', icon: 'clock' },
    { id: 'carne', label: 'Carné', href: 'estudiante.html#carne', icon: 'idcard' },
    { id: 'tramites', label: 'Trámites', href: 'estudiante.html#tramites', icon: 'file' },
  ].filter((x) => (x.id !== 'carne' || moduloActivo('carnes')) && (x.id !== 'tramites' || moduloActivo('tramites'))) },
  { title: 'Comunicación', items: [
    { id: 'comunicados', label: 'Comunicados', href: 'estudiante.html#comunicados', icon: 'megaphone', count: !ES_PROFESOR ? 2 : db.getItem('com-visto') ? 0 : 1 },
  ] },
];

/** Usuario de ejemplo hasta conectar el inicio de sesión real. */
export const USER: ShellUser = { initials: 'JR', name: 'Javier Rojas', role: 'Docente · Química' };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const OPEN_KEY = 'ef-menu-abierto';
function openGroups(): string[] { try { return JSON.parse(db.getItem(OPEN_KEY) ?? '[]') as string[]; } catch { return []; } }

function renderSidebar(el: HTMLElement, page: string, nav: NavGroup[], home: string, m: Marca | null): void {
  const open = openGroups();
  let h = `<a class="brand" href="${home}"><img src="${m?.logo ?? logoActual()}" alt=""><span><b>${m ? esc(m.nombre) : INTRANET.id === 'estrellas' ? 'Las Estrellas<br>del Futuro' : esc(INTRANET.corto)}</b><small>${m ? esc(m.detalle) : ES_PROFESOR ? esc(INTRANET.lugar) : 'Intranet 2026'}</small></span></a>`;
  h += '<nav class="nav-groups" aria-label="Menú principal">';
  for (const g of nav) {
    const hasCurrent = g.items.some((n) => n.id === page);
    const isOpen = !g.id || hasCurrent || open.includes(g.id);
    const label = g.title
      ? g.id
        ? `<button type="button" class="nav-label nav-toggle" data-group="${g.id}" aria-expanded="${isOpen}"><span>${g.title}</span>${ico('chevron', 'ico-sm')}</button>`
        : `<div class="nav-label">${g.title}</div>`
      : '';
    h += `<div class="nav-group${g.id ? ' foldable' : ''}">${label}<div class="nav"${isOpen ? '' : ' hidden'}>`;
    for (const n of g.items) {
      const current = n.id === page ? ' aria-current="page"' : '';
      const count = n.count ? `<span class="count" aria-label="${n.count} sin leer">${n.count}</span>` : '';
      const soon = n.soon ? '<span class="soon" title="En diseño">pronto</span>' : '';
      h += `<a href="${n.href}" data-nav="${n.id}"${current}>${ico(n.icon)}<span>${n.label}</span>${count}${soon}</a>`;
    }
    h += '</div></div>';
  }
  h += '</nav><div class="sidebar-foot nav">' +
    `<a href="#">${ico('user')}<span>Mi perfil</span></a>` +
    `<a href="index.html?salir=1" data-logout>${ico('logout')}<span>Cerrar sesión</span></a></div>`;
  el.innerHTML = h;
  el.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-group]');
    if (t) {
      const nav = t.nextElementSibling as HTMLElement;
      const show = nav.hidden;
      nav.hidden = !show;
      t.setAttribute('aria-expanded', String(show));
      const id = t.dataset.group!;
      const list = openGroups().filter((x) => x !== id);
      if (show) list.push(id);
      try { db.setItem(OPEN_KEY, JSON.stringify(list)); } catch { /* sin almacenamiento */ }
      return;
    }
    if ((e.target as HTMLElement).closest('[data-logout]')) logout();
    const cuenta = (e.target as HTMLElement).closest<HTMLElement>('[data-nav^="cuenta-"]');
    if (cuenta) cambiarCuenta(cuenta.dataset.nav!.slice(7));
  });
}

/** Marca la opción actual del menú (para páginas que cambian de sección sin recargar). */
export function markCurrent(id: string): void {
  document.querySelectorAll<HTMLElement>('#sidebar [data-nav]').forEach((a) => {
    const on = a.dataset.nav === id;
    if (on) {
      a.setAttribute('aria-current', 'page');
      const nav = a.closest<HTMLElement>('.nav');
      if (nav?.hidden) { nav.hidden = false; nav.previousElementSibling?.setAttribute('aria-expanded', 'true'); }
    } else a.removeAttribute('aria-current');
  });
  document.querySelector('.app')?.classList.remove('menu-open');
}

function renderTopbar(el: HTMLElement, user: ShellUser, search: string, extra?: string): void {
  el.innerHTML =
    `<button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Abrir menú" aria-controls="sidebar" aria-expanded="false">${ico('menu')}</button>` +
    `<label class="search">${ico('search', 'ico-sm')}<span class="sr-only">Buscar</span><input type="search" placeholder="${search}"></label>` +
    '<div class="topbar-actions">' +
    (extra ?? `<button class="btn btn-ghost hide-sm" type="button">IV Bimestre ${ico('chevron', 'ico-sm')}</button>`) +
    `<button class="icon-btn" type="button" aria-label="Mensajes, 3 sin leer">${ico('chat')}<span class="dot"></span></button>` +
    `<button class="icon-btn" type="button" aria-label="Notificaciones">${ico('bell')}</button>` +
    `<div class="user"><span class="avatar">${user.initials}</span><span class="who"><b>${user.name}</b><small>${user.role}</small></span></div>` +
    '</div>';
}

function wireMobileMenu(): void {
  const app = document.querySelector<HTMLElement>('.app');
  const btn = document.getElementById('menu-btn');
  const scrim = document.getElementById('scrim');
  const setMenu = (open: boolean) => {
    if (!app) return;
    app.classList.toggle('menu-open', open);
    btn?.setAttribute('aria-expanded', String(open));
  };
  btn?.addEventListener('click', () => setMenu(!app?.classList.contains('menu-open')));
  scrim?.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

function wireSmallBits(): void {
  // Filtros tipo píldora (estado visual)
  document.querySelectorAll<HTMLElement>('.filters').forEach((g) => {
    g.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('.filter');
      if (!b) return;
      g.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
  });
  // Ver contraseña en el login
  const eye = document.getElementById('ver-clave');
  eye?.addEventListener('click', () => {
    const input = document.getElementById('clave') as HTMLInputElement | null;
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });
}

export function mountShell(o: ShellOptions = {}): void {
  const page = o.page ?? document.body.dataset.page ?? '';
  const sb = document.getElementById('sidebar');
  const tb = document.getElementById('topbar');
  // En las páginas del docente se muestra quien inició sesión (si es docente)
  const acc = currentAccount();
  const student = acc?.role === 'estudiante' || acc?.role === 'apoderado';
  const user = o.user ?? (acc && (acc.role === 'docente' || student) ? { initials: acc.initials, name: acc.name, role: acc.title } : USER);
  if (sb) renderSidebar(sb, page, o.nav ?? (student ? NAV_ESTUDIANTE : ES_PROFESOR ? [...navProfesor(), NAV_AJUSTES] : NAV), o.home ?? (student ? 'estudiante.html' : 'panel.html'), marcaDe(acc));
  if (tb) renderTopbar(tb, user, o.search ?? 'Buscar estudiante, curso o tarea…', o.topActions);
  wireMobileMenu();
  wireSmallBits();
}
