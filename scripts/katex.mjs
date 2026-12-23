/* Copia KaTeX (con el paquete de química) a assets/vendor/katex. Uso: npm run katex, solo al cambiar de versión. */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const de = 'node_modules/katex/', a = 'assets/vendor/katex/';
rmSync(a, { recursive: true, force: true }); mkdirSync(`${a}fonts`, { recursive: true });
cpSync(`${de}dist/katex.min.js`, `${a}katex.min.js`);
cpSync(`${de}dist/contrib/mhchem.min.js`, `${a}mhchem.min.js`);
cpSync(`${de}LICENSE`, `${a}LICENSE`);
// Todos los navegadores de hoy leen woff2: las otras letras solo pesarían
writeFileSync(`${a}katex.min.css`, readFileSync(`${de}dist/katex.min.css`, 'utf8').replace(/,url\([^)]+\.(?:woff|ttf)\) format\("[^"]+"\)/g, ''));
for (const f of readdirSync(`${de}dist/fonts`).filter((x) => x.endsWith('.woff2'))) cpSync(`${de}dist/fonts/${f}`, `${a}fonts/${f}`);
