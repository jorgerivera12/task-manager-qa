/**
 * VA-01 — La suite de contrato se ejecuta con SqliteTaskRepository sobre SQLite en memoria.
 */
import { createTaskRepository } from '../../src/infrastructure/persistence/repository.factory.js';
import { runTaskRepositoryContract } from './task-repository.contract.js';

describe('VA-01 — Contrato con SqliteTaskRepository (:memory:)', () => {
  runTaskRepositoryContract('SqliteTaskRepository', () =>
    createTaskRepository({ db: { provider: 'sqlite', path: ':memory:' } }),
  );
});
