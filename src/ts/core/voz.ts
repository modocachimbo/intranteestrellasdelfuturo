/* En la intranet de un profesor, cada "sede" es uno de los colegios donde enseña. Los datos son los mismos;
   aquí solo cambia cómo se nombran en pantalla, con su artículo y su género. */
import { ES_PROFESOR } from './intranet';

const FRASES: [RegExp, string][] = [
  [/Todas las sedes/g, 'Todos los colegios'], [/todas las sedes/g, 'todos los colegios'],
  [/Ej\. Sede Barranca/g, 'Ej. Colegio San Martín'], [/Director\(a\) de sede/g, 'Director(a)'],
  [/Ya existe una sede llamada/g, 'Ya existe un colegio llamado'],
  [/Sede (actualizad|cread|eliminad)a/g, 'Colegio $1o'], [/Nueva sede/g, 'Nuevo colegio'],
  [/(\b[Uu]n)a sede\b/g, '$1 colegio'], [/\bde la sede\b/g, 'del colegio'], [/\bla sede\b/g, 'el colegio'], [/\bLa sede\b/g, 'El colegio'],
  [/\b([Ee]st)a sede\b/g, '$1e colegio'], [/falta sede/g, 'falta colegio'],
  [/\bSedes\b/g, 'Colegios'], [/\bsedes\b/g, 'colegios'], [/\bsede\b/g, 'colegio'], [/\bSede(?=$|,| \(|:)/g, 'Colegio'],
];
/** Texto suelto (avisos, archivos). */
export const voz = (s: string): string => (ES_PROFESOR ? FRASES.reduce((t, [de, a]) => t.replace(de, a), s) : s);
/** HTML: solo cambia lo que se lee, nunca enlaces, clases ni valores. */
export const vozHtml = (html: string): string => (ES_PROFESOR
  ? html.replace(/>[^<]+</g, (m) => `>${voz(m.slice(1, -1))}<`).replace(/ (placeholder|title|aria-label)="([^"]*)"/g, (_, k: string, v: string) => ` ${k}="${voz(v)}"`)
  : html);
