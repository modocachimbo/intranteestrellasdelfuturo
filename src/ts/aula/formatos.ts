/* Formatos de archivo del aula del profesor: cada uno con su icono y su color, para reconocerlo sin leer el nombre. */
import type { Activity, Adjunto } from './types';

export type Formato = 'pdf' | 'word' | 'powerpoint' | 'excel' | 'imagen' | 'audio' | 'video' | 'zip' | 'texto' | 'otro';
interface Info { nombre: string; sigla: string; color: string; ext: string[]; dibujo: string; ayuda: string }
const linea = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

export const FORMATOS: Record<Formato, Info> = {
  pdf: { nombre: 'PDF', sigla: 'PDF', color: 'rojo', ext: ['pdf'], dibujo: linea('M10 8h7M10 11.500h12M10 15h9'), ayuda: 'Se lee dentro del aula y también se puede descargar.' },
  word: { nombre: 'Word', sigla: 'DOC', color: 'cielo', ext: ['doc', 'docx', 'odt', 'rtf'], dibujo: linea('M9.500 8.500l2.200 6.500 3-6 3 6 2.200-6.500'), ayuda: 'Se descarga para abrirlo en Word. Si quieres que se lea dentro del aula, súbelo en PDF.' },
  powerpoint: { nombre: 'PowerPoint', sigla: 'PPT', color: 'naranja', ext: ['ppt', 'pptx', 'pps', 'ppsx', 'odp'], dibujo: '<path d="M14.500 7.500a4 4 0 1 0 4 4h-4z" fill="currentColor"/><path d="M16.500 5.800a4 4 0 0 1 4 3.900h-4z" fill="currentColor" opacity=".65"/>', ayuda: 'Se descarga para abrirlo en PowerPoint. Si quieres que se vea dentro del aula, súbelo en PDF.' },
  excel: { nombre: 'Excel', sigla: 'XLS', color: 'verde', ext: ['xls', 'xlsx', 'ods', 'csv'], dibujo: linea('M9.500 7.500h9v8h-9zM9.500 11.500h9M14 7.500v8'), ayuda: 'Se descarga para abrirlo en Excel.' },
  imagen: { nombre: 'Imagen', sigla: 'IMG', color: 'uva', ext: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'bmp', 'svg', 'heic'], dibujo: `<circle cx="11.500" cy="8.500" r="1.700" fill="currentColor"/>${linea('M8.500 15.500l4-3.500 2.500 2 3.500-4 4 5.500')}`, ayuda: 'Se ve dentro del aula: fotos, esquemas o infografías.' },
  audio: { nombre: 'Audio', sigla: 'MP3', color: 'rosa', ext: ['mp3', 'm4a', 'wav', 'ogg', 'opus', 'aac'], dibujo: linea('M9 10.500v2.500M12 8v7.500M15 6.500v10M18 9v5.500M21 11v1.500'), ayuda: 'Se escucha dentro del aula: una explicación o un pódcast.' },
  video: { nombre: 'Video', sigla: 'MP4', color: 'cielo', ext: ['mp4', 'webm', 'mov', 'mkv', 'avi'], dibujo: '<path d="M12 7v9l8-4.500z" fill="currentColor"/>', ayuda: 'Se ve dentro del aula.' },
  zip: { nombre: 'Comprimido', sigla: 'ZIP', color: 'oro', ext: ['zip', 'rar', '7z'], dibujo: linea('M13 5h2.500M15.500 8H18M13 11h2.500M15.500 14H18'), ayuda: 'Varios archivos en uno. Se descarga.' },
  texto: { nombre: 'Texto', sigla: 'TXT', color: 'gris', ext: ['txt', 'md'], dibujo: linea('M11 8h9M15.500 8v8'), ayuda: 'Se descarga.' },
  otro: { nombre: 'Otro archivo', sigla: 'ZIP…', color: 'gris', ext: [], dibujo: linea('M15.500 7v8.500M11.200 11.200h8.600'), ayuda: 'ZIP, texto o cualquier otro. Se descarga.' },
};

/** Hoja con la esquina doblada, un dibujo de lo que es y la etiqueta con sus siglas. */
export function hoja(f: Formato, sigla = FORMATOS[f].sigla): string {
  const largo = sigla.length > 3;
  return `<svg class="fm fm-${FORMATOS[f].color}" viewBox="0 0 32 32" aria-hidden="true"><path class="p" d="M7.500 1h12L27 8.500V29a2 2 0 0 1-2 2H7.500a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z"/><path class="d" d="M19.500 1 27 8.500h-5.500a2 2 0 0 1-2-2z"/>${FORMATOS[f].dibujo}<rect class="e" x="1.500" y="18" width="${largo ? 29 : 25}" height="10.500" rx="2.500"/><text x="${largo ? 16 : 14}" y="26.300" text-anchor="middle">${sigla}</text></svg>`;
}

const deExtension = (e = ''): Formato | undefined => (Object.keys(FORMATOS) as Formato[]).find((f) => FORMATOS[f].ext.includes(e.toLowerCase()));
export function formatoDe(a: Pick<Adjunto, 'name' | 'type'>): Formato {
  const m = /^(image|audio|video)\//.exec(a.type)?.[1];
  return deExtension(/\.([a-z0-9]{2,5})$/i.exec(a.name)?.[1]) ?? (a.type === 'application/pdf' ? 'pdf' : m === 'image' ? 'imagen' : (m as Formato | undefined) ?? 'otro');
}
/** Formato de un recurso «Archivo»: manda el archivo subido; si solo hay enlace, su dirección; si no, el que se eligió al crearlo. */
export function formatoDeActividad(a: Activity): Formato | undefined {
  if (a.type !== 'file') return undefined;
  if (a.adjuntos?.[0]) return formatoDe(a.adjuntos[0]);
  const u = a.url ?? '', g = /docs\.google\.com\/(document|presentation|spreadsheets)/.exec(u)?.[1];
  if (g) return g === 'document' ? 'word' : g === 'presentation' ? 'powerpoint' : 'excel';
  return deExtension(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(u.replace(/^https?:\/\/[^/]+/, ''))?.[1]) ?? (a.formato as Formato | undefined) ?? deExtension(a.size?.split(' ')[0]);
}
export const iconoArchivo = (a: Pick<Adjunto, 'name' | 'type'>): string => hoja(formatoDe(a), formatoDe(a) === 'otro' ? (/\.([a-z0-9]{2,4})$/i.exec(a.name)?.[1] ?? '?').toUpperCase() : undefined);
