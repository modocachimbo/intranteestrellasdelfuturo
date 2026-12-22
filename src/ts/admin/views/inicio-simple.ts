/* Inicio del panel en las intranets que no usan el tablero de ejemplo: solo cifras reales de sus propios datos. */
import { ico } from '../../core/icons';
import { ES_PROFESOR, INTRANET } from '../../core/intranet';
import { getInst } from '../../core/institucion';
import type { Account } from '../../core/session';
import { getUsuarios } from '../../core/usuarios';
import { ALL_MODULES, canSee } from '../modules';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function inicioSimple(me: Account, samePassword: boolean): string {
  const users = getUsuarios().users.filter((u) => u.estado === 'activo');
  const n = (t: string) => users.filter((u) => u.tipo === t).length;
  const inst = getInst();
  const kpi = (icon: string, lbl: string, num: number, href: string) => `<a class="card kpi" href="${href}"><span class="ico-tile">${ico(icon)}</span><span><span class="lbl">${lbl}</span><br><span class="num">${num}</span></span></a>`;
  const mods = ALL_MODULES.filter((m) => m.listo && canSee(m, me.role));
  return `<section class="page-band"><svg class="stars" aria-hidden="true"><use href="#deco-stars"></use></svg>
    <div class="inner"><h1>${ico('home', 'ico-lg', '--ico-fill:#FFD43B;--ico-fill-op:1')}Hola, ${esc(me.name.split(' ')[0])}</h1><p>${esc(INTRANET.nombre)}</p></div></section>
  <main class="content overlap adm">
    ${samePassword ? `<section class="sec-alert" role="note">${ico('lock')}<div><b>Tu contraseña sigue siendo tu DNI.</b> Cámbiala por una que solo tú conozcas.</div><button type="button" class="btn btn-primary" data-open="password">Cambiar contraseña</button></section>` : ''}
    <section class="kpis" aria-label="Resumen">
      ${kpi('users', 'Estudiantes', n('estudiante'), '#usuarios')}${ES_PROFESOR ? '' : kpi('book', 'Docentes', n('docente'), '#usuarios')}${kpi('heart', 'Padres y apoderados', n('apoderado'), '#usuarios')}${kpi('school', 'Secciones', inst.secciones.length, '#institucion-secciones')}
    </section>
    ${n('estudiante') ? '' : `<section class="sec-alert info" role="note">${ico('users')}<div><b>Empieza por tus datos.</b> Revisa tus grados y secciones en Institución y luego registra o importa a tus estudiantes en Usuarios y roles.</div></section>`}
    <section class="card card-pad"><div class="card-head"><h2>Tus módulos</h2></div>
      <div class="mod-grid">${mods.map((m) => `<a class="mod-card" href="#${m.id}"><span class="ico-tile">${ico(m.icon)}</span><span><b>${m.name}</b><small>${m.desc}</small></span></a>`).join('')}</div>
    </section>
  </main>`;
}
