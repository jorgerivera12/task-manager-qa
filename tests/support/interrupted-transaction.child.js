/**
 * Proceso hijo de CP-12: abre la base con la misma configuración que la aplicación
 * (openDatabase), inicia una transacción, modifica datos y avisa al proceso padre SIN confirmar.
 * El padre lo termina con SIGKILL para simular una interrupción abrupta.
 *
 * Uso: node interrupted-transaction.child.js <ruta de la base> <id de una tarea existente>
 */
import { openDatabase } from '../../src/infrastructure/persistence/sqlite/database.js';

const [dbPath, existingTaskId] = process.argv.slice(2);
const now = new Date().toISOString();

const db = openDatabase(dbPath);
db.exec('BEGIN IMMEDIATE;');
db.prepare(
  'INSERT INTO tasks (id, title, description, status, created_at, updated_at) VALUES (?, ?, NULL, ?, ?, ?)',
).run('tarea-no-confirmada', 'Tarea no confirmada', 'pending', now, now);
db.prepare('UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?').run('completed', now, existingTaskId);

// Cambios aplicados dentro de la transacción, sin COMMIT.
process.stdout.write('TRANSACCION_ABIERTA\n');
setInterval(() => {}, 1_000);
