/**
 * VF-02 — Una base de datos dañada no se elimina ni se sobrescribe: la apertura falla de forma
 * controlada y el archivo queda intacto.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { PersistenceError } from '../../src/errors/app-error.js';
import { createTaskRepository } from '../../src/infrastructure/persistence/repository.factory.js';
import { buildTestContainer } from '../support/build-test-app.js';
import { createTempDir, sha256 } from '../support/temp-db.js';

describe('VF-02 — Base de datos dañada', () => {
  let temp;

  beforeEach(() => {
    temp = createTempDir();
    writeFileSync(temp.dbPath, 'contenido que no es una base de datos SQLite\n'.repeat(200));
  });

  afterEach(() => {
    temp.cleanup();
  });

  test('la factory y la composición fallan con PersistenceError sin modificar el archivo', async () => {
    const hashBefore = sha256(temp.dbPath);
    const filesBefore = readdirSync(temp.dir).sort();

    await expect(createTaskRepository({ db: { provider: 'sqlite', path: temp.dbPath } })).rejects.toBeInstanceOf(PersistenceError);
    await expect(buildTestContainer({ dbPath: temp.dbPath })).rejects.toMatchObject({
      code: 'PERSISTENCE_ERROR',
      message: expect.not.stringMatching(/sqlite/i),
    });

    expect(sha256(temp.dbPath)).toBe(hashBefore);
    expect(readdirSync(temp.dir).sort()).toEqual(filesBefore);
  });
});
