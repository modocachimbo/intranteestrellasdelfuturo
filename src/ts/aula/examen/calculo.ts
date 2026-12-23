/* Números, fórmulas y ecuaciones: lo que hace falta para corregir solo en Física y Química. */
const ARRIBA = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻', ABAJO = '₀₁₂₃₄₅₆₇₈₉₊₋', NORMAL = '0123456789+-';
const bajar = (s: string) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (c) => NORMAL[ARRIBA.indexOf(c)]).replace(/[₀-₉₊₋]/g, (c) => NORMAL[ABAJO.indexOf(c)]);
export const aIndice = (s: string, sub: boolean) => [...s].map((c) => { const i = NORMAL.indexOf(c); return i < 0 ? c : (sub ? ABAJO : ARRIBA)[i]; }).join('');

/** Lee un número como lo escriba el estudiante: 9,8 · 9.8 · 3/4 · 6,02×10^23 · 6.02·10²³ · 6.02e23. */
export function numero(s: string): number {
  let t = s.trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/, (_, e: string) => `10^${bajar(e)}`);
  if (/,/.test(t) && /\./.test(t)) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else t = t.replace(',', '.');
  t = t.replace(/^([+-]?)10\^/, '$11x10^').replace(/[x×*·]10\^?\(?([+-]?\d+)\)?$/i, 'e$1');
  const f = /^([+-]?[\d.]+)\/([\d.]+)$/.exec(t);
  return f ? Number(f[1]) / Number(f[2]) : t ? Number(t) : NaN;
}
/** Dentro del margen (en %). Sin margen, se perdona solo el redondeo de la computadora. */
export const cerca = (a: number, b: number, margen = 0) => Math.abs(a - b) <= Math.max(Math.abs(b) * margen / 100, Math.abs(b) * 1e-9, 1e-12) * (1 + 1e-9);
/** 0.05 → "0,05"; los muy grandes o pequeños, en notación científica. */
export function escribir(n: number, cifras = 4): string {
  if (!isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a && (a >= 1e6 || a < 1e-3)) { const [m, e] = n.toExponential(cifras - 1).split('e'); return `${String(Number(m)).replace('.', ',')} × 10${aIndice(String(Number(e)), false)}`; }
  return String(Number(n.toPrecision(Math.max(cifras, Math.ceil(Math.log10(a + 1)))))).replace('.', ',');
}

/** Calcula una fórmula como "m * a" o "sqrt(2*g*h)". Los ángulos van en grados. NaN si no se entiende. */
export function calcular(formula: string, vars: Record<string, number>): number {
  const s = bajar(formula.replace(/[²³]/g, (c) => `^${c}`)).replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/(\d),(\d)/g, '$1.$2');
  const ts = s.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[A-Za-zÁ-ÿΑ-ω][\wÁ-ÿ]*|[-+*/^()]/g) ?? [];
  if (ts.join('') !== s.replace(/\s+/g, '')) return NaN;
  let i = 0;
  const g = Math.PI / 180, F: Record<string, (x: number) => number> = { sqrt: Math.sqrt, raiz: Math.sqrt, sin: (x) => Math.sin(x * g), sen: (x) => Math.sin(x * g), cos: (x) => Math.cos(x * g), tan: (x) => Math.tan(x * g), log: Math.log10, ln: Math.log, abs: Math.abs };
  const suma = (): number => { let v = prod(); while (ts[i] === '+' || ts[i] === '-') v = ts[i++] === '+' ? v + prod() : v - prod(); return v; };
  const prod = (): number => { let v = signo(); while (ts[i] === '*' || ts[i] === '/') v = ts[i++] === '*' ? v * signo() : v / signo(); return v; };
  const signo = (): number => (ts[i] === '-' ? (i++, -signo()) : pot());
  const pot = (): number => { const v = atomo(); return ts[i] === '^' ? (i++, v ** signo()) : v; };
  const atomo = (): number => {
    const t = ts[i++];
    if (t === '(') { const v = suma(); return ts[i++] === ')' ? v : NaN; }
    if (t === undefined) return NaN;
    if (/^\d/.test(t)) return Number(t);
    if (Object.prototype.hasOwnProperty.call(vars, t)) return vars[t];
    if (Object.prototype.hasOwnProperty.call(F, t) && ts[i] === '(') return F[t](atomo());
    return t === 'pi' ? Math.PI : NaN;
  };
  const v = suma();
  return i === ts.length ? v : NaN;
}

/** Fórmulas iguales aunque se escriban con o sin subíndices. Las mayúsculas sí cuentan: Co no es CO. */
export const formula = (s: string) => bajar(s).replace(/[\s_^{}·.*]/g, '').replace(/[−–]/g, '-');
/** H2SO4 → H₂SO₄ y SO4^2- → SO₄²⁻, para mostrarla bien. */
export const bonita = (s: string) => s.replace(/\^\{?([\d+-]+)\}?/g, (_, x: string) => aIndice(x, false)).replace(/([A-Za-z)\]])(\d+)/g, (_, a: string, n: string) => a + aIndice(n, true));

export interface Termino { k: number; f: string }
/** "2 H2 + O2 -> 2 H2O" en reactivos y productos con su coeficiente, o null si no se entiende. */
export function ecuacion(s: string): [Termino[], Termino[]] | null {
  const lados = s.split(/<?[-=]+>|→|⇌|=/);
  if (lados.length !== 2) return null;
  const partes = (l: string) => l.split(/\s+\+\s+/).flatMap((x) => x.replace(/([\w)\]₀-₉])\+(?=[\dA-Z([])/g, '$1\n').split('\n'));
  const r = lados.map((l) => partes(l).map((x) => { const m = /^\s*(\d*)\s*([A-Z(\[].*?)\s*$/.exec(x); return m ? { k: Number(m[1] || 1), f: m[2] } : null; }));
  return r.flat().some((x) => !x) ? null : (r as [Termino[], Termino[]]);
}
/** Átomos de cada elemento, para avisar si la ecuación no está balanceada. */
export function atomos(f: string): Record<string, number> {
  const pila: Record<string, number>[] = [{}], s = bajar(f).replace(/\((?:s|l|g|ac|aq)\)/g, '').replace(/\^\{?[\d+-]+\}?|[+-]$/g, '');
  for (const m of s.matchAll(/([A-Z][a-z]?)(\d*)|([(\[])|([)\]])(\d*)/g)) {
    if (m[1]) pila[pila.length - 1][m[1]] = (pila[pila.length - 1][m[1]] ?? 0) + Number(m[2] || 1);
    else if (m[3]) pila.push({});
    else if (pila.length > 1) { const x = pila.pop()!, d = pila[pila.length - 1]; for (const e in x) d[e] = (d[e] ?? 0) + x[e] * Number(m[5] || 1); }
  }
  return pila[0];
}
export function balanceada(e: [Termino[], Termino[]]): boolean {
  const [a, b] = e.map((l) => l.reduce<Record<string, number>>((t, x) => { const y = atomos(x.f); for (const k in y) t[k] = (t[k] ?? 0) + y[k] * x.k; return t; }, {}));
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => a[k] === b[k]);
}
