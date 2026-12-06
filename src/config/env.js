/**
 * Configuración centralizada de la aplicación.
 *
 * Es el único módulo que lee variables de entorno. El resto de la aplicación recibe el
 * objeto de configuración ya validado. No contiene lógica específica de ningún motor de
 * base de datos: el proveedor indicado en DB_PROVIDER lo valida la factory de persistencia.
 */
import { isAbsolute, resolve } from 'node:path';
import { ConfigurationError } from '../errors/app-error.js';

/** Raíz del proyecto, usada para resolver rutas relativas de forma independiente del cwd. */
export const PROJECT_ROOT = resolve(import.meta.dirname, '..', '..');

/** Valor especial que indica una base de datos en memoria. */
export const IN_MEMORY_DB_PATH = ':memory:';

export const NODE_ENVS = Object.freeze(['development', 'test', 'production']);

export const DEFAULTS = Object.freeze({
  PORT: 3000,
  NODE_ENV: 'development',
  DB_PROVIDER: 'sqlite',
  DB_PATH: 'data/tasks.db',
});

/**
 * @typedef {object} AppConfig
 * @property {'development'|'test'|'production'} env
 * @property {number} port
 * @property {{ provider: string, path: string }} db
 */

/**
 * Construye la configuración a partir de un conjunto de variables de entorno.
 * Recibe las variables como parámetro para poder probarla sin modificar process.env.
 *
 * @param {Record<string, string|undefined>} [env=process.env]
 * @returns {Readonly<AppConfig>}
 * @throws {ConfigurationError} Si algún valor es inválido.
 */
export function loadConfig(env = process.env) {
  const nodeEnv = readString(env.NODE_ENV) ?? DEFAULTS.NODE_ENV;
  if (!NODE_ENVS.includes(nodeEnv)) {
    throw new ConfigurationError(
      `NODE_ENV inválido: "${nodeEnv}". Valores permitidos: ${NODE_ENVS.join(', ')}.`,
    );
  }

  return Object.freeze({
    env: nodeEnv,
    port: parsePort(env.PORT),
    db: Object.freeze({
      provider: (readString(env.DB_PROVIDER) ?? DEFAULTS.DB_PROVIDER).toLowerCase(),
      path: resolveDbPath(readString(env.DB_PATH), nodeEnv),
    }),
  });
}

/** Devuelve el texto sin espacios laterales, o undefined si está ausente o vacío. */
function readString(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function parsePort(value) {
  const raw = readString(value);
  if (raw === undefined) return DEFAULTS.PORT;
  const port = Number(raw);
  if (!/^\d+$/.test(raw) || port < 1 || port > 65535) {
    throw new ConfigurationError(`PORT inválido: "${raw}". Debe ser un entero entre 1 y 65535.`);
  }
  return port;
}

/**
 * Resuelve la ruta de la base de datos.
 * - En NODE_ENV=test, si no se indica DB_PATH, se usa una base en memoria para que las
 *   pruebas nunca modifiquen la base de datos real de la aplicación.
 * - Las rutas relativas se resuelven desde la raíz del proyecto.
 */
function resolveDbPath(dbPath, nodeEnv) {
  if (dbPath === undefined) {
    return nodeEnv === 'test' ? IN_MEMORY_DB_PATH : resolve(PROJECT_ROOT, DEFAULTS.DB_PATH);
  }
  if (dbPath === IN_MEMORY_DB_PATH) return dbPath;
  return isAbsolute(dbPath) ? dbPath : resolve(PROJECT_ROOT, dbPath);
}
