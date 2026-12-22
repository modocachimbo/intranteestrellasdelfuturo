/* Usuarios y roles: todas las cuentas del colegio y lo que cada rol puede ver y hacer.
   - Cada persona entra con su DNI (o carné de extranjería); la contraseña inicial es el mismo DNI y la cambia al entrar.
   - El código (DOC013, EST032…) es el identificador interno de la cuenta: sirve para vincular padres e hijos y en reportes.
   - Los permisos de cada rol del personal se definen módulo por módulo (ver / editar).
   - Siempre debe quedar al menos un Administrador del sistema activo.
   Al conectar la base de datos, esto se guarda en el servidor (aquí, en el navegador). */
import { getInst } from './institucion';
import { ES_PROFESOR, INTRANET, VACIA, claveDb, correoEjemplo, db } from './intranet';
import { BLOQUES } from '../admin/modules';
import { STUDENTS, rng } from '../aula/data/students';

export type Tipo = 'personal' | 'docente' | 'estudiante' | 'apoderado';
export type Estado = 'activo' | 'bloqueado' | 'inactivo';
export type Permiso = 'ver' | 'editar';

export interface Usuario {
  id: string; code: string; tipo: Tipo; role: string;
  nombres: string; apellidos: string; dni: string; email: string; phone: string;
  sede: string;                 // '' = todas las sedes
  cargo?: string;               // personal: "Directora general"
  especialidad?: string;        // docente
  seccion?: string;             // estudiante: id de la sección (Institución)
  hijos?: string[];             // apoderado: ids de estudiantes
  parentesco?: string;          // apoderado
  estado: Estado; creado: string; acceso?: string;
  foto?: string;                // foto del carné (imagen reducida, data URL)
}
export interface Rol { id: string; name: string; tipo: Tipo; system: boolean; desc: string; prefix: string; perms: Record<string, Permiso> }
export interface Cambio { at: string; by: string; summary: string }
export interface UsuariosStore { version: 1; users: Usuario[]; roles: Rol[]; historial: Cambio[]; known?: string[]; colegios?: boolean }

export const TIPOS: { id: Tipo; name: string; plural: string; icon: string }[] = [
  { id: 'personal', name: 'Personal', plural: 'Personal', icon: 'briefcase' },
  { id: 'docente', name: 'Docente', plural: 'Docentes', icon: 'book' },
  { id: 'estudiante', name: 'Estudiante', plural: 'Estudiantes', icon: 'users' },
  { id: 'apoderado', name: 'Padre o apoderado', plural: 'Padres y apoderados', icon: 'heart' },
];
export const ESTADOS: { id: Estado; name: string; tone: string }[] = [
  { id: 'activo', name: 'Activo', tone: 'green' }, { id: 'bloqueado', name: 'Bloqueado', tone: 'red' }, { id: 'inactivo', name: 'Inactivo', tone: 'gray' },
];

/** Permisos por defecto de un rol del personal, a partir del mapa de módulos. */
export function permisosBase(roleId: string): Record<string, Permiso> {
  const p: Record<string, Permiso> = {};
  for (const b of BLOQUES) for (const m of b.modulos) {
    if (roleId === 'admin' || (m.edit ?? m.roles).includes(roleId)) p[m.id] = 'editar';
    else if (m.roles.includes(roleId)) p[m.id] = 'ver';
  }
  return p;
}

