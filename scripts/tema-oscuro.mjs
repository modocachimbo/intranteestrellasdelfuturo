/* Tema oscuro. Lee el CSS ya compilado y agrega al final de cada archivo los mismos selectores con los
   colores del tema (los --n-* de src/scss/_oscuro.scss). Así una pantalla nueva sale en oscuro sin
   escribir sus colores dos veces. Lo que se imprime en hoja blanca no se toca.
   Uso: lo ejecuta `npm run build:css`. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'assets/css';
const RAIZ = ':root[data-tema=oscuro]';
const MARCA = '/*tema-oscuro*/';
/** Hojas para imprimir y archivos de los estudiantes: siempre sobre papel blanco. */
const PAPEL = /\.(ficha-doc|fd-|carne|cn-|cr-|doc-hoja|hoja|paper|pdf-page|pg-)|\.pl-/;

// ---------- Color ----------
const VAR_FONDO = { 'azul-950': 'alto', 'azul-900': 'alto', 'azul-800': 'alto', 'azul-700': 'principal-2', 'azul-600': 'principal', 'azul-500': 'principal-2', 'azul-200': 'borde-2', 'azul-100': 'alto', 'azul-50': 'sup-2',
  'amarillo-500': 'acento', 'amarillo-400': 'acento', 'amarillo-200': 'acento-borde', 'amarillo-100': 'acento-suave', 'amarillo-900': 'acento',
  fondo: 'sup-2', superficie: 'sup', borde: 'borde', 'borde-suave': 'borde', tinta: 'texto', 'tinta-2': 'texto-2', 'tinta-3': 'texto-3',
  'exito-100': 'exito-suave', 'exito-700': 'exito', 'alerta-100': 'acento-suave', 'alerta-700': 'acento', 'peligro-100': 'peligro-suave', 'peligro-700': 'peligro' };
const VAR_TEXTO = { ...VAR_FONDO, 'azul-950': 'texto', 'azul-900': 'texto', 'azul-800': 'principal', 'azul-700': 'principal', 'azul-500': 'principal', 'azul-200': 'texto-3', 'azul-100': 'texto-2', 'azul-50': 'texto', 'amarillo-900': 'acento' };
const VAR_BORDE = { ...VAR_FONDO, 'azul-900': 'principal', 'azul-100': 'borde' };
const CLAROS = new Set(['principal', 'principal-2', 'acento']);   // fondos que piden texto oscuro

function hsl(h) {
  const [r, g, b] = h.map((v) => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const t = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: t * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, d };
}
const rgb = (x) => (x.length < 6 ? [...x.slice(0, 3)].map((c) => parseInt(c + c, 16)) : [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)));
function tono(c) {
  const { h, d } = hsl(c);
  if (d < 0.05 || (h > 200 && h < 262)) return 'neutro';
  return h < 20 || h > 345 ? 'peligro' : h < 70 ? 'acento' : h < 185 ? 'exito' : 'morado';
}
/** Nombre del color del tema que reemplaza a un color fijo, o null si se queda igual. */
function fijo(c, rol) {
  const { l, d } = hsl(c), t = tono(c);
  if (rol === 'texto') {
    if (l > 0.93) return null;
    if (t === 'neutro') return l > 0.7 ? 'texto-2' : d > 0.45 ? 'principal' : l > 0.5 ? 'texto-3' : 'texto';
    return t;
  }
  if (rol === 'borde') return t === 'neutro' ? (l > 0.6 ? 'borde' : d > 0.45 ? 'principal' : 'borde-2') : l > 0.6 ? `${t}-borde` : t;
  if (l > 0.985) return 'sup';
  if (t === 'neutro') return l > 0.8 ? 'sup-2' : l > 0.6 ? 'borde-2' : d > 0.45 ? 'principal' : 'alto';
  return l > 0.8 ? `${t}-suave` : null;
}
function valor(v, rol) {
  const mapa = rol === 'texto' ? VAR_TEXTO : rol === 'borde' ? VAR_BORDE : VAR_FONDO;
  const n = (k) => `var(--n-${k})`;
  return v
    .replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)|var\(--([a-z]+(?:-\d+)?(?:-suave)?)\)|var\(--curso[^)]*\)|#([0-9a-f]{3,8})\b|rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)|hsla\(0,\s*0%,\s*100%,\s*([\d.]+)\)|\b(white|black)\b/gi, (m, va, hx, r, g, b, a, blanco, nom) => {
      if (/^url/i.test(m)) return m;
      if (/^var\(--curso/.test(m)) return rol === 'texto' ? `color-mix(in srgb,${m} 45%,#fff)` : m;
      if (va) return mapa[va] ? n(mapa[va]) : m;
      if (blanco) { r = g = b = 255; a = blanco; }   // así escribe sass el blanco transparente
      if (r !== undefined) {
        if (rol !== 'texto' && Math.min(+r, +g, +b) > 235 && +a > 0.4) return `color-mix(in srgb,var(--n-fondo) ${Math.round(+a * 100)}%,transparent)`;
        return m;
      }
      const c = nom ? (/white/i.test(nom) ? [255, 255, 255] : [0, 0, 0]) : rgb(hx);
      const k = fijo(c, rol);
      return k ? n(k) : m;
    });
}

