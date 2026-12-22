/* Varias intranets en una sola app.
   - Cada intranet (colegio, instituto, profesor…) tiene su marca, sus módulos y SUS datos por separado.
   - Se reconoce por el dominio propio, por ?i=codigo o por la última que se eligió en este equipo.
   - `db` reemplaza a localStorage en todo el sistema: guarda cada dato dentro de su intranet.
   Al conectar el servidor, `db` pasa a ser la base de datos propia de cada intranet. */
import { FIJA } from './fija';
import { INTRANETS_BASE } from './intranets-base';

export type TipoIntranet = 'institucion' | 'profesor';
export interface Intranet {
  id: string;                    // no cambia nunca: separa los datos
  codigo: string;                // iniciales: van delante del DNI en el usuario (LEF12345678)
  tipo: TipoIntranet;
  nombre: string; corto: string; lugar: string;
  logo: string;                  // ruta o data URL; vacío = iniciales
  color: string; acento: string;
  tema?: 'claro' | 'oscuro';     // sin definir = claro
  dominios: string[];
  modulos: string[] | null;      // null = todos
  estado: 'activa' | 'suspendida';
  datos: 'ejemplo' | 'vacio';    // con datos de ejemplo o en blanco
  admin: { dni: string; nombres: string; apellidos: string };
  creado: string;
}
export interface Respaldo { formato: 'intranet-respaldo'; version: 1; exportado: string; intranet: Intranet; datos: Record<string, string> }

const LISTA = 'plataforma-intranets';
const ACTUAL = 'plataforma-actual';
const leer = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const storage = (n: 'localStorage' | 'sessionStorage'): Storage | null => { try { return window[n]; } catch { return null; } };
const LS = storage('localStorage'), SS = storage('sessionStorage');

// ---------- Lista de intranets ----------
/** La intranet del profesor nació morada; si nadie cambió sus colores, toma los de Modo Cachimbo. */
const alDia = (x: Intranet): Intranet => {
  const b = x.id === 'profesor' && !x.tema && x.color.toUpperCase() === '#6D28D9' ? INTRANETS_BASE.find((y) => y.id === x.id) : undefined;
  return b ? { ...x, color: b.color, acento: b.acento, tema: b.tema } : x;
};
export function getIntranets(): Intranet[] {
  if (FIJA) return [FIJA];
  try {
    const x = JSON.parse((LS && leer(LS, LISTA)) ?? 'null') as Intranet[] | null;
    if (Array.isArray(x)) return x.map(alDia);
  } catch { /* dato dañado: se usan las de ejemplo */ }
  return JSON.parse(JSON.stringify(INTRANETS_BASE)) as Intranet[];
}
export function saveIntranets(l: Intranet[]): boolean { try { LS!.setItem(LISTA, JSON.stringify(l)); return true; } catch { return false; } }

export const normCodigo = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
/** Iniciales sugeridas a partir del nombre: "Colegio San Martín" → "csm". */
export const inicialesDe = (nombre: string) => normCodigo(nombre).split('-').filter((w) => w && !['de', 'del', 'la', 'las', 'los', 'el', 'y'].includes(w)).map((w) => w[0]).join('').replace(/[^a-z]/g, '').slice(0, 6);
export const INICIALES = /^[a-z]{2,6}$/;
/** Usuario completo de una persona en esta intranet: iniciales + DNI. */
export const usuarioDe = (dni: string) => `${INTRANET.codigo.toUpperCase()}${dni}`;
/** Separa lo que se escribió como usuario. Acepta LEF12345678, lef-12345678 y también 12345678LEF. */
export function leerUsuario(raw: string): { x?: Intranet; iniciales: string; dni: string } {
  const s = raw.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s._]+/g, '');
  const m = /^([a-z]+)-?(.*)$/.exec(s), f = m ? null : /^(\d{8,12})-?([a-z]+)$/.exec(s);
  const iniciales = m?.[1] ?? f?.[2] ?? '';
  const x = iniciales ? getIntranets().find((y) => y.codigo === iniciales) : undefined;
  return { x, iniciales, dni: (x ? m?.[2] ?? f![1] : s).replace(/-/g, '').toUpperCase() };
}
export const normDominio = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/:?#].*$/, '').replace(/^www\./, '');
export const buscarPorCodigo = (codigo: string) => getIntranets().find((x) => x.codigo === normCodigo(codigo));