// ---------- Datos de ejemplo ----------
function semilla(): UsuariosStore {
  const sys = (id: string, name: string, tipo: Tipo, prefix: string, desc: string): Rol => ({ id, name, tipo, system: true, desc, prefix, perms: tipo === 'personal' ? permisosBase(id) : {} });
  const roles: Rol[] = [
    sys('admin', 'Administrador del sistema', 'personal', 'ADM', 'Acceso total. Maneja usuarios, roles y seguridad.'),
    sys('director', 'Dirección', 'personal', 'DIR', 'Ve y decide sobre todo el colegio.'),
    sys('coordinador', 'Coordinación académica', 'personal', 'COO', 'Plan de estudios, horarios, notas y simulacros.'),
    sys('secretaria', 'Secretaría', 'personal', 'SEC', 'Matrícula, traslados, expedientes y trámites.'),
    sys('tesoreria', 'Tesorería', 'personal', 'TES', 'Pensiones, caja, boletas y morosidad.'),
    sys('docente', 'Docente', 'docente', 'DOC', 'Sus cursos, aula virtual, notas y asistencia.'),
    sys('estudiante', 'Estudiante', 'estudiante', 'EST', 'Su aula virtual, tareas, notas y horario.'),
    sys('apoderado', 'Padre o apoderado', 'apoderado', 'APO', 'Notas, asistencia, pagos y comunicados de sus hijos.'),
    { id: 'auxiliar', name: 'Auxiliar de educación', tipo: 'personal', system: false, desc: 'Asistencia, portería y convivencia.', prefix: 'AUX',
      perms: { carnes: 'editar', asistencia: 'editar', convivencia: 'editar', comunicados: 'ver', agenda: 'ver', expediente: 'ver' } },
  ];
  const users: Usuario[] = [];
  const r = rng('usuarios-2026');
  const dni = () => String(40000000 + Math.floor(r() * 39999999));
  const cel = () => `9${String(Math.floor(r() * 99999999)).padStart(8, '0')}`;
  const accesos = ['Hoy, 7:52 a. m.', 'Hoy, 10:15 a. m.', 'Ayer, 6:40 p. m.', 'Hace 2 días', 'Hace 5 días', 'Hace 2 semanas'];
  const acc = () => accesos[Math.floor(r() * accesos.length)];
  const mail = (n: string, a: string) => `${n.split(' ')[0]}.${a.split(' ')[0]}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() + `@${correoEjemplo()}`;
  const FIJOS = new Set(['11111111', '22222222', '33333333', '44444444', '55555555', '66666666', '77777777', '88888888', '99999999']);
  const dniLibre = () => { let x = dni(); while (FIJOS.has(x) || users.some((u) => u.dni === x)) x = dni(); return x; };
  const add = (u: Omit<Usuario, 'id' | 'creado' | 'estado' | 'dni' | 'phone' | 'email'> & Partial<Usuario>) =>
    users.push({ id: u.code.toLowerCase(), creado: '2026-03-02T08:00:00', estado: 'activo', dni: dniLibre(), phone: cel(), email: u.tipo === 'estudiante' || u.tipo === 'apoderado' ? '' : mail(u.nombres, u.apellidos), acceso: acc(), ...u } as Usuario);

  // Cuentas de prueba con DNI fácil de recordar (11111111, 22222222…)
  add({ code: 'ADM001', dni: '11111111', tipo: 'personal', role: 'admin', nombres: 'Luis', apellidos: 'Paredes Vega', sede: '', cargo: 'Administrador del sistema' });
  add({ code: 'DIR001', dni: '22222222', tipo: 'personal', role: 'director', nombres: 'Rosa', apellidos: 'Huamán Castillo', sede: '', cargo: 'Directora general' });
  add({ code: 'DIR002', tipo: 'personal', role: 'director', nombres: 'Manuel', apellidos: 'Ortiz Reyes', sede: 'huacho', cargo: 'Director de sede' });
  add({ code: 'COO001', dni: '33333333', tipo: 'personal', role: 'coordinador', nombres: 'Patricia', apellidos: 'León Ríos', sede: 'mazo', cargo: 'Coordinadora académica' });
  add({ code: 'SEC001', dni: '44444444', tipo: 'personal', role: 'secretaria', nombres: 'Milagros', apellidos: 'Torres Lazo', sede: 'mazo', cargo: 'Secretaria' });
  add({ code: 'SEC002', tipo: 'personal', role: 'secretaria', nombres: 'Karina', apellidos: 'Flores Pinto', sede: 'huacho', cargo: 'Secretaria', estado: 'inactivo', acceso: 'Hace 3 meses' });
  add({ code: 'TES001', dni: '55555555', tipo: 'personal', role: 'tesoreria', nombres: 'Jorge', apellidos: 'Salinas Cruz', sede: '', cargo: 'Tesorero' });
  add({ code: 'AUX001', dni: '66666666', tipo: 'personal', role: 'auxiliar', nombres: 'Rocío', apellidos: 'Mendoza Huerta', sede: 'mazo', cargo: 'Auxiliar de secundaria' });

  const DOCENTES: [string, string, string, string][] = [
    ['Javier', 'Rojas', 'Química', 'mazo'], ['Carlos', 'Medina Ruiz', 'Matemática', 'huacho'], ['Ana Lucía', 'Ponce Arce', 'Comunicación', 'mazo'],
    ['Diego', 'Saldaña Paz', 'Inglés', 'huacho'], ['Verónica', 'Ríos Tello', 'Ciencias Sociales', 'mazo'], ['Elena', 'Guzmán Soto', 'Inicial', 'huacho'],
    ['Martín', 'Chávez Lino', 'Educación Física', 'mazo'], ['Raúl', 'Espinoza Vera', 'Física', 'mazo'], ['Lucía', 'Paredes Gil', 'Biología', 'mazo'],
    ['Sofía', 'Lazo Prado', 'Arte y Cultura', 'mazo'], ['Pedro', 'Vílchez Soto', 'Educación Religiosa', ''], ['Iván', 'Torres Meza', 'Computación', 'mazo'],
  ];
  DOCENTES.forEach(([n, a, esp, sede], i) => add({ code: `DOC${String(i + 1).padStart(3, '0')}`, ...(i === 0 ? { dni: '77777777' } : {}), tipo: 'docente', role: 'docente', nombres: n, apellidos: a, especialidad: esp, sede, estado: i === 10 ? 'bloqueado' : 'activo' }));

  const PADRES = ['Rosa', 'Juan', 'María', 'Luis', 'Carmen', 'José', 'Ana', 'Jorge', 'Patricia', 'Miguel', 'Elena', 'Víctor', 'Silvia', 'Óscar', 'Gloria', 'Raúl'];
  STUDENTS.forEach((s, i) => {
    const [ap, no] = s.name.split(', ');
    const code = `EST${String(i + 1).padStart(3, '0')}`;
    add({ code, ...(i === 0 ? { dni: '88888888' } : {}), tipo: 'estudiante', role: 'estudiante', nombres: no, apellidos: ap, sede: 'mazo', seccion: 'mazo-s3-A', estado: i === 29 ? 'inactivo' : 'activo', acceso: s.lastAccess });
    const madre = i % 3 !== 1;
    add({ code: `APO${String(i + 1).padStart(3, '0')}`, ...(i === 0 ? { dni: '99999999' } : {}), tipo: 'apoderado', role: 'apoderado', nombres: PADRES[(i * 5) % PADRES.length], apellidos: madre ? `${ap.split(' ')[1] ?? ap.split(' ')[0]} ${['Soto', 'Lazo', 'Vega', 'Cruz'][i % 4]}` : `${ap.split(' ')[0]} ${['Ramos', 'Díaz', 'Peña'][i % 3]}`,
      sede: 'mazo', hijos: [code.toLowerCase()], parentesco: madre ? 'Madre' : 'Padre', email: '' });
  });
  // Hermanos: el apoderado de Camila (APO001) también tiene a otro hijo en 3.º A
  users.find((u) => u.code === 'APO001')!.hijos!.push('est014');
  users.find((u) => u.code === 'APO001')!.nombres = 'Rosa';
  // Una docente que también es madre de familia: con su DNI entra como docente o como apoderada (elige al ingresar)
  const lucia = users.find((u) => u.code === 'DOC009')!;
  add({ code: 'APO032', dni: lucia.dni, tipo: 'apoderado', role: 'apoderado', nombres: lucia.nombres, apellidos: lucia.apellidos, sede: 'mazo', hijos: ['est020'], parentesco: 'Madre', email: lucia.email });
  return { version: 1, known: BLOQUES.flatMap((b) => b.modulos.map((m) => m.id)), users, roles, historial: [{ at: '2026-03-02T08:00:00', by: 'Luis Paredes Vega · Administrador del sistema', summary: 'Carga inicial de cuentas del año 2026.' }] };
}

/** Estudiantes de ejemplo de las demás secciones del profesor (la de 3.º A ya viene con el aula virtual). */
function alumnosProfesor(ya: Usuario[]): Usuario[] {
  const r = rng('profesor-colegios'), de = (xs: string[]) => xs[Math.floor(r() * xs.length)];
  const N = ['Valeria', 'Mateo', 'Luciana', 'Thiago', 'Ariana', 'Gabriel', 'Fernanda', 'Joaquín', 'Daniela', 'Leonardo', 'Ximena', 'Rodrigo', 'Micaela', 'Sebastián', 'Antonella', 'Piero', 'Brenda', 'Fabrizio', 'Nicole', 'Bruno'];
  const A = ['Campos', 'Rosales', 'Quispe', 'Huerta', 'Montes', 'Salvador', 'Tafur', 'Collantes', 'Bravo', 'Changa', 'Nicho', 'Changanaquí', 'Pacora', 'La Rosa', 'Samanamud', 'Ugarte', 'Valdivia', 'Zúñiga', 'Grados', 'Toledo'];
  const plan: [string, string, number, number][] = [['mazo', 'mazo-s1-A', 30, 40], ['mazo', 'mazo-s2-A', 28, 70], ['mazo', 'mazo-s2-B', 29, 100], ['mazo', 'mazo-s4-A', 27, 130], ['mazo', 'mazo-s5-A', 26, 160],
    ['sanmartin', 'sanmartin-s3-A', 24, 201], ['sanmartin', 'sanmartin-s4-B', 22, 231]];
  const dnis = new Set(ya.map((u) => u.dni)); const out: Usuario[] = [];
  for (const [sede, seccion, n, desde] of plan) for (let i = 0; i < n; i++) {
    const code = `EST${String(desde + i).padStart(3, '0')}`;
    let dni = code === 'EST201' ? '66666666' : ''; // cuenta de prueba del segundo colegio
    while (!dni || (dni !== '66666666' && dnis.has(dni))) dni = String(70000000 + Math.floor(r() * 9999999));
    dnis.add(dni);
    out.push({ id: code.toLowerCase(), code, dni, tipo: 'estudiante', role: 'estudiante', nombres: de(N), apellidos: `${de(A)} ${de(A)}`, email: '', phone: '', sede, seccion, estado: 'activo', creado: '2026-03-02T08:00:00' });
  }
  return out;
}

/** Con qué arranca cada intranet: las de ejemplo con sus cuentas; las nuevas solo con su administrador. */
function inicial(): UsuariosStore {
  const d = semilla();
  if (INTRANET.id === 'estrellas') return d;
  const at = `${INTRANET.creado}T08:00:00`;
  const historial = [{ at, by: 'Plataforma', summary: 'Intranet creada con su cuenta de administración.' }];
  const cuenta = (code: string, x: Partial<Usuario>): Usuario => ({ id: code.toLowerCase(), code, tipo: 'personal', role: 'admin', nombres: INTRANET.admin.nombres, apellidos: INTRANET.admin.apellidos, dni: INTRANET.admin.dni, email: '', phone: '', sede: '', estado: 'activo', creado: at, ...x });
  const admin = cuenta('ADM001', { cargo: ES_PROFESOR ? 'Administración de mi aula' : 'Administrador del sistema' });
  // Un profesor tiene dos cuentas con su mismo DNI: al entrar elige dar clases o administrar su aula
  const propias = ES_PROFESOR ? [cuenta('DOC001', { tipo: 'docente', role: 'docente', especialidad: INTRANET.lugar }), admin] : [admin];
  const alumnos = ES_PROFESOR && !VACIA ? [...d.users.filter((u) => u.tipo === 'estudiante' || (u.tipo === 'apoderado' && u.code !== 'APO032')), ...alumnosProfesor(d.users)] : [];
  return { ...d, users: [...propias, ...alumnos], historial, ...(alumnos.length ? { colegios: true } : {}) };
}

const KEY = 'ef-usuarios-v2';   // v2: el usuario para entrar es el DNI
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
let cache: UsuariosStore | null = null;

/** Vuelve a leer las cuentas (al cambiar de intranet en el ingreso). */
export const releerUsuarios = () => { cache = null; };

export function getUsuarios(): UsuariosStore {
  if (cache) return cache;
  try {
    const raw = db.getItem(KEY);
    if (raw) { const d = JSON.parse(raw) as UsuariosStore; if (d?.version === 1 && d.users?.length && d.roles?.length) return (cache = conColegios(conModulosNuevos(d))); }
  } catch { /* dato dañado o sin almacenamiento */ }
  return (cache = inicial());
}
/** Las cuentas de ejemplo guardadas antes de tener varios colegios reciben, una sola vez, a los estudiantes que faltan. */
function conColegios(d: UsuariosStore): UsuariosStore {
  if (!ES_PROFESOR || VACIA || d.colegios) return d;
  const secs = new Set(getInst().secciones.map((s) => s.id));
  const dnis = new Set(d.users.map((u) => u.dni)), codes = new Set(d.users.map((u) => u.code));
  d.users.push(...alumnosProfesor(semilla().users).filter((u) => secs.has(u.seccion ?? '') && !dnis.has(u.dni) && !codes.has(u.code)));
  d.colegios = true;
  try { db.setItem(KEY, JSON.stringify(d)); } catch { /* sin almacenamiento */ }
  return d;
}
/** Cuando el sistema agrega módulos nuevos, los roles guardados reciben sus permisos recomendados. */
function conModulosNuevos(d: UsuariosStore): UsuariosStore {
  const ids = BLOQUES.flatMap((b) => b.modulos.map((m) => m.id));
  const known = d.known ?? ids.filter((id) => id !== 'carnes');
  const nuevos = ids.filter((id) => !known.includes(id));
  if (!nuevos.length && d.known) return d;
  for (const r of d.roles) if (r.tipo === 'personal') { const base = permisosBase(r.system ? r.id : ''); for (const m of nuevos) if (base[m]) r.perms[m] = base[m]; }
  const aux = d.roles.find((r) => r.id === 'auxiliar');
  if (aux && nuevos.includes('carnes')) aux.perms.carnes = 'editar';
  d.known = ids;
  try { db.setItem(KEY, JSON.stringify(d)); } catch { /* sin almacenamiento */ }
  return d;
}
export function saveUsuarios(d: UsuariosStore): boolean {
  cache = d;
  try { db.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; }
}
export const resetUsuarios = () => inicial();
// Si otra pestaña cambia los usuarios, se vuelve a leer
try { window.addEventListener('storage', (e) => { if (e.key === claveDb(KEY)) cache = null; }); } catch { /* sin ventana */ }

// ---------- Ayudas ----------
export const fullName = (u: Usuario) => `${u.nombres} ${u.apellidos}`.trim();
export const initialsOf = (u: Usuario) => `${u.nombres[0] ?? ''}${u.apellidos[0] ?? ''}`.toUpperCase();
export const rolDe = (d: UsuariosStore, id: string) => d.roles.find((r) => r.id === id);
export const roleName = (id: string) => rolDe(getUsuarios(), id)?.name ?? id;
export const findByCode = (code: string) => getUsuarios().users.find((u) => u.code === code);
/** DNI sin espacios ni guiones, en mayúsculas (el carné de extranjería puede tener letras). */
export const normDni = (s: string) => s.trim().toUpperCase().replace(/[\s.-]+/g, '');
/** Cuentas con ese DNI (una persona puede tener dos: por ejemplo, docente y madre de familia). */
export const findByDni = (dni: string) => { const n = normDni(dni); return n ? getUsuarios().users.filter((u) => u.dni === n) : []; };

/** Siguiente código libre con el prefijo del rol: DOC013, EST032… */
export function nextCode(d: UsuariosStore, prefix: string): string {
  const max = d.users.filter((u) => u.code.startsWith(prefix)).reduce((m, u) => Math.max(m, Number(u.code.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

/** Administradores activos (debe quedar al menos uno). */
export const adminsActivos = (d: UsuariosStore) => d.users.filter((u) => u.role === 'admin' && u.estado === 'activo');

export const PERMISO_ADMIN = (): Record<string, Permiso> => permisosBase('admin');
/** Permisos efectivos de un rol (el administrador siempre tiene todo). */
export function permisosDe(roleId: string): Record<string, Permiso> | null {
  if (roleId === 'admin') return PERMISO_ADMIN();
  const r = rolDe(getUsuarios(), roleId);
  return r && r.tipo === 'personal' ? r.perms : null;
}