// ---------- CSS ----------
function* reglas(css) {
  let i = 0;
  while (i < css.length) {
    let j = i, q = '';
    for (; j < css.length; j++) { const c = css[j]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{' || c === ';') break; }
    const cab = css.slice(i, j).trim();
    if (j >= css.length) return;
    if (css[j] === ';') { i = j + 1; continue; }
    let k = j + 1, n = 1; q = '';
    for (; k < css.length && n; k++) { const c = css[k]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') n++; else if (c === '}') n--; }
    yield { cab, cuerpo: css.slice(j + 1, k - 1) };
    i = k;
  }
}
/** Separa por un carácter que no esté dentro de paréntesis ni comillas. */
function partir(s, sep) {
  const r = []; let n = 0, q = '', a = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') n++; else if (c === ')') n--; else if (c === sep && !n) { r.push(s.slice(a, i)); a = i + 1; } }
  return [...r, s.slice(a)];
}
const ROL = (p) => (/^(color|fill|stroke|caret-color|text-decoration-color)$/.test(p) ? 'texto' : /^background(-color|-image)?$/.test(p) ? 'fondo' : /^(border|outline)(-(top|right|bottom|left))?(-color)?$/.test(p) ? 'borde' : null);

function oscurecer(cuerpo) {
  const out = []; let fondo = '';
  for (const d of partir(cuerpo, ';')) {
    const c = d.indexOf(':'); if (c < 0) continue;
    const p = d.slice(0, c).trim(), v = d.slice(c + 1).trim(), rol = ROL(p);
    if (p === 'box-shadow') { out.push([p, v.replace(/rgba\((\d+),\s*(\d+),\s*(\d+),/g, 'rgba(0,0,0,').replace(/var\((--(?:azul|amarillo|borde|superficie|fondo)[^)]*)\)|#[0-9a-f]{3,6}\b/gi, (m) => valor(m, 'borde'))]); continue; }
    if (!rol) continue;
    const nv = valor(v, rol);
    if (rol === 'fondo') fondo = nv;
    out.push([p, nv]);
  }
  // Texto oscuro sobre los fondos claros del tema (lima y dorado)
  const sobre = /^var\(--n-([a-z0-9-]+)\)/.exec(fondo)?.[1];
  if (sobre && CLAROS.has(sobre)) { const t = out.find(([p]) => p === 'color'); if (t) t[1] = 'var(--n-sobre)'; else out.push(['color', 'var(--n-sobre)']); }
  return out.map(([p, v]) => `${p}:${v}`).join(';');
}
/** Colores del papel tal cual, para que ganen a las reglas generales del tema (títulos, enlaces…). */
const igual = (cuerpo) => partir(cuerpo, ';').filter((d) => ROL(d.slice(0, d.indexOf(':')).trim())).join(';');
function convertir(css) {
  let r = '';
  for (const { cab, cuerpo } of reglas(css)) {
    if (/^@media/.test(cab)) { if (!/print/.test(cab)) { const x = convertir(cuerpo); if (x) r += `${cab}{${x}}`; } continue; }
    if (cab.startsWith('@') || /^:root|data-tema|data-diseno/.test(cab)) continue;
    const todos = partir(cab, ',').map((s) => s.trim()).filter((s) => s !== 'html');
    for (const [sel, x] of [[todos.filter((s) => !PAPEL.test(s)), oscurecer(cuerpo)], [todos.filter((s) => PAPEL.test(s)), igual(cuerpo)]])
      if (sel.length && x) r += `${sel.map((s) => `${RAIZ} ${s}`).join(',')}{${x}}`;
  }
  return r;
}

for (const f of readdirSync(DIR).filter((x) => x.endsWith('.css') && x !== 'plataforma.css' && x !== 'oscuro.css')) {
  const ruta = join(DIR, f), css = readFileSync(ruta, 'utf8').split(MARCA)[0].trimEnd();
  writeFileSync(ruta, `${css}\n${MARCA}@media screen{${convertir(css)}}\n`);
}
