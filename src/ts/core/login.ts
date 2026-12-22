/* Formulario de ingreso: DNI + contraseña (al inicio, la contraseña es el mismo DNI). */
import { ELEGIDA, FIJA_SIN_DATOS, ORIGEN, buscarPorCodigo, elegir, esRespaldo, importar, INTRANET, logoDe, olvidar, variables } from './intranet';
import { ROLE_NAME, currentAccount, demoAccounts, homeFor, login, resetDemoPasswords } from './session';

/** Primer paso cuando la app no sabe de qué institución es la persona: su código. */
function elegirInstitucion(form: HTMLFormElement): void {
  const pedido = new URLSearchParams(location.search).get('i') || null;
  const caja = form.parentElement!;
  document.querySelector('.login-page')!.classList.add('sin-intranet');
  document.title = 'Ingreso';
  caja.innerHTML = `<form id="codigo-form" class="login-form" style="padding:0" novalidate>
    <div class="inst-vista" id="inst-vista" aria-live="polite" hidden><img alt=""><b></b></div>
    <h1>¡Bienvenido!</h1><p class="lead">Escribe el código que te dio tu institución o profesor</p>
    <div class="field-col"><label for="inst-codigo">Código</label>
      <input class="input" id="inst-codigo" type="text" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="Tu código" aria-describedby="inst-msg"></div>
    <p class="login-msg error" id="inst-msg" role="alert"${pedido === null ? ' hidden' : ''}>${pedido === null ? '' : 'Ese enlace no corresponde a ninguna intranet. Escribe el código que te dieron.'}</p>
    <button class="btn btn-primary btn-pill" type="submit">Continuar</button>
</form>`;
  // Apenas el código coincide aparecen su logo, su nombre y sus colores. Nunca se muestra qué otras intranets hay
  const inp = caja.querySelector<HTMLInputElement>('#inst-codigo')!, msg = caja.querySelector<HTMLElement>('#inst-msg')!, vista = caja.querySelector<HTMLElement>('#inst-vista')!;
  const pagina = document.querySelector<HTMLElement>('.login-page')!;
  let puestas: string[] = [];
  const mostrar = () => {
    const x = inp.value.trim() ? buscarPorCodigo(inp.value) : undefined;
    for (const k of puestas) pagina.style.removeProperty(k);
    const vars = x ? variables(x) : {}; puestas = Object.keys(vars);
    for (const [k, v] of Object.entries(vars)) pagina.style.setProperty(k, v);
    vista.hidden = !x;
    if (x) { vista.querySelector('img')!.src = logoDe(x); vista.querySelector('b')!.textContent = x.corto; }
  };
  inp.addEventListener('input', () => { msg.hidden = true; inp.removeAttribute('aria-invalid'); mostrar(); });
  mostrar();
  inp.focus();
  caja.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const x = inp.value.trim() ? buscarPorCodigo(inp.value) : undefined;
    if (x) { elegir(x.id); location.href = 'index.html'; return; }
    msg.textContent = inp.value.trim() ? 'No encontramos ese código. Revísalo o pídelo a tu institución.' : 'Escribe el código de tu institución.'; msg.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus();
  });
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
  if (!ELEGIDA) { elegirInstitucion(form); return; }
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
  const acc = currentAccount();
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
    const r = login(code.value, pass.value, pick);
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
      show('Escribe tu DNI y tu contraseña.');
      (code.value ? pass : code).setAttribute('aria-invalid', 'true');
      (code.value ? pass : code).focus();
    } else if (r.reason === 'locked') lock(r.wait ?? 60);
    else if (r.reason === 'blocked') show('Tu cuenta está bloqueada. Comunícate con la administración del colegio.');
    else if (r.reason === 'inactive') show('Tu cuenta está desactivada. Si crees que es un error, comunícate con la administración.');
    else {
      show(`DNI o contraseña incorrectos. ${r.left === 1 ? 'Te queda 1 intento' : `Te quedan ${r.left} intentos`} antes de esperar un minuto.`);
      pass.value = '';
      pass.setAttribute('aria-invalid', 'true');
      pass.focus();
    }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  choose?.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'); if (b) go(b.dataset.pick); });

  // Cuentas de prueba: un toque llena el formulario
  const demo = document.getElementById('demo-accounts');
  const cuentas = INTRANET.datos === 'ejemplo' || INTRANET.id === 'demo' ? demoAccounts() : [];
  if (demo && !cuentas.length) demo.closest<HTMLElement>('.demo-box')!.hidden = true;   // una intranet real no muestra cuentas
  if (demo && cuentas.length) {
    demo.innerHTML = cuentas.map((a) => `<button type="button" class="demo-acc" data-dni="${a.dni}"><b>${a.dni}</b><span>${ROLE_NAME[a.role]}</span></button>`).join('');
    demo.insertAdjacentHTML('afterend', '<button type="button" class="link-btn" id="demo-reset">Restablecer las contraseñas de prueba</button>');
    document.getElementById('demo-reset')?.addEventListener('click', () => { resetDemoPasswords(); clearInterval(timer); btn.disabled = false; show('Listo: la contraseña de cada cuenta de prueba vuelve a ser su DNI.', 'info'); });
    demo.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-dni]');
      if (!b) return;
      code.value = b.dataset.dni!;
      pass.value = b.dataset.dni!;
      if (choose) choose.hidden = true;
      show('');
      btn.focus();
    });
  }
}
