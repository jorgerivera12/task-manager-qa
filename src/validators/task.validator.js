/**
 * Validación y normalización de las entradas de la API de tareas.
 *
 * Reglas:
 * - El cuerpo de las peticiones de escritura debe ser un objeto JSON (no un arreglo ni un valor primitivo).
 * - No se admiten campos desconocidos: un campo inesperado (p. ej. `status` al crear) se rechaza
 *   en lugar de ignorarse en silencio.
 * - Las longitudes se cuentan en caracteres Unicode (code points), igual que la función length()
 *   de SQLite, para que la validación de la aplicación y las restricciones del esquema coincidan.
 *
 * Cada función devuelve los datos normalizados o lanza un ValidationError con el detalle de
 * todos los campos inválidos.
 */
import { TASK_STATUSES, isTaskStatus } from '../constants/task-status.js';
import { ValidationError } from '../errors/app-error.js';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 500;

const CREATE_FIELDS = Object.freeze(['title', 'description']);
const STATUS_FIELDS = Object.freeze(['status']);

/**
 * @typedef {{ field: string, message: string }} ValidationIssue
 */

/**
 * Valida los datos para crear una tarea.
 * @param {unknown} body
 * @returns {{ title: string, description: string|null }}
 * @throws {ValidationError}
 */
export function validateCreateTaskInput(body) {
  assertPlainObject(body);
  const issues = unknownFieldIssues(body, CREATE_FIELDS);

  const title = typeof body.title === 'string' ? body.title.trim() : body.title;
  if (title === undefined || title === null) {
    issues.push({ field: 'title', message: 'El título es obligatorio.' });
  } else if (typeof title !== 'string') {
    issues.push({ field: 'title', message: 'El título debe ser un texto.' });
  } else if (!isLengthBetween(title, TITLE_MIN_LENGTH, TITLE_MAX_LENGTH)) {
    issues.push({
      field: 'title',
      message: `El título debe tener entre ${TITLE_MIN_LENGTH} y ${TITLE_MAX_LENGTH} caracteres, sin contar los espacios laterales.`,
    });
  }

  let description = body.description;
  if (description === undefined || description === null) {
    description = null;
  } else if (typeof description !== 'string') {
    issues.push({ field: 'description', message: 'La descripción debe ser un texto.' });
  } else {
    description = description.trim();
    if (description === '') {
      description = null;
    } else if (!isLengthBetween(description, 0, DESCRIPTION_MAX_LENGTH)) {
      issues.push({
        field: 'description',
        message: `La descripción no puede superar ${DESCRIPTION_MAX_LENGTH} caracteres.`,
      });
    }
  }

  throwIfIssues(issues);
  return { title, description };
}

/**
 * Valida los datos para cambiar el estado de una tarea.
 * @param {unknown} body
 * @returns {{ status: 'pending'|'in_progress'|'completed' }}
 * @throws {ValidationError}
 */
export function validateStatusInput(body) {
  assertPlainObject(body);
  const issues = unknownFieldIssues(body, STATUS_FIELDS);

  if (body.status === undefined || body.status === null) {
    issues.push({ field: 'status', message: 'El estado es obligatorio.' });
  } else if (!isTaskStatus(body.status)) {
    issues.push({ field: 'status', message: statusMessage() });
  }

  throwIfIssues(issues);
  return { status: body.status };
}

/**
 * Valida los filtros de consulta del listado. Los parámetros de consulta no reconocidos se ignoran.
 * @param {unknown} query
 * @returns {{ status?: 'pending'|'in_progress'|'completed' }}
 * @throws {ValidationError}
 */
export function validateTaskFilters(query = {}) {
  const status = query?.status;
  if (status === undefined) return {};
  if (!isTaskStatus(status)) {
    throw new ValidationError('Los filtros de consulta no son válidos.', {
      details: [{ field: 'status', message: statusMessage() }],
    });
  }
  return { status };
}

function assertPlainObject(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('El cuerpo de la petición debe ser un objeto JSON.', {
      details: [{ field: 'body', message: 'Se esperaba un objeto JSON.' }],
    });
  }
}

function unknownFieldIssues(body, allowedFields) {
  return Object.keys(body)
    .filter((field) => !allowedFields.includes(field))
    .map((field) => ({ field, message: 'Campo no permitido.' }));
}

function isLengthBetween(text, min, max) {
  const length = [...text].length;
  return length >= min && length <= max;
}

function statusMessage() {
  return `El estado debe ser uno de: ${TASK_STATUSES.join(', ')}.`;
}

function throwIfIssues(issues) {
  if (issues.length > 0) {
    throw new ValidationError('Los datos de la tarea no son válidos.', { details: issues });
  }
}
