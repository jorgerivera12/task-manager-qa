/**
 * Implementación en memoria del contrato TaskRepository, usada como doble de prueba.
 *
 * Demuestra que la persistencia es sustituible: el servicio y la API funcionan con esta
 * implementación sin modificar su código. Se ubica en tests/ porque no es un proveedor de
 * producción.
 */
import { TaskRepository } from '../../src/contracts/task.repository.js';
import { DataIntegrityError } from '../../src/errors/app-error.js';

export class InMemoryTaskRepository extends TaskRepository {
  /** El orden de inserción de Map conserva el orden de creación. */
  #tasks = new Map();

  async create(task) {
    if (this.#tasks.has(task.id)) {
      throw new DataIntegrityError('La operación viola una restricción de integridad de los datos.');
    }
    const stored = { ...task, description: task.description ?? null };
    this.#tasks.set(stored.id, stored);
    return { ...stored };
  }

  async findAll(filters = {}) {
    return [...this.#tasks.values()]
      .filter((task) => filters.status === undefined || task.status === filters.status)
      .map((task) => ({ ...task }));
  }

  async findById(id) {
    const task = this.#tasks.get(id);
    return task === undefined ? null : { ...task };
  }

  async updateStatus(id, status, updatedAt) {
    const task = this.#tasks.get(id);
    if (task === undefined) return null;
    const updated = { ...task, status, updatedAt };
    this.#tasks.set(id, updated);
    return { ...updated };
  }

  async delete(id) {
    return this.#tasks.delete(id);
  }
}
