/* Modelo de datos del aula virtual.
   La ESTRUCTURA (periodos, unidades, semanas) la define Coordinación/Administración.
   El CONTENIDO (actividades y recursos) lo agrega el docente. */

export type ActivityType =
  | 'assign' | 'quiz' | 'forum' | 'live' | 'survey' | 'h5p' | 'glossary'
  | 'file' | 'folder' | 'url' | 'video' | 'page' | 'pizarra';

export type Category = 'eval' | 'cont' | 'colab' | 'comu' | 'inter';

export interface ActivityTypeInfo {
  name: string;
  icon: string;
  cat: Category;
  graded: boolean;
  description: string;
  group: 'act' | 'res';
}

export interface Activity {
  id: string;
  type: ActivityType;
  name: string;
  /** Texto breve que se muestra en la lista (si no se calcula de las fechas). */
  info?: string;
  /** Estado fijo para el docente: "Visto por 29" (las entregas se calculan solas). */
  stat?: string;
  /** Condición para que el estudiante la vea. */
  restriction?: string;
  hidden?: boolean;
  /** Competencia y desempeño a los que va la nota (si es calificable). */
  competency?: string;
  /** Formato elegido al crear un archivo: pdf, word, excel… (ver formatos.ts). */
  formato?: string;
  /** Indicaciones o descripción (texto). */
  description?: string;

  // Tareas y exámenes
  open?: Date;
  due?: Date;
  close?: Date;
  /** Cuántas entregas ya calificó el docente ('all' = todas). */
  graded?: number | 'all';
  questions?: number;
  minutes?: number;
  attempts?: number;

  // Clase en vivo
  start?: Date;
  meet?: string;

  // Recursos
  size?: string;
  files?: string[];
  url?: string;
  /** Contenido de una página (párrafos). "## " es un título, "- " una lista y **negrita**. */
  body?: string[];
  /** Archivos subidos por el profesor. */
  adjuntos?: Adjunto[];
  /** El enlace se abre dentro del aula (simuladores). */
  dentro?: boolean;

  // Lo que el profesor arma por dentro
  preguntas?: BankQuestion[];          // examen o encuesta
  examen?: Partial<ConfigExamen>;
  publicado?: boolean;                 // el profesor ya mostró los resultados
  permisos?: Record<string, { intentos?: number; hasta?: string }>;   // otra oportunidad, por estudiante
  juego?: Juego;                       // actividad interactiva…
  pares?: Par[];                       // …hecha con término y pista
  terminos?: { t: string; d: string; por: string }[];
  hilos?: ForumPost[];
  soloDocente?: boolean;
  pizarra?: Hoja[];
  grabacion?: string;
}

/** Lo escrito a mano: puntos x, y seguidos en una hoja de 1600 × 900. */
export interface Trazo { c: string; g: number; p: number[]; marca?: boolean }
/** Hoja de la pizarra: columnas con texto o una página de un archivo. */
export interface Hoja { id: string; cols: string[]; fondo?: { adj: Adjunto; pag: number }; trazos?: Trazo[] }

export type Juego = 'relacionar' | 'crucigrama' | 'tarjetas';
export type Par = [string, string];
/** Un archivo: `src` si viene con el aula; si no, se guarda en este navegador. */
export interface Adjunto { id: string; name: string; size: number; type: string; src?: string }

export interface Week {
  id: string;          // "s30"
  number: number;      // 30 (0 = Semana 0)
  title: string;       // tema de la semana
  start: Date;
  end: Date;
  summary?: string;
  activities: Activity[];
}

export interface Unit {
  id: string;          // "u7"
  number: number;
  name: string;
  competencies: string[];
  weeks: Week[];
}

export interface Period {
  id: string;          // "b4"
  number: number;
  name: string;        // "IV Bimestre"
  start: Date;
  end: Date;
  units: Unit[];
}

export interface Course {
  id: string;
  name: string;
  area: string;
  level: string;
  grade: string;
  section: string;
  campus: string;
  teacher: string;
  students: number;
  color: string;
  icon: string;
  year: number;
  /** Quién definió la estructura del curso. */
  structureBy: string;
  intro: Week;         // Semana 0
  periods: Period[];
}

