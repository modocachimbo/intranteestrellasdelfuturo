/* Dibujos listos para poner en la pizarra. Se guardan solo por su nombre. */
// Los colores vienen de la hoja: claros sobre el fondo oscuro y oscuros al imprimir
const R = 'var(--pz-r)', A = 'var(--pz-a)', V = 'var(--pz-v)', N = 'var(--pz-n)', F = 'var(--pz-f)';
const t = (x: number, y: number, s: string, c = N, f = 20, ancla = 'middle') => `<text x="${x}" y="${y}" fill="${c}" font-size="${f}" text-anchor="${ancla}">${s}</text>`;
const sup = (s: string) => `<tspan dy="-7" font-size="14">${s}</tspan>`;
const caja = (x: number, y: number, w: number, h: number, c = N) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${F}" stroke="${c}" stroke-width="2"/>`;
/** Línea recta o quebrada con punta al final. */
function flecha(d: string, c = R): string {
  const q = (d.match(/-?[\d.]+/g) ?? []).map(Number), [x0, y0, x, y] = q.slice(-4), l = Math.hypot(x - x0, y - y0), ux = (x - x0) / l, uy = (y - y0) / l, bx = x - ux * 12, by = y - uy * 12;
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M${x} ${y}L${(bx - uy * 5).toFixed(1)} ${(by + ux * 5).toFixed(1)}L${(bx + uy * 5).toFixed(1)} ${(by - ux * 5).toFixed(1)}z" fill="${c}"/>`;
}
const svg = (w: number, h: number, dentro: string, nombre: string) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${nombre}">${dentro}</svg>`;

/** Resorte entre dos quarks (gluones). */
function gluon(x1: number, y1: number, x2: number, y2: number): string {
  const n = 9, dx = (x2 - x1) / n, dy = (y2 - y1) / n, l = Math.hypot(dx, dy), px = (-dy / l) * 6, py = (dx / l) * 6;
  let d = `M${x1} ${y1}`;
  for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1; d += ` Q${(x1 + dx * (i + 0.5) + px * s).toFixed(1)} ${(y1 + dy * (i + 0.5) + py * s).toFixed(1)} ${(x1 + dx * (i + 1)).toFixed(1)} ${(y1 + dy * (i + 1)).toFixed(1)}`; }
  return `<path d="${d}" fill="none" stroke="${V}" stroke-width="2.4"/>`;
}
const quark = (x: number, y: number, s: 'U' | 'D') => `<circle cx="${x}" cy="${y}" r="21" fill="${F}" stroke="${N}" stroke-width="2"/>${t(x, y + 8, s, A, 23)}`;
/** Un nucleón: arriba dos quarks y abajo uno (protón), o al revés (neutrón). */
function nucleon(x: number, proton: boolean): string {
  const c = 122, p: [number, number, 'U' | 'D'][] = proton ? [[x - 33, c - 24, 'U'], [x + 33, c - 24, 'U'], [x, c + 38, 'D']] : [[x, c - 38, 'U'], [x - 33, c + 24, 'D'], [x + 33, c + 24, 'D']];
  const g = (i: number, j: number) => gluon(p[i][0], p[i][1], p[j][0], p[j][1]);
  const carga = p.map(([a, b, s]) => t(a === x ? x + 78 : a < x ? x - 98 : x + 98, a === x ? b + (proton ? 22 : -14) : b - 2, s === 'U' ? '+2/3' : '−1/3', N, 18)).join('');
  return `${caja(x - 62, 2, 124, 32)}${t(x, 26, proton ? `PROTÓN (p${sup('+')}<tspan dy="7">)</tspan>` : 'NEUTRÓN (n)', V, 20)}
    <circle cx="${x}" cy="${c}" r="76" fill="none" stroke="${N}" stroke-width="2"/>${g(0, 1)}${g(1, 2)}${g(2, 0)}${p.map(([a, b, s]) => quark(a, b, s)).join('')}${carga}
    ${caja(x - 84, 210, 168, 34)}${t(x, 233, proton ? `+2/3 +2/3 −1/3 = <tspan fill="${R}">+1</tspan>` : `+2/3 −1/3 −1/3 = <tspan fill="${R}">0</tspan>`, A, 19)}`;
}
const bola = (x: number, y: number, s: string, c: string, r = 17) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${F}" stroke="${N}" stroke-width="2"/>${s ? t(x, y + 8, s, c, 24) : ''}`;