// ---------- ¿Cuál es la intranet de esta página? ----------
export type Origen = 'fija' | 'dominio' | 'codigo' | 'recordada' | 'ninguna';
function resolver(): { x: Intranet | null; origen: Origen } {
  if (FIJA) return { x: FIJA, origen: 'fija' };
  const lista = getIntranets();
  const host = normDominio(location.hostname);
  const porDominio = lista.find((i) => i.dominios.includes(host));
  if (porDominio) return { x: porDominio, origen: 'dominio' };   // en su dominio propio nunca se ve otra
  const q = new URLSearchParams(location.search).get('i');
  if (q === '') { olvidar(); return { x: null, origen: 'ninguna' }; }   // Entrar a otra intranet
  if (q !== null) {
    const x = lista.find((i) => i.codigo === normCodigo(q)) ?? null;
    if (x) elegir(x.id);
    return { x, origen: x ? 'codigo' : 'ninguna' };
  }
  // La pestaña manda; si es nueva, se usa la última de este equipo
  const id = (SS && leer(SS, ACTUAL)) ?? (LS && leer(LS, ACTUAL));
  const x = lista.find((i) => i.id === id) ?? null;
  if (x && SS) { try { SS.setItem(ACTUAL, x.id); } catch { /* sin almacenamiento */ } }
  return { x, origen: x ? 'recordada' : 'ninguna' };
}
export function elegir(id: string): void { for (const s of [SS, LS]) { try { s?.setItem(ACTUAL, id); } catch { /* sin almacenamiento */ } } }
export function olvidar(): void { for (const s of [SS, LS]) { try { s?.removeItem(ACTUAL); } catch { /* sin almacenamiento */ } } }

const hallada = resolver();
export const ORIGEN = hallada.origen;
export let ELEGIDA = !!hallada.x;
/** Intranet actual. Sin elegir (solo en el ingreso y en enlaces antiguos), se usa la primera. */
export let INTRANET: Intranet = hallada.x ?? getIntranets().find((x) => x.id === 'estrellas') ?? getIntranets()[0] ?? INTRANETS_BASE[0];
export let ES_PROFESOR = INTRANET.tipo === 'profesor';
export let VACIA = INTRANET.datos === 'vacio';
export const moduloActivo = (id: string) => !INTRANET.modulos || INTRANET.modulos.includes(id);

// ---------- Datos separados por intranet ----------
/** Las Estrellas conserva sus claves de siempre; las demás llevan su propio prefijo. */
export const prefijo = (id: string) => (FIJA || id === 'estrellas' ? '' : `intranet/${id}/`);
let PRE = prefijo(INTRANET.id);
/** Cambia de intranet sin recargar. Solo para el ingreso, mientras se escribe el usuario. */
export function activar(x: Intranet): void { INTRANET = x; ELEGIDA = true; ES_PROFESOR = x.tipo === 'profesor'; VACIA = x.datos === 'vacio'; PRE = prefijo(x.id); }
export const claveDb = (k: string) => PRE + k;
export const db = {
  getItem: (k: string): string | null => localStorage.getItem(PRE + k),
  setItem: (k: string, v: string): void => localStorage.setItem(PRE + k, v),
  removeItem: (k: string): void => localStorage.removeItem(PRE + k),
};
/** Claves propias de una intranet (sin su prefijo). */
export function clavesDe(id: string): string[] {
  const p = prefijo(id);
  return Object.keys(localStorage).filter((k) => k.startsWith(`${p}ef-`)).map((k) => k.slice(p.length));
}
export function exportar(x: Intranet): Respaldo {
  const datos: Record<string, string> = {};
  // La sesión abierta y los intentos fallidos no son parte de la intranet
  for (const k of clavesDe(x.id)) if (k !== 'ef-sesion' && k !== 'ef-intentos') datos[k] = localStorage.getItem(prefijo(x.id) + k)!;
  return { formato: 'intranet-respaldo', version: 1, exportado: new Date().toISOString(), intranet: x, datos };
}
/** Reemplaza los datos de una intranet con los de un respaldo. Si no caben, deja todo como estaba. */
export function importar(id: string, r: Respaldo): boolean {
  const p = prefijo(id);
  const antes = Object.fromEntries(clavesDe(id).map((k) => [k, localStorage.getItem(p + k)!]));
  const poner = (d: Record<string, string>) => { borrarDatos(id); for (const [k, v] of Object.entries(d)) if (k.startsWith('ef-')) localStorage.setItem(p + k, v); };
  try { poner(r.datos); return true; } catch { poner(antes); return false; }
}
export function borrarDatos(id: string): void { const p = prefijo(id); for (const k of clavesDe(id)) localStorage.removeItem(p + k); }
export const esRespaldo = (x: unknown): x is Respaldo => {
  const r = x as Respaldo | null;
  return !!r && r.formato === 'intranet-respaldo' && r.version === 1 && !!r.intranet?.id && !!r.datos && typeof r.datos === 'object' && Object.values(r.datos).every((v) => typeof v === 'string');
};

/** En una copia separada: ¿falta cargar los datos de la institución? */
export const FIJA_SIN_DATOS = () => ORIGEN === 'fija' && !clavesDe(INTRANET.id).length;

