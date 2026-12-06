/**
 * VA-05 — Inspección automatizada de las reglas de dependencia (docs/arquitectura.md, sección 3).
 * VA-06 (inspección) — La factory de repositorios solo se utiliza en el punto de composición.
 *
 * Analiza el código fuente de src/ sin ejecutarlo: lee cada archivo, extrae sus importaciones
 * (estáticas y dinámicas) y comprueba dónde aparecen node:sqlite y las sentencias SQL.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const SRC = resolve(import.meta.dirname, '..', '..', 'src');
const SQLITE_DIR = 'infrastructure/persistence/sqlite/';
const INFRASTRUCTURE_DIR = 'infrastructure/';
const COMPOSITION_ROOT = 'container.js';
const FACTORY = 'infrastructure/persistence/repository.factory.js';

const IMPORT_PATTERN = /(?:^\s*import\s[^'"]*?from\s*|^\s*import\s*|import\(\s*)['"]([^'"]+)['"]/gm;
const SQL_PATTERN = /\b(SELECT\s.+\sFROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+(TABLE|INDEX)|PRAGMA)\b/;

/** Lista recursiva de archivos .js y .sql de src/, con rutas relativas en formato POSIX. */
function listSourceFiles(dir = SRC) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.(js|sql)$/.test(entry.name) ? [relative(SRC, full).split(sep).join('/')] : [];
  });
}

/** Importaciones de un archivo: módulos nativos tal cual y rutas relativas resueltas respecto a src/. */
function importsOf(file) {
  const code = readFileSync(join(SRC, file), 'utf8');
  return [...code.matchAll(IMPORT_PATTERN)].map(([, specifier]) =>
    specifier.startsWith('.') ? relative(SRC, resolve(SRC, dirname(file), specifier)).split(sep).join('/') : specifier,
  );
}

/** Código sin comentarios, para no confundir la documentación con código. */
function codeWithoutComments(file) {
  return readFileSync(join(SRC, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*(\/\/|--).*$/gm, '');
}

const files = listSourceFiles();
const jsFiles = files.filter((file) => file.endsWith('.js'));

describe('VA-05 — Reglas de dependencia entre capas', () => {
  test('la inspección encuentra los módulos de todas las capas', () => {
    expect(jsFiles).toEqual(
      expect.arrayContaining([
        'services/task.service.js',
        'controllers/task.controller.js',
        'routes/tasks.routes.js',
        FACTORY,
        `${SQLITE_DIR}sqlite-task.repository.js`,
        COMPOSITION_ROOT,
      ]),
    );
  });

  test('node:sqlite solo se importa dentro de la capa SQLite', () => {
    const violations = jsFiles.filter((file) => importsOf(file).includes('node:sqlite') && !file.startsWith(SQLITE_DIR));
    expect(violations).toEqual([]);
  });

  test('las sentencias SQL solo aparecen dentro de la capa SQLite', () => {
    const violations = files.filter((file) => !file.startsWith(SQLITE_DIR) && SQL_PATTERN.test(codeWithoutComments(file)));
    expect(violations).toEqual([]);
  });

  test('fuera de la infraestructura, solo container.js la importa, y únicamente a través de la factory', () => {
    const importsOfInfrastructure = jsFiles
      .filter((file) => !file.startsWith(INFRASTRUCTURE_DIR))
      .flatMap((file) => importsOf(file).filter((target) => target.startsWith(INFRASTRUCTURE_DIR)).map((target) => `${file} -> ${target}`));

    expect(importsOfInfrastructure).toEqual([`${COMPOSITION_ROOT} -> ${FACTORY}`]);
  });

  test('el servicio solo depende de contratos, constantes, errores, validadores y módulos nativos', () => {
    const allowed = /^(node:|contracts\/|constants\/|errors\/|validators\/)/;
    const disallowed = importsOf('services/task.service.js').filter((target) => !allowed.test(target));
    expect(disallowed).toEqual([]);
  });
});

describe('VA-06 — Punto único de composición', () => {
  test('createTaskRepository solo se referencia en container.js fuera de la infraestructura', () => {
    const references = jsFiles.filter(
      (file) => !file.startsWith(INFRASTRUCTURE_DIR) && /\bcreateTaskRepository\b/.test(codeWithoutComments(file)),
    );
    expect(references).toEqual([COMPOSITION_ROOT]);
  });
});
