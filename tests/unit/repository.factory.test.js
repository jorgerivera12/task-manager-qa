/**
 * VA-06 (factory) — Selección del proveedor de persistencia desde un único punto.
 */
import { ConfigurationError } from '../../src/errors/app-error.js';
import { DEFAULT_PROVIDERS, createTaskRepository } from '../../src/infrastructure/persistence/repository.factory.js';
import { SqliteTaskRepository } from '../../src/infrastructure/persistence/sqlite/sqlite-task.repository.js';
import { InMemoryTaskRepository } from '../support/in-memory-task.repository.js';

describe('VA-06 — Factory de repositorios', () => {
  test('registra únicamente el proveedor sqlite', () => {
    expect(Object.keys(DEFAULT_PROVIDERS)).toEqual(['sqlite']);
  });

  test('devuelve un SqliteTaskRepository para DB_PROVIDER=sqlite', async () => {
    const repository = await createTaskRepository({ db: { provider: 'sqlite', path: ':memory:' } });
    try {
      expect(repository).toBeInstanceOf(SqliteTaskRepository);
    } finally {
      await repository.close();
    }
  });

  test.each([
    ['proveedor no registrado', { db: { provider: 'postgres', path: ':memory:' } }],
    ['proveedor ausente', { db: { path: ':memory:' } }],
    ['sin configuración', undefined],
    ['nombre heredado de Object.prototype', { db: { provider: 'toString', path: ':memory:' } }],
  ])('lanza ConfigurationError: %s', async (_label, config) => {
    await expect(createTaskRepository(config)).rejects.toBeInstanceOf(ConfigurationError);
  });

  test('acepta un registro alternativo de proveedores (extensibilidad)', async () => {
    const fake = new InMemoryTaskRepository();
    const providers = { memoria: async () => fake };

    await expect(createTaskRepository({ db: { provider: 'memoria' } }, { providers })).resolves.toBe(fake);
  });

  test('rechaza un proveedor que devuelve una implementación incompleta', async () => {
    const providers = { incompleto: async () => ({ create() {} }) };

    await expect(createTaskRepository({ db: { provider: 'incompleto' } }, { providers })).rejects.toThrow(TypeError);
  });
});