export interface Student {
  id: string;
  name: string;        // "Apellidos, Nombres"
  code: string;
  group: 'A' | 'B';
  /** Nivel de logro base (para generar datos de ejemplo coherentes). */
  ability: number;
  lastAccess: string;
}

export type SubmissionStatus = 'ontime' | 'late' | 'missing' | 'open';

export interface Submission {
  student: Student;
  status: SubmissionStatus;
  when?: string;
  file?: string;
  grade?: number;
  feedback?: string;
  /** Entregado con la cuenta del estudiante. */
  adjuntos?: Adjunto[];
  texto?: string;
  min?: number;
  detalle?: string[][];                // lo que respondió en un crucigrama o al relacionar
  // Cuestionario o examen en la intranet del profesor
  examen?: Intento[];
  porRevisar?: number;                 // respuestas libres sin calificar
  oculta?: boolean;                    // el estudiante todavía no ve su resultado
}

export interface ForumPost {
  author: string;
  role: 'docente' | 'estudiante';
  when: string;
  text: string;
  replies?: ForumPost[];
}

export type TipoPregunta = 'Opción múltiple' | 'Varias correctas' | 'Verdadero / Falso' | 'Respuesta corta' | 'Completar' | 'Numérica' | 'Calculada' | 'Fórmula química'
  | 'Balancear ecuación' | 'Relacionar' | 'Ordenar' | 'Etiquetar imagen' | 'Respuesta libre';
export interface BankQuestion {
  id: string;
  unit: number;
  type: TipoPregunta;
  text: string;
  options?: string[];
  /** La correcta. En las de texto se aceptan varias separadas por «|»; en la calculada es la fórmula; en la libre, una guía para calificar. */
  answer: string;
  difficulty: 'Fácil' | 'Media' | 'Difícil';
  usedIn: number;
  /** Parejas de una pregunta de relacionar. */
  pares?: Par[];
  // Solo en la intranet del profesor
  correctas?: string[];                                          // varias correctas
  orden?: string[];                                              // pasos en su orden correcto
  etiquetas?: { x: number; y: number; t: string }[];             // puntos sobre la imagen, en %
  vars?: { n: string; min: number; max: number; paso: number }[]; // datos que cambian por estudiante
  tolerancia?: number;                                           // margen de error en %
  unidad?: string;
  otrasUnidades?: string[];                                      // si las hay, el estudiante también elige la unidad
  foto?: boolean;                                                // puede adjuntar una foto de su procedimiento
  imagen?: Adjunto;
  puntos?: number;                                               // 1 si no se dice
  explicacion?: string;                                          // se muestra con los resultados
  anulada?: boolean;                                             // todos reciben el punto
}

/** Cómo se rinde un cuestionario o un examen. */
export interface ConfigExamen {
  modo: 'cuestionario' | 'examen';
  tiempo: 'duracion' | 'horario' | 'libre';
  vale: 'mejor' | 'ultima' | 'promedio';
  mezclaPreguntas: boolean;
  mezclaOpciones: boolean;
  sacar: number;                 // cuántas le tocan a cada uno; 0 = todas
  regresa: boolean;              // puede regresar a la pregunta anterior
  clave: string;
  vigilar: boolean;              // cuenta las veces que sale de la pantalla
  resultados: 'todos' | 'cierre' | 'terminar' | 'manual';
  muestra: 'nota' | 'errores' | 'todo';
  descuento: number;             // parte del puntaje que resta una incorrecta
}
/** Una vez que el estudiante lo rindió, con lo que respondió en cada pregunta. */
export interface Intento {
  semilla: string;
  ids: string[];
  inicio: string;
  fin?: string;
  resp: Record<string, string[]>;
  fotos?: Record<string, Adjunto[]>;
  pos?: number;                  // hasta dónde llegó, si no se puede regresar
  luego?: string[];              // marcadas para revisar
  salidas?: number;
  manual?: Record<string, { p: number; t?: string }>;
  comentario?: string;
}
