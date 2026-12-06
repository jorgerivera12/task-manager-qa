/**
 * Estados permitidos para una tarea.
 * Esta lista es la fuente de verdad de la aplicación; la restricción CHECK del esquema
 * SQLite debe coincidir con ella (se verifica con una prueba automatizada).
 */
export const TASK_STATUS = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
});

/** Lista inmutable de los valores válidos, en orden de avance. */
export const TASK_STATUSES = Object.freeze(Object.values(TASK_STATUS));

/** Estado con el que se crea toda tarea nueva. */
export const DEFAULT_TASK_STATUS = TASK_STATUS.PENDING;

/**
 * @param {unknown} value
 * @returns {value is 'pending'|'in_progress'|'completed'}
 */
export function isTaskStatus(value) {
  return typeof value === 'string' && TASK_STATUSES.includes(value);
}
