/* Cambios del docente guardados en este navegador (hasta conectar la base de datos). */
import { guardarCifrado, leerCifrado } from '../core/cofre';
import { ES_PROFESOR, db } from '../core/intranet';
import { aplicarForma, forma } from './estructura';
import type { Forma, Tramo } from './estructura';
import type { Activity, Adjunto, BankQuestion, Course, Week } from './types';

/** Cómo se dictan las clases de una sección. */
export type Modo = 'presencial' | 'virtual' | 'mixta';

interface Changes {
  added: Record<string, Activity[]>;   // por semana
  removed: string[];
  hidden: Record<string, boolean>;
  renamed: Record<string, string>;
  // Solo en la intranet del profesor, que arma su aula por completo:
  edited: Record<string, Partial<Activity>>;
  order: Record<string, string[]>;      // por semana: ids en el orden elegido
  titles: Record<string, string>;       // tema de una semana (s12), nombre de una unidad (u3) o de un bimestre (b1)
  modo?: Modo;
  enlace?: string;                      // sala de Meet o Zoom de la sección
  bank?: BankQuestion[];                // banco completo, desde el primer cambio
  portada?: Adjunto;                    // imagen de la presentación del curso
  forma?: Forma;                        // bimestres o módulos, semanas o temas, y su orden
  avisoNotas?: boolean;                 // ocultó "Notas listas"
}

/** Las fechas se guardan como texto: al leerlas vuelven a ser fechas. */
const conFechas = (k: string, v: unknown) => (['open', 'due', 'close', 'start'].includes(k) && typeof v === 'string' ? new Date(v) : v);

const empty = (): Changes => ({ added: {}, removed: [], hidden: {}, renamed: {}, edited: {}, order: {}, titles: {} });

export class Store {
  private key: string;
  private ch: Changes;

  constructor(courseId: string) {
    this.key = `ef-aula-${courseId}`;
    this.ch = empty();
    try {
      const raw = ES_PROFESOR ? leerCifrado(this.key) : db.getItem(this.key);
      if (raw) this.ch = { ...empty(), ...JSON.parse(raw, conFechas) };
    } catch { /* sin almacenamiento disponible */ }
  }

  /** Guarda y dice si cupo en el navegador. */
  private save(): boolean {
    try { const t = JSON.stringify(this.ch); if (ES_PROFESOR) guardarCifrado(this.key, t); else db.setItem(this.key, t); return true; } catch { return false; }
  }

  /** Aplica los cambios guardados sobre los datos del curso. */
  apply(c: Course): void {
    if (this.ch.forma) { Object.assign(forma, this.ch.forma); if (this.ch.forma.tramos) aplicarForma(c, this.ch.forma.tramos); }
    for (const w of allWeeks(c)) {
      w.activities = w.activities.filter((a) => !this.ch.removed.includes(a.id));
      w.activities.push(...(this.ch.added[w.id] ?? []).filter((a) => !this.ch.removed.includes(a.id)));
      for (const a of w.activities) {
        if (a.id in this.ch.hidden) a.hidden = this.ch.hidden[a.id];
        if (a.id in this.ch.renamed) a.name = this.ch.renamed[a.id];
        Object.assign(a, this.ch.edited[a.id]);
      }
      const orden = this.ch.order[w.id];
      if (orden) {
        // Lo que no está en la lista: la clase en vivo de ejemplo va primero (estaba oculta) y lo nuevo, al final
        const pos = (a: Activity) => { const i = orden.indexOf(a.id); return i >= 0 ? i : a.type === 'live' && !a.id.startsWith('n') ? -1 : orden.length; };
        w.activities.sort((a, b) => pos(a) - pos(b));
      }
      w.title = this.ch.titles[w.id] ?? w.title;
    }
    for (const p of c.periods) { p.name = this.ch.titles[p.id] ?? p.name; for (const u of p.units) u.name = this.ch.titles[u.id] ?? u.name; }
  }

  /** Vuelve a armar el curso ya cargado con los tramos guardados. */
  reordenar(c: Course): void {
    aplicarForma(c, this.ch.forma!.tramos!);
    for (const x of [...allWeeks(c)]) x.title = this.ch.titles[x.id] ?? x.title;
    for (const u of c.periods.flatMap((p) => p.units)) u.name = this.ch.titles[u.id] ?? u.name;
  }

  add(weekId: string, a: Activity): void { (this.ch.added[weekId] ??= []).push(a); this.save(); }
  remove(id: string): void { this.ch.removed.push(id); this.save(); }
  agregadas(weekId: string): Activity[] { return (this.ch.added[weekId] ?? []).filter((a) => !this.ch.removed.includes(a.id)); }
  setHidden(id: string, v: boolean): void { this.ch.hidden[id] = v; this.save(); }
  rename(id: string, name: string): void {
    this.ch.renamed[id] = name;
    for (const list of Object.values(this.ch.added)) for (const a of list) if (a.id === id) a.name = name;
    this.save();
  }
  edit(id: string, cambios: Partial<Activity>): boolean { this.ch.edited[id] = { ...this.ch.edited[id], ...cambios }; return this.save(); }
  setOrder(w: Week): void { this.ch.order[w.id] = w.activities.map((a) => a.id); this.save(); }
  setTitle(id: string, t: string): void { this.ch.titles[id] = t; this.save(); }
  get portada(): Adjunto | undefined { return this.ch.portada; }
  setPortada(a?: Adjunto): boolean { this.ch.portada = a; return this.save(); }
  get forma(): Forma | undefined { return this.ch.forma; }
  setForma(cambios: Partial<Forma>): void { this.ch.forma = { ...forma, ...this.ch.forma, ...cambios }; Object.assign(forma, this.ch.forma); this.save(); }
  /** La misma forma para otra sección que todavía no tiene la suya. */
  heredarForma(f: Forma, tramos: Tramo[]): void { if (!this.ch.forma) { this.ch.forma = { ...f, tramos }; this.save(); } }
  get modo(): Modo { return this.ch.modo ?? 'presencial'; }
  get enlace(): string { return this.ch.enlace ?? ''; }
  setClases(modo: Modo, enlace: string): void { this.ch.modo = modo; this.ch.enlace = enlace; this.save(); }
  get bank(): BankQuestion[] | undefined { return this.ch.bank; }
  setBank(b: BankQuestion[]): void { this.ch.bank = b; this.save(); }
  get avisoNotas(): boolean { return !!this.ch.avisoNotas; }
  ocultarAvisoNotas(): void { this.ch.avisoNotas = true; this.save(); }
  reset(): void { this.ch = empty(); this.save(); }
  get count(): number { return Object.values(this.ch.added).reduce((n, l) => n + l.filter((a) => !this.ch.removed.includes(a.id)).length, 0); }
}

export function allWeeks(c: Course): Week[] {
  return [c.intro, ...c.periods.flatMap((p) => p.units.flatMap((u) => u.weeks))];
}
