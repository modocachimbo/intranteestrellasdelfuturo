/* Iconos de la intranet del profesor, dibujados con el estilo de Modo Cachimbo: figura sólida con degradado,
   borde del mismo tono y brillo. Mismos nombres que en icons.ts, en una cuadrícula de 48.
   Sobre el botón rojo de eliminar se vuelven de un solo color con --ic-c (figura), --ic-b (borde), --ic-d (detalle) y --ic-g (brillo). */

type Tono = 'lima' | 'oro' | 'cielo' | 'uva' | 'rojo' | 'verde' | 'nube' | 'naranja';
/** [arriba, medio, abajo, borde] */
const TONOS: Record<Tono, [string, string, string, string]> = {
  lima: ['#EAFF5C', '#C6E000', '#86A300', '#4A5F00'], oro: ['#FFE98A', '#FFC800', '#E08A00', '#7A4600'],
  cielo: ['#A6ECFF', '#33BDF5', '#1177C9', '#0A3F75'], uva: ['#DCC2FF', '#A66BFF', '#6A2FD6', '#371285'],
  rojo: ['#FFB0B8', '#FF5A6E', '#C81E42', '#6E0A22'], verde: ['#A8F7C0', '#35D07A', '#12904C', '#064D27'],
  nube: ['#FFFFFF', '#E6E0F7', '#B3A8D6', '#4B3F78'], naranja: ['#FFD0A0', '#FF9038', '#D95400', '#7A2C00'],
};
const OSCURO = '#1B1236';

