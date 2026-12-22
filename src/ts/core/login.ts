/* Formulario de ingreso: DNI + contraseña (al inicio, la contraseña es el mismo DNI). */
import { ELEGIDA, FIJA_SIN_DATOS, INTRANET, ORIGEN, activar, elegir, esRespaldo, importar, leerUsuario, logoActual, olvidar, usuarioDe, variables, vestir } from './intranet';
import type { Intranet } from './intranet';
import { releerUsuarios } from './usuarios';
import { ROLE_NAME, currentAccount, demoAccounts, homeFor, login, resetDemoPasswords } from './session';

/** El usuario son las iniciales de la institución y el DNI (LEF12345678). Apenas las iniciales coinciden aparecen
    su logo, su nombre y sus colores; nunca se muestra qué otras intranets hay. */
function marcaSegunUsuario(form: HTMLFormElement, alCambiar: () => void): { dni: () => string | null } {
  const inicio = ELEGIDA ? INTRANET : undefined;
  const cerrada = ORIGEN === 'fija' || ORIGEN === 'dominio';   // en su dominio propio basta el DNI y no se puede ir a otra
  const pagina = document.querySelector<HTMLElement>('.login-page')!;
  const inp = form.querySelector<HTMLInputElement>('#codigo')!, msg = form.querySelector<HTMLElement>('#login-msg')!;
  const avisar = (t: string) => { msg.textContent = t; msg.className = 'login-msg error'; msg.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); };
  if (!inicio) {
    pagina.classList.add('sin-intranet');
    document.title = 'Ingreso';
    form.insertAdjacentHTML('afterbegin', '<div class="inst-vista" id="inst-vista" aria-live="polite" hidden><img alt=""><b></b></div>');
    if (new URLSearchParams(location.search).get('i')) { avisar('Ese enlace no corresponde a ninguna intranet. Escribe tu usuario.'); inp.removeAttribute('aria-invalid'); }
    inp.focus();
  }
  const ayuda = document.getElementById('codigo-ayuda')!;
  ayuda.textContent = cerrada ? 'Tu DNI o carné de extranjería.' : 'Las iniciales de tu institución y tu DNI, por ejemplo ABC12345678.';
  inp.placeholder = cerrada ? 'Tu número de DNI' : 'ABC12345678';
  let actual = inicio, puestas: string[] = [];
  const poner = (x: Intranet | undefined) => {
    if (x?.id === actual?.id) return;
    actual = x;
    for (const k of puestas) pagina.style.removeProperty(k);
    const vars = x ? variables(x) : {}; puestas = Object.keys(vars);
    for (const [k, v] of Object.entries(vars)) pagina.style.setProperty(k, v);
    vestir(x);
    if (x) { activar(x); releerUsuarios(); }
    const vista = document.getElementById('inst-vista');
    if (vista) { vista.hidden = !x; if (x) { vista.querySelector('img')!.src = logoActual(); vista.querySelector('b')!.textContent = x.corto; } }
    alCambiar();
  };
  if (!inicio) inp.addEventListener('input', () => poner(leerUsuario(inp.value).x));
  return { dni: () => {
    const { x, iniciales, dni } = leerUsuario(inp.value);
    if (!dni && !iniciales) { avisar('Escribe tu usuario y tu contraseña.'); return null; }
    if (x && x.id !== inicio?.id && cerrada) { avisar('Ese usuario es de otra intranet.'); return null; }
    if (x && inicio && x.id !== inicio.id) { elegir(x.id); location.href = 'index.html'; return null; }   // equipo compartido: se abre su intranet
    if (!inicio) {
      if (!iniciales) { avisar('Escribe también las iniciales de tu institución, delante de tu DNI.'); return null; }
      if (!x) { avisar(`No reconocemos las iniciales "${iniciales.toUpperCase()}". Revísalas o pídelas a tu institución.`); return null; }
      poner(x);
    }
    if (!dni) { avisar('Falta tu DNI después de las iniciales.'); return null; }
    if (actual!.estado === 'suspendida') { elegir(actual!.id); location.href = 'suspendida.html'; return null; }
    if (!cerrada) elegir(actual!.id);
    return dni;
  } };
}

/** Copia separada recién instalada: se cargan los datos que vinieron en el respaldo. */
function cargarRespaldo(form: HTMLFormElement): void {
  form.insertAdjacentHTML('beforeend', '<label class="link-btn cargar-respaldo">Cargar los datos de esta intranet (respaldo .json)<input type="file" accept="application/json,.json" class="sr-only"></label>');
  form.querySelector<HTMLInputElement>('.cargar-respaldo input')!.addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; const msg = form.querySelector<HTMLElement>('#login-msg')!;
    let r: unknown = null; try { r = JSON.parse(await f!.text()); } catch { /* archivo inválido */ }
    const ok = esRespaldo(r) && r.intranet.id === INTRANET.id && importar(INTRANET.id, r);
    if (ok) { location.reload(); return; }
    msg.textContent = 'Ese archivo no es el respaldo de esta intranet.'; msg.className = 'login-msg error'; msg.hidden = false;
  });
}

