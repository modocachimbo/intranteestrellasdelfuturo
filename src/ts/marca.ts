/* Se carga en el <head> de todas las páginas: aplica la marca de la intranet antes de pintar y cuida que
   cada página tenga una intranet elegida y activa. */
import { ELEGIDA, INTRANET, logoActual, variables, vestir } from './core/intranet';

const pagina = location.pathname.split('/').pop() || 'index.html';
const LIBRES = ['index.html', 'suspendida.html', 'plataforma.html'];
const ENLACES_ANTIGUOS = ['postula.html', 'verifica.html'];   // QR y enlaces emitidos antes de tener varias intranets

if (pagina !== 'plataforma.html') {
  if (!ELEGIDA && !LIBRES.includes(pagina) && !ENLACES_ANTIGUOS.includes(pagina)) location.replace('index.html');
  // Un documento emitido se puede comprobar aunque la intranet esté suspendida
  else if (ELEGIDA && INTRANET.estado === 'suspendida' && !['suspendida.html', 'verifica.html'].includes(pagina)) location.replace('suspendida.html');

  if (ELEGIDA || ENLACES_ANTIGUOS.includes(pagina)) {
    for (const [k, v] of Object.entries(variables(INTRANET))) document.documentElement.style.setProperty(k, v);
    vestir(INTRANET);
    const logo = logoActual();
    document.title = document.title.replace(/(Las )?Estrellas del Futuro/, INTRANET.corto);
    const icono = document.querySelector<HTMLLinkElement>('link[rel=icon]');
    if (icono) icono.href = logo;
    document.addEventListener('DOMContentLoaded', () => {
      const textos: Record<string, string> = { nombre: INTRANET.nombre, corto: INTRANET.corto, lugar: INTRANET.lugar, pie: `© ${new Date().getFullYear()} ${INTRANET.corto}${INTRANET.lugar ? ` · ${INTRANET.lugar}` : ''}` };
      document.querySelectorAll<HTMLElement>('[data-marca]').forEach((el) => {
        if (el instanceof HTMLImageElement) { el.src = logo; el.alt = `Logo de ${INTRANET.corto}`; } else el.textContent = textos[el.dataset.marca!] ?? '';
      });
    });
  }
}