// ---------- Enlaces ----------
/** Enlace público a una página de esta intranet (con su código, salvo en su dominio propio). */
export function enlace(pagina = '', params: Record<string, string> = {}): string {
  const u = new URL(pagina || './', location.href.replace(/[?#].*$/, ''));
  if (ORIGEN !== 'fija' && ORIGEN !== 'dominio') u.searchParams.set('i', INTRANET.codigo);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.href;
}

// ---------- Marca ----------
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const hex = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const mezclar = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t) as RGB); };
const luz = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const esColor = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
/** Color principal que siempre se lee con texto blanco encima. */
export function legible(c: string): string { let x = c; for (let i = 0; i < 20 && contraste(x, '#ffffff') < 4.5; i++) x = mezclar(x, '#000000', 0.08); return x; }
/** Lo mismo para el tema oscuro: se aclara hasta leerse sobre el fondo y con texto oscuro encima. */
export function brillante(c: string): string { let x = c; for (let i = 0; i < 20 && contraste(x, '#19142E') < 5.5; i++) x = mezclar(x, '#ffffff', 0.1); return x; }

/** Variables de color del sistema a partir de los dos colores de la intranet. */
export function variables(x: Pick<Intranet, 'id' | 'color' | 'acento' | 'tema'>): Record<string, string> {
  if (x.tema === 'oscuro') {   // los --azul/--amarillo se conservan para lo que va en hoja blanca
    const p = brillante(esColor(x.color) ? x.color : '#C6E000');
    return { ...variables({ ...x, tema: 'claro' }), '--n-principal': p, '--n-principal-2': mezclar(p, '#000000', 0.06), '--n-acento': brillante(esColor(x.acento) ? x.acento : '#FFC800') };
  }
  if (x.color.toUpperCase() === '#1E4FC4' && x.acento.toUpperCase() === '#FFD43B') return {};   // paleta original
  const c = legible(esColor(x.color) ? x.color : '#1E4FC4'), a = esColor(x.acento) ? x.acento : '#FFD43B';
  return {
    '--azul-950': mezclar(c, '#000000', 0.72), '--azul-900': mezclar(c, '#000000', 0.58), '--azul-800': mezclar(c, '#000000', 0.34), '--azul-700': mezclar(c, '#000000', 0.16),
    '--azul-600': c, '--azul-500': mezclar(c, '#ffffff', 0.16), '--azul-200': mezclar(c, '#ffffff', 0.74), '--azul-100': mezclar(c, '#ffffff', 0.89), '--azul-50': mezclar(c, '#ffffff', 0.95),
    '--amarillo-500': mezclar(a, '#000000', 0.1), '--amarillo-400': a, '--amarillo-200': mezclar(a, '#ffffff', 0.45), '--amarillo-100': mezclar(a, '#ffffff', 0.8), '--amarillo-900': mezclar(a, '#000000', 0.66),
  };
}
/** Pone en la página el tema y el diseño de la intranet. El profesor con fondo oscuro tiene un diseño propio. */
export const DISENO_PROFESOR = (x: Pick<Intranet, 'tipo' | 'tema'>) => x.tipo === 'profesor' && x.tema === 'oscuro';
export function vestir(x: Intranet | undefined): void {
  const d = document.documentElement.dataset;
  if (x?.tema === 'oscuro') d.tema = 'oscuro'; else delete d.tema;
  if (!x || !DISENO_PROFESOR(x)) { delete d.diseno; return; }
  d.diseno = 'profesor';
  if (document.getElementById('letras-profesor')) return;
  document.head.insertAdjacentHTML('beforeend', '<link id="letras-profesor" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;1,700;1,800;1,900&family=Nunito:wght@500;600;700;800;900&display=swap">');
}
const xml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Logo de la intranet; si no tiene, un escudo con sus iniciales. */
export function logoDe(x: Pick<Intranet, 'logo' | 'corto' | 'color' | 'acento' | 'tema'>): string {
  if (x.logo) return x.logo;
  const ini = x.corto.replace(/^(prof\.?|colegio|instituto|academia|i\.?e\.?p?\.?)\s+/i, '').replace(/\b(de|del|la|las|los|el|y)\b/gi, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase() || 'I';
  const oscuro = x.tema === 'oscuro', base = esColor(x.color) ? x.color : '#1E4FC4';
  const c = oscuro ? '#151127' : legible(base), borde = oscuro ? brillante(base) : '#fff', letra = borde;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M100 8l78 26v62c0 46-32 80-78 96-46-16-78-50-78-96V34z" fill="${c}" stroke="${borde}" stroke-width="8" stroke-linejoin="round"/><path d="M52 138h96" stroke="${esColor(x.acento) ? x.acento : '#FFD43B'}" stroke-width="8" stroke-linecap="round"/><text x="100" y="120" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="700" font-size="${ini.length > 1 ? 68 : 84}" fill="${letra}">${xml(ini)}</text></svg>`)}`;
}
/** Logo que se muestra: el que subió la institución en su panel o, si no, el de la plataforma. */
export function logoActual(): string {
  try { const l = (JSON.parse(db.getItem('ef-institucion') ?? 'null') as { datos?: { logo?: string } } | null)?.datos?.logo; if (l) return l; } catch { /* sin datos */ }
  return logoDe(INTRANET);
}
/** Logo de la plataforma para esta intranet (para usar cuando la institución no subió otro). */
export const LOGO = logoDe(INTRANET);
export const correoEjemplo = () => `${INTRANET.id === 'estrellas' ? 'estrellasdelfuturo' : INTRANET.codigo}.edu.pe`;
