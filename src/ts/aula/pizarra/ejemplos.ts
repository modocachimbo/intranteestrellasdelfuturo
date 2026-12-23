/* Pizarras de ejemplo. La de estructura atómica sigue el modelo de clase del profesor. */
import type { Hoja } from '../types';

const nu = (a: string, z: string, e: string, d = '', b = '') => `<span class="nu"><span class="nu-i"><i>${a}</i><i>${z}</i></span><b>${e}</b>${d || b ? `<span class="nu-d"><i>${d}</i><i>${b}</i></span>` : ''}</span>`;
const S = (s: string) => `<sup>${s}</sup>`, B = (s: string) => `<sub>${s}</sub>`;
const r = (s: string) => `<span class="r">${s}</span>`, a = (s: string) => `<span class="a">${s}</span>`, v = (s: string) => `<span class="v">${s}</span>`;

export const PIZARRA_ATOMO: Hoja[] = [
  { id: 'atomo-1', cols: [
    `<h1>ESTRUCTURA ATÓMICA</h1>
<p><u>${v('ÁTOMO')}</u>: ${a('sistema dinámico, en equilibrio y energético, formado por dos partes: núcleo y zona extranuclear.')}</p>
<figure data-dibujo="atomo"></figure>
<h3>${r('ZONA EXTRANUCLEAR')}</h3>
<ul><li>${a(`Tiene los electrones (e${S('−')})`)}</li><li>${a('Ocupa casi todo el volumen del átomo')}</li><li>${a('Su carga es negativa')}</li></ul>
<div class="caja">${r(`D${B('átomo')} = 10 000 D${B('núcleo')}`)}</div>
<h3>${r('NÚCLEO ATÓMICO')}</h3>
<ul><li>${a('Tiene el 99,99 % de la masa')}</li><li>${a('Es muy denso y de carga positiva')}</li><li>${v('Protón')}: ${a('Rutherford')} · 1,672 × 10${S('−24')} g</li><li>${v('Neutrón')}: ${a('Chadwick')} · 1,675 × 10${S('−24')} g</li></ul>`,
    `<figure data-dibujo="nucleones"></figure>
<h2>NOTACIÓN DE UN NÚCLIDO</h2>
<figure data-dibujo="nuclido"></figure>
<h3>SE CUMPLE:</h3>
<div class="caja">${r('A = Z + n')}</div>
<p>${v('Átomo neutro')}: ${a(`Z = #p${S('+')} = #e${S('−')}`)}</p>
<p><u>${v('EJEMPLO')}</u>: ${a('sodio')} ${nu('23', '11', 'Na')} ${a(`#p${S('+')} = 11, #e${S('−')} = 11, #n = 12`)}</p>`,
    `<figure data-dibujo="iones"></figure>
<h2>TIPOS DE NÚCLIDO</h2>
<p>1. <u>${v('ISÓTOPOS')}</u>: ${r('igual Z')}</p>
<p>${nu('12', '6', 'C')} ${nu('14', '6', 'C')} ${a('mismo elemento')}</p>
<p>2. <u>${v('ISÓBAROS')}</u>: ${r('igual A')}</p>
<p>${nu('40', '18', 'Ar')} ${nu('40', '20', 'Ca')} ${a('misma masa')}</p>
<p>3. <u>${v('ISÓTONOS')}</u>: ${r('igual n')}</p>
<p>${nu('23', '11', 'Na')} ${nu('24', '12', 'Mg')} ${a('12 neutrones')}</p>`] },
  { id: 'atomo-2', cols: [
    `<h1>PRACTICAMOS</h1>
<div class="caja">${a('A = Z + n')}</div>
<div class="caja">${a(`#e${S('−')} = Z − (q)`)}</div>
<h3>${v('EJERCICIO 1')}</h3>
<p>Halla protones, neutrones y electrones de ${nu('56', '26', 'Fe', '3+')}</p>
<h3>${v('EJERCICIO 2')}</h3>
<p>Un anión de carga 2− tiene 18 electrones y 16 neutrones. ¿Cuál es su número de masa?</p>
<h3>${v('EJERCICIO 3')}</h3>
<p>¿Son isótonos ${nu('14', '6', 'C')} y ${nu('16', '8', 'O')}? ¿Por qué?</p>`, '<p><br></p>', '<p><br></p>'] },
];

export const PIZARRA_QUIMICA: Hoja[] = [{ id: 'quimica-1', cols: [
  `<h1>¿QUÉ ESTUDIA LA QUÍMICA?</h1>
<p><u>${v('QUÍMICA')}</u>: ${a('ciencia que estudia la materia, sus propiedades y cómo se transforma.')}</p>
<figure data-dibujo="matraz"></figure>
<h3>${r('MATERIA')}</h3>
<ul><li>${a('Tiene masa')}</li><li>${a('Ocupa un lugar en el espacio')}</li></ul>
<div class="caja">${r('Sustancias → nuevas sustancias')}</div>
<p>${v('Cambio físico')}: ${a('sigue siendo la misma sustancia')}</p><p>${v('Cambio químico')}: ${a('aparece otra sustancia')}</p>
<div class="ec bloque" data-ec="\\ce{4Fe + 3O2 -> 2Fe2O3}"></div>`,
  `<h2>RAMAS DE LA QUÍMICA</h2>
<p><u>${v('Orgánica')}</u>: ${a('compuestos del carbono')}</p><p><u>${v('Inorgánica')}</u>: ${a('minerales, metales y sales')}</p><p><u>${v('Bioquímica')}</u>: ${a('sustancias de los seres vivos')}</p><p><u>${v('Analítica')}</u>: ${a('qué contiene una muestra y cuánto')}</p>
<h2>EN TU CASA</h2>
<ul><li>Sal de cocina: ${r(`NaCl`)}</li><li>Agua: ${r(`H${B('2')}O`)}</li><li>Bicarbonato: ${r(`NaHCO${B('3')}`)}</li><li>Lejía: ${r('NaClO')} en agua</li></ul>
<h3>${v('¿FÍSICO O QUÍMICO?')}</h3>
<p>1. Se derrite un helado</p><p>2. Se quema un papel</p><p>3. Se oxida un clavo</p>`,
  `<h2>MÉTODO CIENTÍFICO</h2>
<figure data-dibujo="metodo"></figure>
<h3>${v('EJEMPLO:')}</h3>
<ul><li>${a('El clavo mojado se pone rojizo')}</li><li>${a('¿Por qué se oxida?')}</li><li>${a('Porque lo tocan el agua y el aire')}</li><li>${a('Un clavo seco y otro mojado, por 5 días')}</li><li>${a('Solo se oxidó el mojado')}</li></ul>
<h3>${v('PARA TU CUADERNO')}</h3>
<p>Piensa en otro ejemplo de tu casa y escribe sus cinco pasos.</p>`] }];