export function wireLogin(): void {
  const form = document.getElementById('login-form') as HTMLFormElement | null;
  if (!form) return;
  if (FIJA_SIN_DATOS()) cargarRespaldo(form);
  // En el dominio propio (o en una copia separada) no hay otra intranet que elegir
  if (ORIGEN === 'codigo' || ORIGEN === 'recordada') {
    form.querySelector('.login-links')?.insertAdjacentHTML('beforeend', '<button type="button" class="link-btn" id="otra-intranet">Entrar a otra intranet</button>');
    document.getElementById('otra-intranet')?.addEventListener('click', () => { olvidar(); location.href = 'index.html'; });
  }
  const code = form.querySelector<HTMLInputElement>('#codigo')!;
  const pass = form.querySelector<HTMLInputElement>('#clave')!;
  const msg = form.querySelector<HTMLElement>('#login-msg')!;
  const btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const params = new URLSearchParams(location.search);

  const show = (text: string, kind: 'error' | 'info' = 'error') => {
    msg.textContent = text;
    msg.className = `login-msg ${kind}`;
    msg.hidden = !text;
  };
  if (params.get('salir') === '1') show('Cerraste sesión correctamente.', 'info');
  else if (params.get('next')) show('Inicia sesión para continuar.', 'info');

  // Si ya hay sesión, se ofrece continuar
  const acc = ELEGIDA ? currentAccount() : null;
  const cont = document.getElementById('login-continue');
  if (acc && cont) {
    cont.hidden = false;
    cont.innerHTML = `Ya iniciaste sesión como <b>${acc.name}</b> · <a href="${homeFor(acc.role)}">Continuar</a>`;
  }

  let timer = 0;
  const lock = (secs: number) => {
    btn.disabled = true;
    let left = secs;
    const tick = () => {
      show(`Demasiados intentos. Espera ${left} s para volver a intentar.`);
      if (left-- <= 0) { clearInterval(timer); btn.disabled = false; show(''); }
    };
    tick();
    timer = window.setInterval(tick, 1000);
  };

  [code, pass].forEach((i) => i.addEventListener('input', () => { i.removeAttribute('aria-invalid'); if (!btn.disabled) show(''); }));

  const choose = document.getElementById('login-choose');
  const go = (pick?: string) => {
    const dni = usuario.dni();
    if (dni === null) return;
    const r = login(dni, pass.value, pick);
    if (!r.ok && r.reason === 'choose' && choose) {
      // Mismo DNI con dos cuentas (por ejemplo, docente y madre de familia): elige cómo entrar
      choose.hidden = false;
      choose.innerHTML = `<p><b>Tienes más de una cuenta.</b> ¿Cómo quieres entrar?</p>${r.options.map((a) => `<button type="button" class="demo-acc" data-pick="${a.code}"><b>${ROLE_NAME[a.role]}</b><span>${a.title}</span></button>`).join('')}`;
      show('');
      (choose.querySelector('button') as HTMLElement | null)?.focus();
      return;
    }
    if (choose) choose.hidden = true;
    if (r.ok) {
      btn.disabled = true;
      btn.textContent = 'Ingresando…';
      const next = params.get('next');
      const dest = next && /^[a-z-]+\.html(#[\w-]*)?$/.test(next) && (['docente', 'estudiante', 'apoderado'].includes(r.account.role) ? next !== 'admin.html' : true) ? next : homeFor(r.account.role);
      location.href = dest;
      return;
    }
    if (r.reason === 'choose') return;
    if (r.reason === 'empty') {
      show('Escribe tu usuario y tu contraseña.');
      (code.value ? pass : code).setAttribute('aria-invalid', 'true');
      (code.value ? pass : code).focus();
    } else if (r.reason === 'locked') lock(r.wait ?? 60);
    else if (r.reason === 'blocked') show('Tu cuenta está bloqueada. Comunícate con la administración del colegio.');
    else if (r.reason === 'inactive') show('Tu cuenta está desactivada. Si crees que es un error, comunícate con la administración.');
    else {
      show(`Usuario o contraseña incorrectos. ${r.left === 1 ? 'Te queda 1 intento' : `Te quedan ${r.left} intentos`} antes de esperar un minuto.`);
      pass.value = '';
      pass.setAttribute('aria-invalid', 'true');
      pass.focus();
    }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  choose?.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'); if (b) go(b.dataset.pick); });

  // Cuentas de prueba: un toque llena el formulario. Una intranet real no muestra cuentas
  const demo = document.getElementById('demo-accounts');
  const pintarCuentas = () => {
    if (!demo) return;
    const vista = document.getElementById('inst-vista');
    const conocida = vista ? !vista.hidden : true;
    const hay = conocida && (INTRANET.datos === 'ejemplo' || INTRANET.id === 'demo');
    demo.closest<HTMLElement>('.demo-box')!.hidden = !hay;
    demo.innerHTML = hay ? demoAccounts().map((a) => `<button type="button" class="demo-acc" data-dni="${a.dni}"><b>${usuarioDe(a.dni)}</b><span>${ROLE_NAME[a.role]}</span></button>`).join('') : '';
  };
  const usuario = marcaSegunUsuario(form, () => { if (choose) choose.hidden = true; pintarCuentas(); });
  pintarCuentas();
  if (demo) {
    demo.insertAdjacentHTML('afterend', '<button type="button" class="link-btn" id="demo-reset">Restablecer las contraseñas de prueba</button>');
    document.getElementById('demo-reset')?.addEventListener('click', () => { resetDemoPasswords(); clearInterval(timer); btn.disabled = false; show('Listo: la contraseña de cada cuenta de prueba vuelve a ser su DNI.', 'info'); });
    demo.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-dni]');
      if (!b) return;
      code.value = usuarioDe(b.dataset.dni!);
      pass.value = b.dataset.dni!;
      if (choose) choose.hidden = true;
      show('');
      btn.focus();
    });
  }
}