export const DIBUJOS: Record<string, [string, string]> = {
  atomo: ['Átomo', svg(480, 190, `<circle cx="110" cy="95" r="86" fill="none" stroke="${N}" stroke-width="2" stroke-dasharray="5 5"/><circle cx="110" cy="95" r="55" fill="none" stroke="${N}" stroke-width="2" stroke-dasharray="5 5"/>
    ${bola(100, 86, '', R, 12)}${bola(121, 88, '', R, 12)}${bola(103, 106, '', R, 12)}${bola(121, 107, '', R, 12)}${t(100, 92, '+', R, 18)}${t(121, 113, '+', R, 18)}
    ${bola(110, 40, '−', A, 12)}${bola(180, 145, '−', A, 12)}${bola(26, 75, '−', A, 12)}
    ${flecha('M250 95 L142 97')}${t(258, 92, 'NÚCLEO', R, 21, 'start')}${t(258, 113, 'protones y neutrones', N, 18, 'start')}
    ${flecha('M250 35 L176 45', A)}${t(258, 32, 'ZONA EXTRANUCLEAR', A, 21, 'start')}${t(258, 53, 'electrones', N, 18, 'start')}`, 'Partes del átomo')],
  nucleones: ['Protón y neutrón', svg(480, 248, nucleon(120, true) + nucleon(360, false), 'Quarks del protón y del neutrón')],
  nuclido: ['Notación de un núclido', svg(480, 172, `${t(52, 42, 'A', V, 34)}${t(52, 142, 'Z', V, 34)}${t(110, 134, 'E', V, 136)}${t(166, 142, 'n', V, 30)}
    ${flecha('M70 30 L212 30')}${t(222, 28, 'NÚMERO DE MASA', A, 21, 'start')}${t(222, 47, '(nucleones)', N, 17, 'start')}
    ${flecha('M150 78 L212 78', N)}${t(222, 85, 'SÍMBOLO DEL ELEMENTO', N, 21, 'start')}
    ${flecha('M180 133 L212 120')}${t(222, 124, 'NÚMERO DE NEUTRONES', A, 21, 'start')}
    ${flecha('M60 150 L90 162 L212 162')}${t(222, 168, 'NÚMERO ATÓMICO', A, 21, 'start')}`, 'Notación de un núclido')],
  iones: ['Iones', svg(480, 250, `<path d="M240 34 V46 M110 78 L130 46 H350 L370 78" fill="none" stroke="${N}" stroke-width="2"/>${caja(190, 2, 100, 32)}${t(240, 26, 'IONES', V, 21)}
    ${t(100, 40, `PIERDE e${sup('−')}`, N, 19)}${t(380, 40, `GANA e${sup('−')}`, N, 19)}${caja(60, 78, 100, 30)}${t(110, 101, 'CATIÓN', A, 20)}${caja(320, 78, 100, 30)}${t(370, 101, 'ANIÓN', A, 20)}
    ${t(72, 136, '40', A, 20)}${t(72, 160, '20', A, 20)}${t(108, 156, 'Ca', A, 40)}${t(147, 134, '2+', R, 21)}${t(334, 136, '35', A, 20)}${t(334, 160, '17', A, 20)}${t(367, 156, 'Cl', A, 40)}${t(400, 134, '1−', R, 21)}
    ${caja(182, 126, 116, 32)}${t(240, 149, `#e${sup('−')}<tspan dy="7"> = Z − (q)</tspan>`, A, 19)}
    ${t(110, 188, `#p${sup('+')}<tspan dy="7"> = 20</tspan>`, V, 20)}${t(110, 210, `#e${sup('−')}<tspan dy="7"> = 18</tspan>`, V, 20)}${t(370, 188, `#p${sup('+')}<tspan dy="7"> = 17</tspan>`, V, 20)}${t(370, 210, `#e${sup('−')}<tspan dy="7"> = 18</tspan>`, V, 20)}
    <path d="M110 218 V230 H370 V218" fill="none" stroke="${N}" stroke-width="2"/><rect x="150" y="218" width="180" height="26" fill="${F}"/>${t(240, 238, 'ISOELECTRÓNICOS', R, 20)}`, 'Catión y anión')],
  metodo: ['Método científico', svg(480, 176, ['Observar', 'Preguntar', 'Hipótesis', 'Experimentar', 'Concluir'].map((s, i) => { const x = [80, 240, 400, 320, 150][i], y = [26, 26, 26, 126, 126][i]; return `${caja(x - 70, y - 20, 140, 40, i % 2 ? V : A)}${t(x, y + 7, `${i + 1}. ${s}`, i % 2 ? V : A, 21)}`; }).join('') + flecha('M150 26 L164 26') + flecha('M310 26 L324 26') + flecha('M400 48 L345 98') + flecha('M250 126 L226 126'), 'Pasos del método científico')],
  matraz: ['Matraz', svg(480, 170, `<path d="M215 12 H265 M224 12 V62 L172 146 Q166 158 180 158 H300 Q314 158 308 146 L256 62 V12" fill="none" stroke="${N}" stroke-width="3"/><path d="M200 106 L176 146 Q172 154 181 154 H299 Q308 154 304 146 L280 106 Q260 116 240 106 T200 106Z" fill="${A}" fill-opacity=".35"/><circle cx="222" cy="130" r="6" fill="${F}"/><circle cx="252" cy="138" r="8" fill="${F}"/><circle cx="244" cy="90" r="5" fill="none" stroke="${A}" stroke-width="2"/>`, 'Matraz de Erlenmeyer')],
};
