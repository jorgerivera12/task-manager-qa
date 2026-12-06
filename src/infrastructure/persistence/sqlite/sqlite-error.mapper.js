/**
 * Traducción de errores de SQLite (node:sqlite) a errores de aplicación.
 *
 * Los consumidores del repositorio solo conocen errores de aplicación. El error original se
 * conserva en `cause` para el diagnóstico interno, pero su mensaje no se expone al cliente.
 * La clasificación usa el código numérico de SQLite (`errcode`), no el texto del mensaje.
 */
import { AppError, DataIntegrityError, PersistenceError } from '../../../errors/app-error.js';

/** Códigos primarios de resultado de SQLite (https://www.sqlite.org/rescode.html). */
export const SQLITE_CODES = Object.freeze({
  BUSY: 5,
  LOCKED: 6,
  READONLY: 8,
  IOERR: 10,
  CORRUPT: 11,
  FULL: 13,
  CANTOPEN: 14,
  CONSTRAINT: 19,
  NOTADB: 26,
});

const PERSISTENCE_MESSAGES = new Map([
  [SQLITE_CODES.READONLY, 'La base de datos no admite operaciones de escritura.'],
  [SQLITE_CODES.BUSY, 'La base de datos está ocupada por otra operación.'],
  [SQLITE_CODES.LOCKED, 'La base de datos está ocupada por otra operación.'],
  [SQLITE_CODES.IOERR, 'Se produjo un error de entrada/salida en el almacenamiento.'],
  [SQLITE_CODES.FULL, 'No hay espacio suficiente en el almacenamiento.'],
  [SQLITE_CODES.CANTOPEN, 'No se pudo abrir el archivo de la base de datos.'],
  [SQLITE_CODES.CORRUPT, 'El archivo de la base de datos está dañado o no tiene un formato válido.'],
  [SQLITE_CODES.NOTADB, 'El archivo de la base de datos está dañado o no tiene un formato válido.'],
]);

/**
 * Indica si el error proviene de node:sqlite.
 * @param {unknown} error
 * @returns {boolean}
 */
export function isSqliteError(error) {
  return error?.code === 'ERR_SQLITE_ERROR' && Number.isInteger(error?.errcode);
}

/**
 * Convierte cualquier error producido en la capa SQLite en un error de aplicación.
 *
 * @param {unknown} error Error original.
 * @param {string} [fallbackMessage] Mensaje para errores no clasificados.
 * @returns {AppError}
 */
export function translateSqliteError(error, fallbackMessage = 'No se pudo completar la operación de persistencia.') {
  if (error instanceof AppError) return error;

  if (!isSqliteError(error)) {
    return new PersistenceError(fallbackMessage, { cause: error });
  }

  // El código extendido (p. ej. 275 = CHECK, 1555 = PRIMARY KEY) contiene el primario en el byte bajo.
  const primaryCode = error.errcode & 0xff;

  if (primaryCode === SQLITE_CODES.CONSTRAINT) {
    return new DataIntegrityError('La operación viola una restricción de integridad de los datos.', { cause: error });
  }

  return new PersistenceError(PERSISTENCE_MESSAGES.get(primaryCode) ?? fallbackMessage, { cause: error });
}
