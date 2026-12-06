/**
 * Lógica de negocio de la gestión de tareas.
 *
 * Depende únicamente del contrato TaskRepository (inversión de dependencias): no conoce el
 * motor de persistencia ni ejecuta consultas. El repositorio, el generador de identificadores
 * y el reloj se inyectan por el constructor, lo que permite probar el servicio con dobles.
 */
import { randomUUID } from 'node:crypto';
import { DEFAULT_TASK_STATUS } from '../constants/task-status.js';
import { assertTaskRepository } from '../contracts/task.repository.js';
import { NotFoundError } from '../errors/app-error.js';
import { validateCreateTaskInput, validateStatusInput, validateTaskFilters } from '../validators/task.validator.js';

/** @typedef {import('../contracts/task.repository.js').Task} Task */

export class TaskService {
  /** @type {import('../contracts/task.repository.js').TaskRepository} */
  #repository;
  #generateId;
  #now;

  /**
   * @param {import('../contracts/task.repository.js').TaskRepository} repository Implementación del contrato.
   * @param {object} [options]
   * @param {() => string} [options.generateId] Generador de identificadores (por defecto, UUID v4).
   * @param {() => Date} [options.now] Reloj (por defecto, la fecha actual del sistema).
   */
  constructor(repository, { generateId = randomUUID, now = () => new Date() } = {}) {
    this.#repository = assertTaskRepository(repository);
    this.#generateId = generateId;
    this.#now = now;
  }

  /**
   * @param {unknown} input Datos recibidos del cliente.
   * @returns {Promise<Task>}
   */
  async createTask(input) {
    const { title, description } = validateCreateTaskInput(input);
    const timestamp = this.#timestamp();
    return this.#repository.create({
      id: this.#generateId(),
      title,
      description,
      status: DEFAULT_TASK_STATUS,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  /**
   * @param {unknown} [filters] Filtros recibidos del cliente.
   * @returns {Promise<Task[]>}
   */
  async listTasks(filters) {
    return this.#repository.findAll(validateTaskFilters(filters));
  }

  /**
   * @param {string} id
   * @returns {Promise<Task>}
   * @throws {NotFoundError}
   */
  async getTask(id) {
    const task = await this.#repository.findById(id);
    if (task === null) throw notFound(id);
    return task;
  }

  /**
   * @param {string} id
   * @param {unknown} input Datos recibidos del cliente.
   * @returns {Promise<Task>}
   * @throws {NotFoundError}
   */
  async updateTaskStatus(id, input) {
    const { status } = validateStatusInput(input);
    const task = await this.#repository.updateStatus(id, status, this.#timestamp());
    if (task === null) throw notFound(id);
    return task;
  }

  /**
   * @param {string} id
   * @returns {Promise<void>}
   * @throws {NotFoundError}
   */
  async deleteTask(id) {
    const deleted = await this.#repository.delete(id);
    if (!deleted) throw notFound(id);
  }

  #timestamp() {
    return this.#now().toISOString();
  }
}

function notFound(id) {
  return new NotFoundError('No existe una tarea con el identificador indicado.', { details: { id } });
}
