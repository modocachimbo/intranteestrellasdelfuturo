/* Portada del curso en la intranet del profesor: una ilustración, la bienvenida a la vista y, debajo, lo esencial en dos columnas. */
import { ico } from '../core/icons';
import { esc } from './render';
import { texto } from './views/contenido';
import type { Activity, Adjunto, Course } from './types';

const atomo = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})" fill="none" stroke-width="3"><ellipse rx="${r}" ry="${r * 0.36}" stroke="var(--g-cielo)"/><ellipse rx="${r}" ry="${r * 0.36}" stroke="var(--g-lima)" transform="rotate(60)"/><ellipse rx="${r}" ry="${r * 0.36}" stroke="var(--g-uva)" transform="rotate(120)"/>
  <circle r="${r * 0.15}" fill="var(--g-oro)"/><circle cx="${r}" r="6" fill="var(--g-cielo)"/><circle r="6" fill="var(--g-lima)" transform="rotate(60) translate(${-r} 0)"/><circle r="6" fill="var(--g-uva)" transform="rotate(120) translate(${r} 0)"/></g>`;
const ficha = (x: number, y: number, n: number, s: string, c: string) => `<g transform="translate(${x} ${y})"><rect width="62" height="62" rx="8" fill="color-mix(in srgb, var(--g-${c}) 16%, var(--n-sup))" stroke="var(--g-${c})" stroke-width="2"/><text x="8" y="17" font-size="12" font-weight="800" fill="var(--n-texto-2)">${n}</text><text x="31" y="47" font-size="32" font-weight="900" text-anchor="middle" fill="var(--g-${c})">${s}</text></g>`;
const burbujas = (xs: [number, number, number][]) => xs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="2.500"/>`).join('');

/** Ilustración de Química. Cuando haya otros cursos, cada uno tendrá la suya. */
const QUIMICA = `<svg viewBox="0 0 560 320" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Matraz, tubo de ensayo, átomo y elementos químicos" font-family="Barlow Condensed, sans-serif">
  <g stroke="var(--n-borde-2)" stroke-width="3" fill="none" stroke-linejoin="round" opacity=".75"><path d="M40 62l30-17 30 17v35l-30 17-30-17z"/><path d="M100 97l30 17 30-17V62l-30-17-30 17"/><path d="M50 68v23M70 56l20 12M130 103l20-12M160 62l28-16M40 97l-28 16"/></g>
  ${ficha(26, 150, 1, 'H', 'cielo')}${ficha(94, 150, 8, 'O', 'rojo')}${ficha(26, 218, 11, 'Na', 'uva')}${ficha(94, 218, 17, 'Cl', 'lima')}
  ${atomo(446, 112, 84)}
  <g color="var(--g-lima)"><path d="M262 60h56M270 60v72l-62 118c-8 16 2 32 20 32h124c18 0 28-16 20-32l-62-118V60" fill="none" stroke="var(--n-texto)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M241 200c20-12 38 10 58 0s28-6 40 0l28 53c5 11-3 21-14 21H227c-11 0-19-10-14-21z" fill="var(--g-lima)" opacity=".9"/><path d="M246 238c-6 10-10 17-12 22" stroke="var(--n-texto)" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>${burbujas([[282, 172, 8], [300, 146, 5], [288, 112, 6], [304, 88, 4], [290, 32, 7], [308, 14, 4]])}</g>
  <g transform="rotate(14 470 250)"><path d="M446 206h48M452 206v70a18 18 0 0 0 36 0v-70" fill="none" stroke="var(--n-texto)" stroke-width="4.500" stroke-linecap="round"/><path d="M455 240h30v36a15 15 0 0 1-30 0z" fill="var(--g-naranja)"/></g>
</svg>`;

/** Página de bienvenida: la primera de la presentación. Se lee en la portada, así que no se repite en la lista. */
export const bienvenida = (acts: Activity[]): Activity | undefined => acts.find((a) => a.type === 'page' && !!a.body?.length);

export function portada(c: Course, acts: Activity[], est: boolean, imagen: Adjunto | undefined, lista: string): string {
  const b = bienvenida(acts);
  return `<section class="po-hero"><div class="po-txt"><p class="po-de">${esc(c.name)} ${esc(c.grade)} ${esc(c.section)} · ${c.year}</p><h2>${esc(b?.name ?? c.intro.title)}</h2>${b ? `<div class="reading">${texto(b.body ?? [])}</div>` : ''}
      ${est ? '' : `<div class="po-edita edit-only">${b ? `<button class="btn btn-ghost" type="button" data-edit-activity="${b.id}">${ico('edit', 'ico-sm')}Cambiar texto</button>` : ''}
        <label class="btn btn-ghost">${ico('foto', 'ico-sm')}Cambiar imagen<input class="sr-only" type="file" id="po-archivo" accept="image/png,image/jpeg,image/webp"></label>${imagen ? `<button class="btn btn-ghost" type="button" id="po-original">${ico('undo', 'ico-sm')}Volver a la ilustración</button>` : ''}</div>`}</div>
    <div class="po-img">${imagen ? `<img id="po-foto" alt="Imagen del curso ${esc(c.name)}">` : QUIMICA}</div></section>
    <div class="pa-semana po-cols" id="${c.intro.id}" data-semana="${c.intro.id}">${lista}</div>`;
}
