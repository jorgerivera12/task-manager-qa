/**
 * VA-02 — La misma suite de contrato se ejecuta, sin modificaciones, con InMemoryTaskRepository.
 */
import { InMemoryTaskRepository } from '../support/in-memory-task.repository.js';
import { runTaskRepositoryContract } from './task-repository.contract.js';

describe('VA-02 — Contrato con InMemoryTaskRepository', () => {
  runTaskRepositoryContract('InMemoryTaskRepository', () => new InMemoryTaskRepository());
});
