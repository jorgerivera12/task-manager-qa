/**
 * Apertura, configuración y cierre de la conexión SQLite.
 *
 * Política ante archivos dañados: la base de datos nunca se elimina, renombra ni sobrescribe
 * automáticamente. Si el archivo no es una base válida, la apertura falla con un
 * PersistenceError y el archivo queda intacto para su diagnóstico manual.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { translateSqliteError } from './sqlite-error.mapper.js';

export const IN_MEMORY_PATH = ':memory:';

/** Versión del esquema que crea schema.sql (se registra en PRAGMA user_version). */
export const SCHEMA_VERSION = 1;

const SCHEMA_SQL = readFileSync(join(import.meta.dirname, 'schema.sql'), 'utf8');

/**
 * Abre (o crea) la base de datos, aplica la configuración y crea el esquema si es nueva.
 *
 * @param {string} path Ruta del archivo o ':memory:'.
 * @returns {DatabaseSync} Conexión abierta y lista para usar.
 * @throws {import('../../../errors/app-error.js').PersistenceError} Si no se puede abrir o el archivo está dañado.
 */
export function openDatabase(path) {
  let db;
  try {
    const inMemory = path === IN_MEMORY_PATH;
    if (!inMemory) mkdirSync(dirname(path), { recursive: true });

    db = new DatabaseSync(path);
    configureConnection(db, inMemory);
    applySchema(db);
    return db;
  } catch (error) {
    closeQuietly(db);
    throw translateSqliteError(error, 'No se pudo abrir la base de datos.');
  }
}

/**
 * Cierra la conexión si sigue abierta. Es idempotente.
 * @param {DatabaseSync|undefined} db
 */
export function closeDatabase(db) {
  if (db?.isOpen) db.close();
}

/**
 * Configuración por conexión (no modifica el contenido de la base de datos):
 * - journal_mode = DELETE (diario de reversión): una transacción interrumpida se descarta al
 *   reabrir la base, y abrir un archivo sin permiso de escritura no crea archivos auxiliares.
 *   En modo WAL, SQLite crea -wal y -shm con los permisos de la base y, si esta no admite
 *   escritura, no los elimina al cerrar, lo que impedía recuperar la escritura al restaurar el
 *   permiso del archivo (DEF-01, docs/defectos.md).
 * - synchronous = FULL: prioriza la durabilidad de cada transacción confirmada frente al rendimiento.
 * - busy_timeout: espera hasta 5 s si otra conexión mantiene un bloqueo.
 */
function configureConnection(db, inMemory) {
  if (!inMemory) db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('PRAGMA synchronous = FULL;');
  db.exec('PRAGMA busy_timeout = 5000;');
}

/**
 * Crea el esquema solo en bases nuevas (user_version = 0), dentro de una transacción.
 * En una base ya inicializada no se escribe nada, lo que permite abrirla aunque el
 * archivo no admita escritura (las lecturas siguen disponibles).
 */
function applySchema(db) {
  const { user_version: currentVersion } = db.prepare('PRAGMA user_version;').get();
  if (currentVersion >= SCHEMA_VERSION) return;

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec(SCHEMA_SQL);
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION};`);
    db.exec('COMMIT;');
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK;');
    throw error;
  }
}

function closeQuietly(db) {
  try {
    closeDatabase(db);
  } catch {
    // La conexión ya no es utilizable; el error original es el que se informa.
  }
}
