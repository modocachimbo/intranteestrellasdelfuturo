/* Archivos que sube el profesor. Hasta conectar el servidor se guardan en este navegador (IndexedDB),
   en una base aparte por intranet para que una intranet se pueda separar con lo suyo. */
import { INTRANET } from '../core/intranet';
import type { Adjunto } from './types';

export const MAXIMO = 50 * 1024 * 1024;
const TABLA = 'archivos';
let base: Promise<IDBDatabase> | null = null;
const abrir = () => (base ??= new Promise<IDBDatabase>((ok, mal) => {
  const r = indexedDB.open(`intranet-${INTRANET.id}-archivos`, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(TABLA);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { base = null; mal(r.error); };
}));

export async function guardarArchivo(f: File): Promise<Adjunto> {
  const b = await abrir(), id = `f${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
  await new Promise<void>((ok, mal) => { const t = b.transaction(TABLA, 'readwrite'); t.objectStore(TABLA).put(f, id); t.oncomplete = () => ok(); t.onerror = t.onabort = () => mal(t.error); });
  return { id, name: f.name, size: f.size, type: f.type || 'application/octet-stream' };
}

const urls = new Map<string, string>();
/** Dirección para abrir el archivo, o null si se subió desde otro equipo. */
export async function urlDe(a: Adjunto): Promise<string | null> {
  if (a.src) return a.src;
  if (urls.has(a.id)) return urls.get(a.id)!;
  try {
    const b = await abrir();
    const f = await new Promise<Blob | undefined>((ok, mal) => { const r = b.transaction(TABLA).objectStore(TABLA).get(a.id); r.onsuccess = () => ok(r.result as Blob | undefined); r.onerror = () => mal(r.error); });
    if (!f) return null;
    // Solo lo que el navegador muestra sin ejecutar código conserva su tipo; lo demás se descarga
    const u = URL.createObjectURL(new Blob([f], { type: clase(a) === 'otro' ? 'application/octet-stream' : a.type }));
    urls.set(a.id, u); return u;
  } catch { return null; }
}
export const clase = (a: Adjunto): 'pdf' | 'imagen' | 'video' | 'audio' | 'otro' => a.type === 'application/pdf' ? 'pdf' : /^image\/(png|jpe?g|gif|webp|avif|bmp)$/.test(a.type) ? 'imagen' : a.type.startsWith('video/') ? 'video' : a.type.startsWith('audio/') ? 'audio' : 'otro';
export const peso = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace('.0', '').replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const formato = (a: Adjunto) => (/\.([a-z0-9]{2,5})$/i.exec(a.name)?.[1] ?? 'archivo').toUpperCase();