const c = (t: Tono, s: string, borde = 2.6) => `<g style="fill:var(--ic-c,url(#pf-${t}));stroke:var(--ic-b,${TONOS[t][3]})" stroke-width="${borde}" stroke-linejoin="round">${s}</g>`;
const relleno = (color: string) => (s: string) => `<g style="fill:var(--ic-d,${color})">${s}</g>`;
const w = relleno('#fff'), k = relleno(OSCURO);
/** Trazo de detalle, y trazo suelto con borde (asas, brazos). */
const l = (s: string, ancho = 3, color = '#fff') => `<g fill="none" style="stroke:var(--ic-d,${color})" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
const vara = (t: Tono, s: string, ancho = 5) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g style="stroke:var(--ic-b,${TONOS[t][3]})" stroke-width="${ancho + 4}">${s}</g><g style="stroke:var(--ic-c,${TONOS[t][1]})" stroke-width="${ancho}">${s}</g></g>`;
const g = (s: string) => `<g style="fill:#fff;opacity:var(--ic-g,.45)">${s}</g>`;
/** Mandos pequeños (cerrar, flecha, más): trazo grueso del color del texto. */
const t = (s: string, ancho = 5) => `<g fill="none" stroke="currentColor" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;

const polar = (n: number, f: (i: number) => number, giro = -90) => Array.from({ length: n }, (_, i) => {
  const a = ((giro + (360 / n) * i) * Math.PI) / 180, r = f(i); return `${(24 + r * Math.cos(a)).toFixed(1)} ${(24 + r * Math.sin(a)).toFixed(1)}`;
}).join('L');
const estrella = (cx: number, cy: number, R: number) => `<path d="M${polar(10, (i) => (i % 2 ? R * 0.48 : R))}Z" transform="translate(${cx - 24} ${cy - 24})"/>`;
const engranaje = `<path d="M${polar(32, (i) => (i % 4 < 2 ? 20 : 14.5), -96)}Z"/>`;

const HOJA = '<path d="M10 6a3 3 0 0 1 3-3h15l11 11v28a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"/>';
const DOBLEZ = '<path d="M28 3l11 11H31a3 3 0 0 1-3-3z"/>';
const PORTAPAPELES = '<rect x="7" y="7" width="34" height="38" rx="5"/>';
const LAPIZ = '<path d="M33 5a4 4 0 0 1 5.600 0l4.400 4.400a4 4 0 0 1 0 5.600L17 41 5 43.500 7.500 31z"/>';
const BANDEJA = c('uva', '<path d="M4 29h9l3 5h16l3-5h9v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/>');
const CIRCULO = '<circle cx="24" cy="24" r="20"/>';
const BRILLO_C = g('<path d="M9 21A15.500 15.500 0 0 1 23 8.500c2 0 2 2.500 0 2.800A13 13 0 0 0 12 22c-.5 2-3 1.500-3-1z"/>');
const VISTO = '<path d="M15 25l6.500 6.500L34 18"/>';

export const ICONOS_PROFESOR: Record<string, string> = {
  home: c('naranja', '<path d="M31 6h6v10h-6z"/>') + c('oro', '<path d="M9 22v19a3 3 0 0 0 3 3h24a3 3 0 0 0 3-3V22L24 9z"/>') + c('rojo', '<path d="M24 3 3 21a3 3 0 0 0 4 4.500L24 11.500 41 25.500a3 3 0 0 0 4-4.500z"/>') + c('uva', '<path d="M19 44V32a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v12z"/>') + g('<path d="M22 7 9 18.500l2 1L24 9z"/>'),
  book: c('nube', '<path d="M11 34h30v9H11a4.500 4.500 0 0 1 0-9z"/>') + c('cielo', '<path d="M12 4h29v31H12a5 5 0 0 0-5 4V9a5 5 0 0 1 5-5z"/>') + w('<rect x="18" y="11" width="16" height="9" rx="2"/>') + g('<rect x="10" y="7" width="3" height="24" rx="1.500"/>'),
  star: c('oro', estrella(24, 25.500, 22)) + g('<path d="M22 9l-4.500 10-10 1.500c5 1 9.500 1 12 0z"/>'),
  grade: c('naranja', PORTAPAPELES) + w('<rect x="12" y="13" width="24" height="27" rx="2"/>') + c('nube', '<path d="M17 4h14v8H17z"/>') + c('oro', estrella(24, 27.500, 11), 2),
  check: c('verde', '<rect x="4" y="4" width="40" height="40" rx="10"/>') + g('<path d="M8 20v-6a6 6 0 0 1 6-6h20c3 0 3 3 0 3H17a6 6 0 0 0-6 6v3c0 2.500-3 2.500-3 0z"/>') + l(VISTO, 5.500),
  checkc: c('verde', CIRCULO) + BRILLO_C + l(VISTO, 5.500),
  clock: c('uva', CIRCULO) + w('<circle cx="24" cy="24" r="13.500"/>') + l('<path d="M24 16v8.500l5.500 3.500"/>', 3.600, OSCURO) + BRILLO_C,
  timer: c('naranja', '<path d="M19 2h10v7H19zM38 9l5 5-4 4-5-5z"/>') + c('naranja', '<circle cx="24" cy="27" r="18"/>') + w('<circle cx="24" cy="27" r="11.500"/>') + l('<path d="M24 20v7.500l4.500 2.500"/>', 3.400, OSCURO),
  calendar: c('nube', '<rect x="4" y="8" width="40" height="36" rx="6"/>') + c('rojo', '<path d="M4 20v-6a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v6z"/>') + vara('oro', '<path d="M15 5v6M33 5v6"/>', 3.500) + `<g fill="#6A2FD6">${[13, 24, 35].map((x) => `<rect x="${x - 3}" y="24" width="6" height="6" rx="1.500" style="fill:var(--ic-d,#6A2FD6)"/>`).join('')}<rect x="10" y="34" width="6" height="6" rx="1.500" style="fill:var(--ic-d,#6A2FD6)"/><rect x="21" y="34" width="6" height="6" rx="1.500" style="fill:var(--ic-d,#86A300)"/></g>`,
  chat: c('uva', '<path d="M19 4h20a6 6 0 0 1 6 6v12a6 6 0 0 1-3 5v7l-7-6H19a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z"/>') + c('lima', '<path d="M9 15h18a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H16l-8 7v-7a6 6 0 0 1-5-6V21a6 6 0 0 1 6-6z"/>') + k('<circle cx="11" cy="26" r="2.400"/><circle cx="18" cy="26" r="2.400"/><circle cx="25" cy="26" r="2.400"/>'),
  megaphone: c('naranja', '<path d="M12 29l4 14a2 2 0 0 0 2 1.500h4a2 2 0 0 0 2-2.500L20.500 29z"/>') + c('rojo', '<path d="M34 5v32L18 31H9a6 6 0 0 1-6-6v-6a6 6 0 0 1 6-6h9z"/>') + c('nube', '<rect x="31" y="3" width="6" height="36" rx="3"/>') + l('<path d="M42 15c3 3.500 3 9 0 12.500"/>', 3.600, '#FFC800') + g('<path d="M9 16h9l11-4.500v3L19 19H8c-2 0-1.500-3 1-3z"/>'),
  user: c('cielo', '<path d="M5 44c0-11 8-17 19-17s19 6 19 17z"/>') + c('oro', '<circle cx="24" cy="15" r="11"/>') + g('<path d="M16 14a8 8 0 0 1 7-7.500c2 0 2 2.300 0 2.700A6 6 0 0 0 18.500 14c-.5 1.500-2.500 1.500-2.500 0z"/>'),
  users: c('uva', '<path d="M22 40c0-9 4-15 11-15s13 5 13 15z"/><circle cx="33" cy="15" r="8"/>') + c('cielo', '<path d="M2 44c0-10 6-16 15.500-16S33 34 33 44z"/>') + c('oro', '<circle cx="17.500" cy="18" r="9.500"/>'),
  logout: c('uva', '<path d="M6 7a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z"/>') + k('<path d="M22 9h12v30H22a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z"/>') + c('rojo', '<path d="M34 13l12 11-12 11v-6.500H23v-9h11z"/>'),
  search: vara('oro', '<path d="M32 32l10 10"/>', 6) + c('uva', '<circle cx="20" cy="20" r="16"/>') + `<circle cx="20" cy="20" r="10" style="fill:var(--ic-d,#CFF3FF)"/>` + g('<path d="M13 19a7 7 0 0 1 6-6.500c2 0 2 2.500 0 3a4 4 0 0 0-3 3.500c-.5 1.500-3 1.500-3 0z"/>'),
  bell: c('naranja', '<circle cx="24" cy="40" r="5"/>') + c('oro', '<path d="M24 3a3.500 3.500 0 0 1 3.500 3.500V8A13.500 13.500 0 0 1 38 21v9l4.500 6a2 2 0 0 1-1.600 3.200H7.100A2 2 0 0 1 5.500 36l4.500-6v-9A13.500 13.500 0 0 1 20.500 8V6.500A3.500 3.500 0 0 1 24 3z"/>') + g('<path d="M14 28v-7a10 10 0 0 1 6-9c2-.7 2.500 1.500 1 2.300A8 8 0 0 0 17 21v7c0 2-3 2-3 0z"/>'),
  edit: c('oro', LAPIZ) + c('rojo', '<path d="M33 5a4 4 0 0 1 5.600 0L43 9.400a4 4 0 0 1 0 5.600l-4 4L29 9z"/>') + k('<path d="M6.500 36l5.500 5.500-7 1.500z"/>'),
  trash: c('rojo', '<path d="M9 14h30l-2.500 28a4 4 0 0 1-4 3.500h-17a4 4 0 0 1-4-3.500z"/>') + c('rojo', '<path d="M18 3h12l2 5h9a2 2 0 0 1 2 2v5H5v-5a2 2 0 0 1 2-2h9z"/>') + l('<path d="M18 22l1 15M30 22l-1 15M24 22v15"/>', 3),
  download: BANDEJA + c('cielo', '<path d="M19 3h10v13h8L24 31 11 16h8z"/>'),
  upload: BANDEJA + c('lima', '<path d="M19 30h10V17h8L24 3 11 17h8z"/>'),
  print: c('nube', '<path d="M12 3h24v15H12z"/>') + c('uva', '<rect x="3" y="15" width="42" height="21" rx="5"/>') + c('nube', '<path d="M12 28h24v17H12z"/>') + l('<path d="M18 34h12M18 39.500h8"/>', 2.800, '#6A2FD6') + `<circle cx="38" cy="22" r="2.300" style="fill:var(--ic-d,#C6E000)"/>`,
  save: c('uva', '<path d="M8 4h26l10 10v26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"/>') + c('nube', '<path d="M14 4h18v12H14z"/>') + w('<rect x="11" y="25" width="26" height="19" rx="2"/>') + l('<path d="M17 32h14M17 38h9"/>', 2.800, '#6A2FD6') + k('<rect x="25" y="6.500" width="4" height="7" rx="1"/>'),
  eye: c('nube', '<path d="M2 24S9 9 24 9s22 15 22 15-7 15-22 15S2 24 2 24z"/>') + c('cielo', '<circle cx="24" cy="24" r="10"/>') + `<circle cx="24" cy="24" r="4.800" style="fill:var(--ic-b,${OSCURO})"/>` + g('<circle cx="28" cy="20" r="2.500"/>'),
  eyeoff: c('nube', '<path d="M2 24S9 9 24 9s22 15 22 15-7 15-22 15S2 24 2 24z"/>') + c('cielo', '<circle cx="24" cy="24" r="10"/>') + vara('rojo', '<path d="M7 41 41 7"/>', 4),
  flask: c('nube', '<path d="M17 3h14v5h-2v11l13 21a4 4 0 0 1-3.500 5.500h-29A4 4 0 0 1 6 40l13-21V8h-2z"/>') + `<path d="M15.500 29h17l6.500 11a2 2 0 0 1-1.500 3h-27A2 2 0 0 1 9 40z" style="fill:var(--ic-d,#9CC400)"/>` + w('<circle cx="20" cy="36" r="2.600"/><circle cx="28" cy="33" r="1.900"/><circle cx="29" cy="39.500" r="2"/>'),
  lab: `<g fill="none" stroke-width="3.400" style="stroke:var(--ic-c,#33BDF5)"><ellipse cx="24" cy="24" rx="21" ry="8.500"/><ellipse cx="24" cy="24" rx="21" ry="8.500" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="21" ry="8.500" transform="rotate(120 24 24)"/></g>` + c('oro', '<circle cx="24" cy="24" r="6"/>', 2) + c('lima', '<circle cx="45" cy="24" r="2.800"/><circle cx="13.500" cy="5.800" r="2.800"/><circle cx="13.500" cy="42.200" r="2.800"/>', 1.500),
  grid: c('lima', '<rect x="4" y="4" width="18" height="18" rx="5"/>') + c('cielo', '<rect x="26" y="4" width="18" height="18" rx="5"/>') + c('uva', '<rect x="4" y="26" width="18" height="18" rx="5"/>') + c('oro', '<rect x="26" y="26" width="18" height="18" rx="5"/>'),
  timeline: l('<path d="M10 10v28"/>', 4, '#6A5E9A') + c('lima', '<circle cx="10" cy="9" r="6"/><rect x="21" y="5" width="24" height="8" rx="4"/>') + c('cielo', '<circle cx="10" cy="24" r="6"/><rect x="21" y="20" width="18" height="8" rx="4"/>') + c('oro', '<circle cx="10" cy="39" r="6"/><rect x="21" y="35" width="24" height="8" rx="4"/>'),
  video: c('rojo', '<path d="M31 21l11-7a2 2 0 0 1 3 1.700v16.600a2 2 0 0 1-3 1.700l-11-7z"/>') + c('rojo', '<rect x="3" y="10" width="31" height="28" rx="7"/>') + w('<path d="M14 17.500v13a1.500 1.500 0 0 0 2.300 1.300l10-6.500a1.500 1.500 0 0 0 0-2.600l-10-6.500a1.500 1.500 0 0 0-2.300 1.300z"/>'),
  tasks: c('nube', PORTAPAPELES) + c('uva', '<path d="M17 3h14v9H17z"/>') + c('verde', '<rect x="12" y="17" width="9" height="9" rx="2.500"/>', 1.800) + c('oro', '<rect x="12" y="30" width="9" height="9" rx="2.500"/>', 1.800) + l('<path d="M26 21.500h9M26 34.500h9"/>', 3.600, '#6A2FD6') + l('<path d="M14.300 21.500l1.700 1.700 3-3.200"/>', 1.800),
  exam: c('nube', HOJA) + c('cielo', DOBLEZ) + l('<path d="M16 20h13"/>', 3, '#6A2FD6') + l('<path d="M16 32l5.500 5.500L33 26"/>', 5, '#12904C'),
  file: c('nube', HOJA) + c('cielo', DOBLEZ) + l('<path d="M17 22h15M17 29h15M17 36h9"/>', 3.200, '#1177C9'),
  page: c('nube', '<rect x="6" y="3" width="36" height="42" rx="5"/>') + c('cielo', '<path d="M6 15V8a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v7z"/>') + l('<path d="M14 24h20M14 31h20M14 38h12"/>', 3.200, '#6A2FD6'),
  folder: c('naranja', '<path d="M3 11a4 4 0 0 1 4-4h11l5 6h18a4 4 0 0 1 4 4v8H3z"/>') + c('oro', '<path d="M3 19h42v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/>') + g('<rect x="7" y="22.500" width="26" height="3" rx="1.500"/>'),
  cake: c('nube', '<rect x="21" y="10" width="6" height="13" rx="2"/>') + c('naranja', '<path d="M24 1.500c4 4.500 4 8.500 0 9.500-4-1-4-5 0-9.500z"/>', 1.800) + c('rojo', '<rect x="5" y="26" width="38" height="18" rx="4"/>') + c('nube', '<path d="M5 27a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v3c0 4-6 4-6.500 0-.5 5-6 5-6.500 0-.5 4-6 4-6.500 0-.5 5-6 5-6.500 0-.5 4-6 4-6.500 0C11 34 5 34 5 30z"/>'),
  school: c('nube', '<rect x="5" y="22" width="38" height="22" rx="2"/>') + c('rojo', '<path d="M24 9 3 20a2 2 0 0 0 1 4h40a2 2 0 0 0 1-4z"/>') + c('lima', '<path d="M24 1h11l-3 3.500 3 3.500H24z"/>', 1.800) + l('<path d="M24 1.500v9"/>', 2.600, '#B3A8D6') + c('uva', '<path d="M19 44V34a5 5 0 0 1 10 0v10z"/>') + c('oro', '<circle cx="24" cy="17.500" r="3"/>', 1.500) + c('cielo', '<rect x="9" y="29" width="6" height="7" rx="1.500"/><rect x="33" y="29" width="6" height="7" rx="1.500"/>', 1.800),
  pin: c('rojo', '<path d="M24 46S7 32 7 19a17 17 0 0 1 34 0c0 13-17 27-17 27z"/>') + w('<circle cx="24" cy="19" r="7"/>') + g('<path d="M11 19A13 13 0 0 1 22 6.500c2 0 2 2.500 0 2.800A10 10 0 0 0 14 19c-.5 1.500-3 1.500-3 0z"/>'),
  inicial: c('oro', '<rect x="15" y="3" width="19" height="19" rx="4"/>') + c('rojo', '<rect x="4" y="25" width="19" height="19" rx="4"/>') + c('cielo', '<rect x="25" y="25" width="19" height="19" rx="4"/>') + w(`${estrella(24.500, 12.800, 6.500)}<circle cx="13.500" cy="34.500" r="4.500"/><path d="M34.500 29l5.500 10H29z"/>`),
  primaria: c('rojo', '<path d="M16 9a8 8 0 0 1 16 0v4H16z"/>') + c('cielo', '<path d="M8 22a13 13 0 0 1 13-13h6a13 13 0 0 1 13 13v19a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z"/>') + c('oro', '<rect x="14" y="28" width="20" height="12" rx="3"/>') + l('<path d="M18 19h12"/>', 3.600),
  secundaria: c('uva', '<path d="M11 24v11c0 4 6 8 13 8s13-4 13-8V24z"/>') + c('uva', '<path d="M24 7 2 18l22 11 22-11z"/>') + l('<path d="M42 20v12"/>', 3.400, '#FFC800') + c('oro', '<circle cx="42" cy="35" r="3.500"/>', 1.800) + g('<path d="M23 10.500 10 17l3 .5L25 12z"/>'),
  link: vara('cielo', '<path d="M21 28a8 8 0 0 0 11.300 0l6-6A8 8 0 0 0 27 10.700l-2.500 2.500"/>', 5) + vara('lima', '<path d="M27 20a8 8 0 0 0-11.300 0l-6 6A8 8 0 0 0 21 37.300l2.500-2.500"/>', 5),
  survey: c('lima', '<rect x="4" y="25" width="11" height="19" rx="3"/>') + c('oro', '<rect x="18.500" y="14" width="11" height="30" rx="3"/>') + c('uva', '<rect x="33" y="4" width="11" height="40" rx="3"/>'),
  chart: c('cielo', '<rect x="4" y="22" width="11" height="22" rx="3"/>') + c('lima', '<rect x="18.500" y="5" width="11" height="39" rx="3"/>') + c('oro', '<rect x="33" y="14" width="11" height="30" rx="3"/>'),
  puzzle: c('uva', '<path d="M6 17h9.500a5.500 5.500 0 1 1 9 0H34v9.500a5.500 5.500 0 1 1 0 9V45H6z"/>') + g('<rect x="9.500" y="20.500" width="10" height="3" rx="1.500"/>'),
  lock: vara('nube', '<path d="M15 22v-7a9 9 0 0 1 18 0v7"/>', 4.500) + c('oro', '<rect x="6" y="20" width="36" height="25" rx="6"/>') + k('<circle cx="24" cy="30.500" r="4"/><path d="M22 32h4l1 7h-6z"/>') + g('<rect x="10" y="23.500" width="22" height="3" rx="1.500"/>'),
  key: vara('oro', '<path d="M21 27 41 7M34 14l5.500 5.500M28 20l4 4"/>', 5) + c('oro', '<circle cx="15" cy="33" r="11"/>') + k('<circle cx="13.500" cy="34.500" r="4"/>'),
  shield: c('cielo', '<path d="M24 2.500 42 9v14c0 11-7.500 19-18 22.500C13.500 42 6 34 6 23V9z"/>') + g('<path d="M10 12l13-5v3.500L13.500 14v9c0 2.500-3.500 2.500-3.500 0z"/>') + l(VISTO, 5.500),
  copy: c('uva', '<rect x="4" y="4" width="28" height="30" rx="5"/>') + c('nube', '<rect x="15" y="14" width="29" height="30" rx="5"/>') + l('<path d="M22 24h15M22 32h10"/>', 3.200, '#6A2FD6'),
  sliders: l('<path d="M5 13h38M5 35h38"/>', 5, '#6A5E9A') + c('lima', '<circle cx="17" cy="13" r="7.500"/>') + c('oro', '<circle cx="31" cy="35" r="7.500"/>'),
  gear: c('nube', engranaje) + c('uva', '<circle cx="24" cy="24" r="7"/>'),
  cash: c('verde', '<rect x="2.500" y="10" width="43" height="28" rx="5"/>') + w('<circle cx="24" cy="24" r="8"/><circle cx="9.500" cy="24" r="2.400"/><circle cx="38.500" cy="24" r="2.400"/>') + l('<path d="M24 19.500v9"/>', 3, '#12904C'),
  dice: c('rojo', '<rect x="4" y="4" width="40" height="40" rx="10"/>') + w('<circle cx="15" cy="15" r="3.600"/><circle cx="33" cy="15" r="3.600"/><circle cx="24" cy="24" r="3.600"/><circle cx="15" cy="33" r="3.600"/><circle cx="33" cy="33" r="3.600"/>'),
  heart: c('rojo', '<path d="M24 44S3 32 3 17.500A11.500 11.500 0 0 1 24 11a11.500 11.500 0 0 1 21 6.500C45 32 24 44 24 44z"/>') + l('<path d="M10 25h7l3-6 5 12 3-6h10"/>', 3.200),
  bus: k('<rect x="10" y="38" width="7" height="8" rx="2.500"/><rect x="31" y="38" width="7" height="8" rx="2.500"/>') + c('oro', '<rect x="5" y="4" width="38" height="37" rx="7"/>') + c('cielo', '<rect x="10" y="11" width="28" height="14" rx="3"/>') + w('<circle cx="13" cy="33" r="3"/><circle cx="35" cy="33" r="3"/>'),
  briefcase: vara('naranja', '<path d="M17 13V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4"/>', 3.500) + c('naranja', '<rect x="3" y="13" width="42" height="30" rx="5"/>') + l('<path d="M4.500 27h39"/>', 2.600, '#7A2C00') + c('oro', '<rect x="20" y="23" width="8" height="9" rx="2"/>', 1.800),
  idcard: c('nube', '<rect x="2.500" y="8" width="43" height="33" rx="6"/>') + c('uva', '<path d="M2.500 16v-2a6 6 0 0 1 6-6h31a6 6 0 0 1 6 6v2z"/>') + c('oro', '<circle cx="15" cy="25" r="4"/>', 1.600) + c('cielo', '<path d="M8 37c0-4 3-6.500 7-6.500s7 2.500 7 6.500z"/>', 1.600) + l('<path d="M28 25h11M28 32h8"/>', 3.200, '#6A2FD6'),
  qr: c('nube', '<rect x="3" y="3" width="42" height="42" rx="6"/>') + k('<path d="M9 9h12v12H9zM27 9h12v12H27zM9 27h12v12H9zM27 27h5v5h-5zM34 34h5v5h-5zM34 27h5v4h-5zM27 35h4v4h-4z"/>') + w('<path d="M12.500 12.500h5v5h-5zM30.500 12.500h5v5h-5zM12.500 30.500h5v5h-5z"/>'),
  pen: c('cielo', LAPIZ) + c('nube', '<path d="M7.500 31 17 41 5 43.500z"/>', 2) + l('<path d="M29 13l6.500 6.500"/>', 2.800),
  stylus: c('uva', LAPIZ) + c('nube', '<path d="M7.500 31 17 41 5 43.500z"/>', 2) + l('<path d="M7 6c4-3 6 3 10 0"/>', 3.600, '#C6E000'),
  marker: c('lima', '<path d="M29 5a4 4 0 0 1 5.500-.5l8 7a4 4 0 0 1 .5 5.500L27 35 13 23z"/>') + c('nube', '<path d="M13 23l14 12-6 3-6-1-4-5z"/>', 2) + l('<path d="M6 44h28"/>', 4.500, '#C6E000'),
  eraser: c('rojo', '<path d="M6 27a4 4 0 0 0 0 5.700l8.500 8.500H24l5-5L14.500 21z"/>') + c('cielo', '<path d="M14 19.500 29 5a4 4 0 0 1 5.700 0l8.300 8.300a4 4 0 0 1 0 5.700L28.500 34z"/>') + l('<path d="M27 43h15"/>', 3.600, '#B3A8D6'),
  hand: c('oro', '<path d="M15 25V11a3.200 3.200 0 0 1 6.400 0v-3a3.200 3.200 0 0 1 6.400 0v3a3.200 3.200 0 0 1 6.400 0v5a3.200 3.200 0 0 1 6.300 0v14c0 9-6 15-14 15-6 0-9-2-12-6L7 29.500c-2.500-4 2-7 5-4.500z"/>') + l('<path d="M21.400 12v10M27.800 12v10M34.200 15v8"/>', 2.200, '#7A4600'),
  text: c('uva', '<rect x="4" y="4" width="40" height="40" rx="9"/>') + l('<path d="M15 16h18M24 16v18"/>', 5),
  plus: t('<path d="M24 9v30M9 24h30"/>', 6), close: t('<path d="M12 12l24 24M36 12 12 36"/>', 6), chevron: t('<path d="M12 18l12 12 12-12"/>', 6), menu: t('<path d="M8 13h32M8 24h32M8 35h20"/>', 5.500),
  arrow: t('<path d="M9 24h28M26 12l12 12-12 12"/>', 6), undo: t('<path d="M18 13l-9 9 9 9M10 22h18a10 10 0 0 1 0 20h-6"/>'), redo: t('<path d="M30 13l9 9-9 9M38 22H20a10 10 0 0 0 0 20h6"/>'),
  expand: t('<path d="M8 18V8h10M40 18V8H30M8 30v10h10M40 30v10H30"/>'), swap: t('<path d="M14 7l-8 8 8 8M7 15h25M34 25l8 8-8 8M41 33H16"/>'),
  dots: '<g fill="currentColor"><circle cx="10" cy="24" r="4"/><circle cx="24" cy="24" r="4"/><circle cx="38" cy="24" r="4"/></g>',
  drag: `<g fill="currentColor">${[10, 24, 38].map((y) => `<circle cx="17" cy="${y}" r="3.400"/><circle cx="31" cy="${y}" r="3.400"/>`).join('')}</g>`,
};

/** Degradados del juego, para el sprite de la página. */
export const DEGRADADOS = Object.entries(TONOS).map(([n, [a, m, b]]) => `<linearGradient id="pf-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${m}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
