/**
 * Implementación SQLite del contrato TaskRepository (patrón Adapter).
 *
 * Adapta la API síncrona de node:sqlite (DatabaseSync) al contrato asíncrono del repositorio:
 * - Todas las consultas son sentencias preparadas con parámetros; ningún valor se concatena al SQL.
 * - Las filas (snake_case) se convierten a objetos de dominio (camelCase).
 * - Los errores del motor se traducen a errores de aplicación.
 */
import { TaskRepository } from '../../../contracts/task.repository.js';
import { closeDatabase } from './database.js';
import { translateSqliteError } from './sqlite-error.mapper.js';

const COLUMNS = 'id, title, description, status, created_at, updated_at';

const SQL = Object.freeze({
  insert: `INSERT INTO tasks (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
  // rowid desempata tareas creadas en el mismo milisegundo, conservando el orden de inserción.
  findAll: `SELECT ${COLUMNS} FROM tasks ORDER BY created_at, rowid`,
  findAllByStatus: `SELECT ${COLUMNS} FROM tasks WHERE status = ? ORDER BY created_at, rowid`,
  findById: `SELECT ${COLUMNS} FROM tasks WHERE id = ?`,
  updateStatus: `UPDATE tasks SET status = ?, updated_at = ? WHERE id = ? RETURNING ${COLUMNS}`,
  delete: 'DELETE FROM tasks WHERE id = ?',
});

export class SqliteTaskRepository extends TaskRepository {
  /** @type {import('node:sqlite').DatabaseSync} */
  #db;

  /** @type {Record<keyof typeof SQL, import('node:sqlite').StatementSync>} */
  #statements;

  /**
   * @param {import('node:sqlite').DatabaseSync} db Conexión abierta con el esquema aplicado.
   */
  constructor(db) {
    super();
    this.#db = db;
    this.#statements = execute(() =>
      Object.fromEntries(Object.entries(SQL).map(([name, sql]) => [name, db.prepare(sql)])),
    );
  }

  async create(task) {
    return execute(() => {
      const row = this.#statements.insert.get(
        task.id,
        task.title,
        task.description ?? null,
        task.status,
        task.createdAt,
        task.updatedAt,
      );
      return toTask(row);
    });
  }

  async findAll(filters = {}) {
    return execute(() => {
      const rows =
        filters.status === undefined
          ? this.#statements.findAll.all()
          : this.#statements.findAllByStatus.all(filters.status);
      return rows.map(toTask);
    });
  }

  async findById(id) {
    return execute(() => {
      const row = this.#statements.findById.get(id);
      return row === undefined ? null : toTask(row);
    });
  }

  async updateStatus(id, status, updatedAt) {
    return execute(() => {
      const row = this.#statements.updateStatus.get(status, updatedAt, id);
      return row === undefined ? null : toTask(row);
    });
  }

  async delete(id) {
    return execute(() => this.#statements.delete.run(id).changes > 0);
  }

  async close() {
    execute(() => closeDatabase(this.#db));
  }
}

/** Ejecuta una operación del motor y traduce cualquier error a un error de aplicación. */
function execute(operation) {
  try {
    return operation();
  } catch (error) {
    throw translateSqliteError(error);
  }
}

/** Convierte una fila de la tabla en un objeto de dominio independiente del motor. */
function toTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
