/* Saca UNA intranet a una carpeta independiente, lista para subir a otro repositorio.
   Uso: npm run separar -- respaldo-colegio.json ../intranet-colegio
   La copia lleva el código del sistema y la marca de esa intranet, sin el panel central ni la lista de las demás.
   Los datos NO van dentro del código (son personales): quedan en datos/, fuera de git, y se cargan desde el ingreso. */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [respaldo, destinoArg] = process.argv.slice(2);
const salir = (m) => { console.error(`✗ ${m}`); process.exit(1); };
if (!respaldo || !destinoArg) salir('Uso: npm run separar -- respaldo-colegio.json ../intranet-colegio');

let r;
try { r = JSON.parse(readFileSync(resolve(respaldo), 'utf8')); } catch (e) { salir(`No se pudo leer ${respaldo}: ${e.message}`); }
if (r?.formato !== 'intranet-respaldo' || r.version !== 1 || !r.intranet?.id || !r.datos) salir('El archivo no es un respaldo del panel central.');
const x = r.intranet;
const destino = resolve(destinoArg);
if (existsSync(destino) && readdirSync(destino).length) salir(`La carpeta ${destino} ya tiene archivos. Elige una carpeta nueva.`);
if (!relative(raiz, destino).startsWith('..')) salir('La carpeta de destino debe estar fuera de este proyecto.');

// 1. Código, sin lo que es solo de la plataforma
const FUERA = new Set(['node_modules', '.git', 'datos', 'plataforma.html', 'scripts/separar.mjs', 'src/ts/plataforma.ts', 'src/scss/plataforma.scss', 'assets/js/plataforma.js', 'assets/css/plataforma.css', 'README.md', 'movil.html']);
if (!['estrellas', 'profesor'].includes(x.id)) FUERA.add('logo.png');
mkdirSync(destino, { recursive: true });
for (const n of readdirSync(raiz)) {
  if (FUERA.has(n) || /^respaldo-.*\.json$/.test(n)) continue;
  cpSync(join(raiz, n), join(destino, n), { recursive: true, filter: (s) => !FUERA.has(relative(raiz, s).replaceAll('\\', '/')) });
}

// 2. Esta es su única intranet. El DNI de quien la administra viaja en los datos, no en el código
const guardado = !!r.datos['ef-usuarios-v2'];
const fija = { ...x, estado: 'activa', dominios: [], admin: guardado ? { ...x.admin, dni: '' } : x.admin };
writeFileSync(join(destino, 'src/ts/core/fija.ts'), `/* Intranet independiente: ${x.corto.replaceAll('*/', '')}. */\nimport type { Intranet } from './intranet';\n\nexport const FIJA: Intranet | null = ${JSON.stringify(fija, null, 2)};\n`);
writeFileSync(join(destino, 'src/ts/core/intranets-base.ts'), `import type { Intranet } from './intranet';\n\nexport const INTRANETS_BASE: Intranet[] = [];\n`);

// 3. Marca en las páginas (para quien las vea sin JavaScript y en los buscadores)
const html = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
for (const n of readdirSync(destino).filter((f) => f.endsWith('.html'))) {
  const p = join(destino, n); let s = readFileSync(p, 'utf8').replace(/(<title>[^<]*?)(Las )?Estrellas del Futuro/, (_, a) => a + html(x.corto));
  if (x.id !== 'estrellas') s = s.replace('<link rel="icon" href="logo.png">', '<link rel="icon" href="data:,">').replaceAll('<img src="logo.png" alt=""', '<img alt=""');
  writeFileSync(p, s);
}

// 4. Proyecto propio
const pkg = JSON.parse(readFileSync(join(destino, 'package.json'), 'utf8'));
pkg.name = `intranet-${x.codigo}`; pkg.version = '1.0.0'; pkg.description = `Intranet · ${x.corto}`; delete pkg.scripts.separar;
for (const k of Object.keys(pkg.scripts)) pkg.scripts[k] = pkg.scripts[k].replace(' src/ts/plataforma.ts', '');
writeFileSync(join(destino, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
const lock = JSON.parse(readFileSync(join(destino, 'package-lock.json'), 'utf8'));
lock.name = pkg.name; lock.version = pkg.version; if (lock.packages?.['']) Object.assign(lock.packages[''], { name: pkg.name, version: pkg.version });
writeFileSync(join(destino, 'package-lock.json'), `${JSON.stringify(lock, null, 2)}\n`);
writeFileSync(join(destino, '.gitignore'), 'node_modules/\n.DS_Store\n# Datos personales: no subir al repositorio\ndatos/\n');
mkdirSync(join(destino, 'datos'));
writeFileSync(join(destino, 'datos/respaldo.json'), JSON.stringify({ ...r, intranet: { ...x, estado: 'activa' } }, null, 2));
writeFileSync(join(destino, 'README.md'), `# ${x.corto}\n\nIntranet independiente.\n\n\`\`\`bash\nnpm install\nnpm run build\n\`\`\`\n\n1. Sube esta carpeta a su propio repositorio. \`datos/\` no se sube: contiene datos personales.\n2. Publica la carpeta y abre \`index.html\`.\n3. La primera vez, en el ingreso, usa **Cargar los datos de esta intranet** y elige \`datos/respaldo.json\`.\n`);

// 5. Compilar para que la copia quede lista
console.log('Instalando y compilando la copia…');
try {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(npm, ['ci', '--silent'], { cwd: destino, stdio: 'inherit', shell: process.platform === 'win32' });
  execFileSync(npm, ['run', '--silent', 'build'], { cwd: destino, stdio: 'inherit', shell: process.platform === 'win32' });
} catch { rmSync(join(destino, 'assets/js'), { recursive: true, force: true }); salir(`La copia quedó en ${destino}, pero no compiló. Revisa el error de arriba y ejecuta "npm install" y "npm run build" ahí.`); }
console.log(`✓ ${x.corto} quedó en ${destino}\n  Datos: datos/respaldo.json (no se sube al repositorio)`);
