/**
 * Construcción de la aplicación para las pruebas mediante la raíz de composición real
 * (buildContainer), con una base de datos aislada: SQLite en memoria por defecto o un archivo
 * temporal. Nunca se utiliza data/tasks.db.
 */
import { loadConfig } from '../../src/config/env.js';
import { buildContainer } from '../../src/container.js';

/** Registrador que descarta los mensajes, para no ensuciar la salida de las pruebas. */
export const silentLogger = Object.freeze({ error() {} });

/**
 * @param {object} [options]
 * @param {string} [options.dbPath] Ruta de la base (por defecto, ':memory:').
 * @param {import('../../src/contracts/task.repository.js').TaskRepository} [options.taskRepository]
 *   Repositorio alternativo; si se indica, no se invoca la factory.
 * @param {Record<string, string>} [options.env] Variables de entorno adicionales.
 * @param {{ error: Function }} [options.logger]
 */
export async function buildTestContainer({ dbPath = ':memory:', taskRepository, env = {}, logger = silentLogger } = {}) {
  const config = loadConfig({ NODE_ENV: 'test', DB_PROVIDER: 'sqlite', DB_PATH: dbPath, ...env });
  return buildContainer(config, { taskRepository, logger });
}
