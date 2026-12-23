/* Datos que no deben leerse desde "Inspeccionar" del navegador: preguntas con sus respuestas, intentos y notas.
   Se guardan cifrados con XChaCha20-Poly1305 (biblioteca @noble/ciphers): no se entienden y, si alguien los cambia a mano, se nota.
   Límite: mientras no haya servidor, la llave viaja con la página. Alguien que sepa programar podría llegar a ella;
   la protección completa llega cuando el servidor corrija y nunca envíe las respuestas. */
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { db } from './intranet';

const V = 'c1:', LLAVE = Uint8Array.from([183, 41, 230, 7, 94, 158, 212, 66, 19, 247, 120, 35, 201, 88, 143, 5, 176, 62, 229, 101, 14, 190, 73, 250, 37, 134, 209, 56, 165, 92, 28, 221]);
const aTexto = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const aBytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const cifra = (nonce: Uint8Array, k: string) => xchacha20poly1305(LLAVE, nonce, new TextEncoder().encode(k));

/** Guarda cifrado. Lanza un error si no cabe, igual que `db.setItem`. */
export function guardarCifrado(k: string, texto: string): void {
  const n = crypto.getRandomValues(new Uint8Array(24)), c = cifra(n, k).encrypt(new TextEncoder().encode(texto)), t = new Uint8Array(24 + c.length);
  t.set(n); t.set(c, 24);
  db.setItem(k, V + aTexto(t));
}
/** Lee lo cifrado. Lo que se guardó antes sin cifrar se cifra al leerlo. Null si no hay nada o si alguien lo alteró. */
export function leerCifrado(k: string): string | null {
  const x = db.getItem(k);
  if (!x) return null;
  if (!x.startsWith(V)) { try { guardarCifrado(k, x); } catch { /* sin espacio: queda como estaba */ } return x; }
  try { const b = aBytes(x.slice(V.length)); return new TextDecoder().decode(cifra(b.subarray(0, 24), k).decrypt(b.subarray(24))); } catch {
    try { db.setItem(`${k}-alterado`, x); } catch { /* sin espacio */ }   // no se pierde, por si se puede recuperar
    return null;
  }
}
