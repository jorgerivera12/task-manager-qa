/**
 * Contrato del repositorio de tareas (patrón Repository).
 *
 * Define las operaciones de persistencia que necesita la lógica de negocio, sin referencia a
 * ninguna tecnología concreta. Los servicios dependen de este contrato y no de una
 * implementación (principio de inversión de dependencias). Todas las operaciones son
 * asíncronas para admitir motores con controladores asíncronos sin modificar a los consumidores.
 *
 * Reglas comunes a toda implementación:
 * - Los métodos devuelven copias de los datos; modificar el objeto devuelto no altera lo almacenado.
 * - Los fallos del almacenamiento se traducen a errores de aplicación (`DataIntegrityError`,
 *   `PersistenceError`); nunca se propagan errores específicos del motor.
 * - Las implementaciones no validan reglas de negocio: reciben datos ya validados por el servicio.
 */
import { NotImplementedError } from '../errors/app-error.js';

/**
 * @typedef {'pending'|'in_progress'|'completed'} TaskStatus
 */

/**
 * @typedef {object} Task
 * @property {string} id Identificador único (UUID).
 * @property {string} title Título sin espacios laterales (3 a 100 caracteres).
 * @property {string|null} description Descripción opcional (hasta 500 caracteres).
 * @property {TaskStatus} status Estado actual.
 * @property {string} createdAt Fecha de creación en formato ISO 8601 (UTC).
 * @property {string} updatedAt Fecha de la última modificación en formato ISO 8601 (UTC).
 */

/**
 * @typedef {object} TaskFilters
 * @property {TaskStatus} [status] Si se indica, solo se devuelven las tareas con ese estado.
 */

/** Métodos que toda implementación debe proporcionar. */
export const TASK_REPOSITORY_METHODS = Object.freeze([
  'create',
  'findAll',
  'findById',
  'updateStatus',
  'delete',
  'close',
]);

/**
 * Clase base abstracta. JavaScript no tiene interfaces nativas, por lo que el contrato se
 * expresa con esta clase, la documentación JSDoc y una suite de pruebas de contrato reutilizable.
 */
export class TaskRepository {
  constructor() {
    if (new.target === TaskRepository) {
      throw new TypeError('TaskRepository es un contrato abstracto y no puede instanciarse directamente.');
    }
  }

  /**
   * Almacena una tarea nueva.
   * @param {Task} task Tarea completa construida por el servicio.
   * @returns {Promise<Task>} La tarea almacenada.
   * @throws {DataIntegrityError} Si el identificador ya existe o se viola una restricción.
   */
  async create(task) {
    throw notImplemented(this, 'create');
  }

  /**
   * Devuelve las tareas en orden de creación (de la más antigua a la más reciente).
   * @param {TaskFilters} [filters]
   * @returns {Promise<Task[]>}
   */
  async findAll(filters = {}) {
    throw notImplemented(this, 'findAll');
  }

  /**
   * @param {string} id
   * @returns {Promise<Task|null>} La tarea, o `null` si no existe.
   */
  async findById(id) {
    throw notImplemented(this, 'findById');
  }

  /**
   * Cambia el estado de una tarea y registra la fecha de modificación.
   * La fecha la calcula el servicio, de modo que la regla de negocio no depende del motor.
   * @param {string} id
   * @param {TaskStatus} status
   * @param {string} updatedAt Fecha de modificación en formato ISO 8601 (UTC).
   * @returns {Promise<Task|null>} La tarea actualizada, o `null` si no existe.
   */
  async updateStatus(id, status, updatedAt) {
    throw notImplemented(this, 'updateStatus');
  }

  /**
   * @param {string} id
   * @returns {Promise<boolean>} `true` si la tarea existía y fue eliminada; `false` si no existía.
   */
  async delete(id) {
    throw notImplemented(this, 'delete');
  }

  /**
   * Libera los recursos del almacenamiento (conexiones, archivos). Es idempotente.
   * Las implementaciones sin recursos pueden conservar este comportamiento por defecto.
   * @returns {Promise<void>}
   */
  async close() {}
}

/**
 * Verifica que un objeto implementa todos los métodos del contrato. Se usa en los puntos de
 * entrada (servicio y factory) para detectar implementaciones incompletas al construirlas y
 * no en la primera operación.
 *
 * @template T
 * @param {T} candidate
 * @returns {T}
 * @throws {TypeError} Si falta algún método.
 */
export function assertTaskRepository(candidate) {
  const missing = TASK_REPOSITORY_METHODS.filter((method) => typeof candidate?.[method] !== 'function');
  if (missing.length > 0) {
    throw new TypeError(`El repositorio no implementa el contrato TaskRepository. Faltan: ${missing.join(', ')}.`);
  }
  return candidate;
}

function notImplemented(instance, method) {
  return new NotImplementedError(`${instance.constructor.name} no implementa ${method}().`);
}
