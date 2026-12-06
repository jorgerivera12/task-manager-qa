/**
 * Factory de repositorios: único lugar donde se decide qué implementación de persistencia
 * se utiliza, a partir de la configuración (DB_PROVIDER).
 *
 * Para incorporar un nuevo proveedor basta con implementar el contrato TaskRepository en
 * src/infrastructure/persistence/<proveedor>/ y registrar aquí su constructor. Ningún otro
 * módulo de la aplicación contiene condiciones específicas del motor.
 *
 * La creación es asíncrona por dos motivos: cada proveedor se carga con import() solo si se
 * selecciona (un controlador no instalado no impide arrancar con otro proveedor), y los
 * motores cliente-servidor necesitan conectarse de forma asíncrona.
 */
import { assertTaskRepository } from '../../contracts/task.repository.js';
import { ConfigurationError } from '../../errors/app-error.js';

/**
 * @typedef {(dbConfig: { provider: string, path: string }) => Promise<import('../../contracts/task.repository.js').TaskRepository>} RepositoryProvider
 */

/** Registro de proveedores disponibles. */
export const DEFAULT_PROVIDERS = Object.freeze({
  /** @type {RepositoryProvider} */
  sqlite: async ({ path }) => {
    const [{ openDatabase }, { SqliteTaskRepository }] = await Promise.all([
      import('./sqlite/database.js'),
      import('./sqlite/sqlite-task.repository.js'),
    ]);
    return new SqliteTaskRepository(openDatabase(path));
  },
});

/**
 * Crea el repositorio de tareas indicado por la configuración.
 *
 * @param {import('../../config/env.js').AppConfig} config Configuración de la aplicación.
 * @param {object} [options]
 * @param {Readonly<Record<string, RepositoryProvider>>} [options.providers] Registro de proveedores
 *   (por defecto, DEFAULT_PROVIDERS). Permite verificar la extensibilidad con proveedores de prueba.
 * @returns {Promise<import('../../contracts/task.repository.js').TaskRepository>}
 * @throws {ConfigurationError} Si el proveedor no está registrado.
 */
export async function createTaskRepository(config, { providers = DEFAULT_PROVIDERS } = {}) {
  const provider = config?.db?.provider;

  if (typeof provider !== 'string' || !Object.hasOwn(providers, provider)) {
    throw new ConfigurationError(
      `Proveedor de persistencia no soportado: "${provider}". Disponibles: ${Object.keys(providers).join(', ')}.`,
    );
  }

  const repository = await providers[provider](config.db);
  return assertTaskRepository(repository);
}
