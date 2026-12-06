/**
 * VF-03 — Las restricciones del esquema protegen la integridad aunque se omita la validación de
 * la aplicación, y las consultas parametrizadas almacenan de forma literal los textos con SQL.
 */
import request from 'supertest';
import { TASK_STATUSES } from '../../src/constants/task-status.js';
import { openDatabase } from '../../src/infrastructure/persistence/sqlite/database.js';
import { buildTestContainer } from '../support/build-test-app.js';

const SQLITE_CONSTRAINT = 19;
const T0 = '2026-12-06T12:00:00.000Z';
const INSERT = 'INSERT INTO tasks (id, title, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)';

describe('VF-03 — Restricciones del esquema', () => {
  let db;

  beforeEach(() => {
    db = openDatabase(':memory:');
    db.prepare(INSERT).run('existente', 'Tarea existente', null, 'pending', T0, T0);
  });

  afterEach(() => {
    db.close();
  });

  test.each([
    ['estado inválido', ['t1', 'Tarea', null, 'done', T0, T0]],
    ['título nulo', ['t2', null, null, 'pending', T0, T0]],
    ['título de 2 caracteres sin espacios laterales', ['t3', '  ab  ', null, 'pending', T0, T0]],
    ['título de 101 caracteres', ['t4', 'a'.repeat(101), null, 'pending', T0, T0]],
    ['descripción de 501 caracteres', ['t5', 'Tarea', 'd'.repeat(501), 'pending', T0, T0]],
    ['updated_at anterior a created_at', ['t6', 'Tarea', null, 'pending', T0, '2000-01-01T00:00:00.000Z']],
    ['identificador duplicado', ['existente', 'Otra tarea', null, 'pending', T0, T0]],
  ])('rechaza una inserción directa con %s', (_label, values) => {
    let failure;
    try {
      db.prepare(INSERT).run(...values);
    } catch (error) {
      failure = error;
    }

    expect(failure).toMatchObject({ code: 'ERR_SQLITE_ERROR' });
    expect(failure.errcode & 0xff).toBe(SQLITE_CONSTRAINT);
    expect(db.prepare('SELECT COUNT(*) AS total FROM tasks').get().total).toBe(1);
  });

  test('acepta los tres valores de TASK_STATUSES', () => {
    for (const [index, status] of TASK_STATUSES.entries()) {
      db.prepare(INSERT).run(`valida-${index}`, 'Tarea válida', null, status, T0, T0);
    }
    expect(db.prepare('SELECT COUNT(*) AS total FROM tasks').get().total).toBe(1 + TASK_STATUSES.length);
  });

  test('la lista de estados del CHECK coincide con TASK_STATUSES', () => {
    const { sql } = db.prepare("SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = 'tasks'").get();
    const [, list] = sql.match(/status\s+IN\s*\(([^)]*)\)/i);
    const schemaStatuses = [...list.matchAll(/'([^']+)'/g)].map(([, value]) => value);

    expect(schemaStatuses).toEqual([...TASK_STATUSES]);
  });

  test('un título con sintaxis SQL se almacena de forma literal y la tabla permanece intacta', async () => {
    const container = await buildTestContainer();
    const api = request(container.app);
    try {
      const previous = (await api.post('/api/tasks').send({ title: 'Tarea previa' }).expect(201)).body;
      const injection = "x'); DROP TABLE tasks;--";

      const created = await api.post('/api/tasks').send({ title: injection });

      expect(created.status).toBe(201);
      expect(created.body.title).toBe(injection);
      expect((await api.get('/api/tasks')).body.map((task) => task.title)).toEqual([previous.title, injection]);
    } finally {
      await container.close();
    }
  });
});
