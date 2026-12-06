/**
 * VF-01 — Traducción de errores del motor SQLite a errores de aplicación.
 */
import { DatabaseSync } from 'node:sqlite';
import { AppError, DataIntegrityError, NotFoundError, PersistenceError } from '../../src/errors/app-error.js';
import { translateSqliteError } from '../../src/infrastructure/persistence/sqlite/sqlite-error.mapper.js';

/** Error con la misma forma que los que produce node:sqlite. */
function sqliteError(errcode) {
  return Object.assign(new Error(`SQLITE mensaje original (${errcode})`), { code: 'ERR_SQLITE_ERROR', errcode });
}

describe('VF-01 — Traducción de errores del motor', () => {
  test.each([
    [275, 'CONSTRAINT_CHECK'],
    [1555, 'CONSTRAINT_PRIMARYKEY'],
    [1299, 'CONSTRAINT_NOTNULL'],
  ])('el código %i (%s) produce DataIntegrityError', (errcode) => {
    const original = sqliteError(errcode);
    const translated = translateSqliteError(original);

    expect(translated).toBeInstanceOf(DataIntegrityError);
    expect(translated.code).toBe('DATA_INTEGRITY_ERROR');
    expect(translated.cause).toBe(original);
    expect(translated.message).not.toMatch(/sqlite/i);
  });

  test.each([
    [8, 'READONLY', 'no admite operaciones de escritura'],
    [5, 'BUSY', 'ocupada'],
    [6, 'LOCKED', 'ocupada'],
    [10, 'IOERR', 'entrada/salida'],
    [13, 'FULL', 'espacio'],
    [14, 'CANTOPEN', 'No se pudo abrir'],
    [11, 'CORRUPT', 'dañado'],
    [26, 'NOTADB', 'dañado'],
  ])('el código %i (%s) produce PersistenceError con un mensaje propio', (errcode, _name, fragment) => {
    const original = sqliteError(errcode);
    const translated = translateSqliteError(original);

    expect(translated).toBeInstanceOf(PersistenceError);
    expect(translated.code).toBe('PERSISTENCE_ERROR');
    expect(translated.message).toContain(fragment);
    expect(translated.message).not.toMatch(/sqlite/i);
    expect(translated.cause).toBe(original);
  });

  test('un error ajeno al motor produce PersistenceError con el mensaje genérico', () => {
    const original = new Error('EACCES: permission denied');
    const translated = translateSqliteError(original);

    expect(translated).toBeInstanceOf(PersistenceError);
    expect(translated.message).toBe('No se pudo completar la operación de persistencia.');
    expect(translated.cause).toBe(original);
  });

  test('un AppError se devuelve sin cambios', () => {
    const appError = new NotFoundError('No existe.');
    expect(translateSqliteError(appError)).toBe(appError);
    expect(appError).toBeInstanceOf(AppError);
  });

  test('reconoce un error real de node:sqlite', () => {
    const db = new DatabaseSync(':memory:');
    db.exec("CREATE TABLE t (estado TEXT CHECK (estado IN ('a')))");
    let original;
    try {
      db.prepare('INSERT INTO t VALUES (?)').run('b');
    } catch (error) {
      original = error;
    } finally {
      db.close();
    }

    const translated = translateSqliteError(original);
    expect(translated).toBeInstanceOf(DataIntegrityError);
    expect(translated.cause).toBe(original);
  });
});
