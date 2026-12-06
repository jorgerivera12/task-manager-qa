/**
 * Casos del catálogo académico CP-01 a CP-10 (docs/casos-prueba.md).
 * Integración HTTP con Supertest sobre SQLite en memoria, mediante la raíz de composición real.
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { loadConfig } from '../../src/config/env.js';
import { createApp } from '../../src/app.js';
import { createTaskRepository } from '../../src/infrastructure/persistence/repository.factory.js';
import { TaskService } from '../../src/services/task.service.js';
import { buildTestContainer, silentLogger } from '../support/build-test-app.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isIsoDate = (value) => typeof value === 'string' && new Date(value).toISOString() === value;

let container;
let api;

beforeEach(async () => {
  container = await buildTestContainer();
  api = request(container.app);
});

afterEach(async () => {
  await container.close();
});

async function createTask(body) {
  const response = await api.post('/api/tasks').send(body);
  expect(response.status).toBe(201);
  return response.body;
}

async function listTasks() {
  const response = await api.get('/api/tasks');
  expect(response.status).toBe(200);
  return response.body;
}

function expectError(response, status, code) {
  expect(response.status).toBe(status);
  expect(response.body).toEqual({ error: expect.objectContaining({ code, message: expect.any(String) }) });
}

describe('CP-01 — Crear una tarea válida', () => {
  test('crea una tarea con título y descripción y la devuelve en una consulta posterior', async () => {
    const response = await api
      .post('/api/tasks')
      .send({ title: 'Preparar informe', description: 'Redactar el apartado de métricas' });

    expect(response.status).toBe(201);
    const task = response.body;
    expect(response.headers.location).toBe(`/api/tasks/${task.id}`);
    expect(task).toEqual({
      id: expect.stringMatching(UUID_PATTERN),
      title: 'Preparar informe',
      description: 'Redactar el apartado de métricas',
      status: 'pending',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(isIsoDate(task.createdAt)).toBe(true);
    expect(task.updatedAt).toBe(task.createdAt);

    const stored = await api.get(`/api/tasks/${task.id}`);
    expect(stored.status).toBe(200);
    expect(stored.body).toEqual(task);
  });

  test('elimina los espacios laterales del título y usa null cuando se omite la descripción', async () => {
    const task = await createTask({ title: '  Revisar casos  ' });

    expect(task.title).toBe('Revisar casos');
    expect(task.description).toBeNull();
    expect(task.status).toBe('pending');
    expect((await api.get(`/api/tasks/${task.id}`)).body).toEqual(task);
  });
});

describe('CP-02 — Listar tareas con y sin filtro', () => {
  test('devuelve una lista vacía, luego todas en orden de creación y filtra por cada estado', async () => {
    expect(await listTasks()).toEqual([]);

    const a = await createTask({ title: 'Tarea A' });
    const b = await createTask({ title: 'Tarea B' });
    const c = await createTask({ title: 'Tarea C' });
    await api.patch(`/api/tasks/${b.id}/status`).send({ status: 'in_progress' }).expect(200);
    await api.patch(`/api/tasks/${c.id}/status`).send({ status: 'completed' }).expect(200);

    expect((await listTasks()).map((task) => task.id)).toEqual([a.id, b.id, c.id]);

    for (const [status, expected] of [
      ['pending', [a.id]],
      ['in_progress', [b.id]],
      ['completed', [c.id]],
    ]) {
      const response = await api.get('/api/tasks').query({ status });
      expect(response.status).toBe(200);
      expect(response.body.map((task) => task.id)).toEqual(expected);
    }
  });
});

describe('CP-03 — Consultar una tarea por identificador', () => {
  test('devuelve exactamente la tarea solicitada', async () => {
    await createTask({ title: 'Primera tarea' });
    const second = await createTask({ title: 'Segunda tarea', description: 'Detalle' });

    const response = await api.get(`/api/tasks/${second.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(second);
  });
});

describe('CP-04 — Actualizar el estado', () => {
  // El reloj del servicio se controla, por lo que la aplicación se compone con un TaskService
  // que recibe un reloj determinista; el repositorio es el SQLite real creado por la factory.
  let clockApi;
  let repository;
  const instants = [
    '2026-12-06T10:00:00.000Z', // creación
    '2026-12-06T10:05:00.000Z', // in_progress
    '2026-12-06T10:10:00.000Z', // completed
    '2026-12-06T10:15:00.000Z', // pending
  ];

  beforeEach(async () => {
    let tick = 0;
    repository = await createTaskRepository(loadConfig({ NODE_ENV: 'test', DB_PATH: ':memory:' }));
    const taskService = new TaskService(repository, { now: () => new Date(instants[Math.min(tick++, instants.length - 1)]) });
    clockApi = request(createApp({ taskService, logger: silentLogger }));
  });

  afterEach(async () => {
    await repository.close();
  });

  test('recorre pending → in_progress → completed → pending y persiste cada cambio', async () => {
    const created = (await clockApi.post('/api/tasks').send({ title: 'Tarea con estados' }).expect(201)).body;
    expect(created.createdAt).toBe(instants[0]);

    let previousUpdatedAt = created.updatedAt;
    for (const [index, status] of ['in_progress', 'completed', 'pending'].entries()) {
      const response = await clockApi.patch(`/api/tasks/${created.id}/status`).send({ status });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(status);
      expect(response.body.createdAt).toBe(created.createdAt);
      expect(response.body.updatedAt).toBe(instants[index + 1]);
      expect(response.body.updatedAt >= previousUpdatedAt).toBe(true);
      previousUpdatedAt = response.body.updatedAt;

      const stored = await clockApi.get(`/api/tasks/${created.id}`);
      expect(stored.body).toEqual(response.body);
    }
  });
});

describe('CP-05 — Eliminar una tarea', () => {
  test('elimina la tarea indicada sin afectar a las demás', async () => {
    const a = await createTask({ title: 'Tarea A' });
    const b = await createTask({ title: 'Tarea B' });

    const deletion = await api.delete(`/api/tasks/${a.id}`);
    expect(deletion.status).toBe(204);
    expect(deletion.text).toBe('');

    expectError(await api.get(`/api/tasks/${a.id}`), 404, 'NOT_FOUND');
    expect(await listTasks()).toEqual([b]);
  });
});

describe('CP-06 — Rechazar títulos inválidos', () => {
  test.each([
    ['sin title', {}, 'title'],
    ['title null', { title: null }, 'title'],
    ['title vacío', { title: '' }, 'title'],
    ['title con solo espacios', { title: '     ' }, 'title'],
    ['title numérico', { title: 123 }, 'title'],
    ['title como arreglo', { title: ['Tarea'] }, 'title'],
    ['campo no permitido (status)', { title: 'Tarea válida', status: 'completed' }, 'status'],
  ])('%s → 400 VALIDATION_ERROR sin cambios en la base', async (_label, body, field) => {
    const existing = await createTask({ title: 'Tarea existente' });

    const response = await api.post('/api/tasks').send(body);

    expectError(response, 400, 'VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    expect(await listTasks()).toEqual([existing]);
  });
});

describe('CP-07 — Valores límite de título y descripción', () => {
  test.each([
    ['título de 2 caracteres → 400', { title: 'a'.repeat(2) }, 400],
    ['título de 3 caracteres → 201', { title: 'a'.repeat(3) }, 201],
    ['título de 100 caracteres → 201', { title: 'a'.repeat(100) }, 201],
    ['título de 101 caracteres → 400', { title: 'a'.repeat(101) }, 400],
    ['título "  ab  " (2 sin espacios laterales) → 400', { title: '  ab  ' }, 400],
    ['título "  abc  " (3 sin espacios laterales) → 201', { title: '  abc  ' }, 201, 'abc'],
    ['título de 3 caracteres fuera del BMP → 201', { title: '𝐀𝐁𝐂' }, 201],
    ['descripción de 500 caracteres → 201', { title: 'Tarea', description: 'd'.repeat(500) }, 201],
    ['descripción de 501 caracteres → 400', { title: 'Tarea', description: 'd'.repeat(501) }, 400],
  ])('%s', async (_label, body, expectedStatus, expectedTitle = body.title.trim()) => {
    const response = await api.post('/api/tasks').send(body);

    expect(response.status).toBe(expectedStatus);
    if (expectedStatus === 201) {
      expect(response.body.title).toBe(expectedTitle);
      if (body.description !== undefined) expect(response.body.description).toBe(body.description);
      expect(await listTasks()).toHaveLength(1);
    } else {
      expectError(response, 400, 'VALIDATION_ERROR');
      expect(await listTasks()).toEqual([]);
    }
  });
});

describe('CP-08 — Rechazar estados inválidos', () => {
  test.each([
    ['"done"', { status: 'done' }],
    ['"PENDING" (mayúsculas)', { status: 'PENDING' }],
    ['null', { status: null }],
    ['numérico', { status: 5 }],
    ['cuerpo vacío', {}],
    ['campo adicional no permitido', { status: 'completed', title: 'x' }],
  ])('estado %s → 400 VALIDATION_ERROR y la tarea no cambia', async (_label, body) => {
    const task = await createTask({ title: 'Tarea pendiente' });

    const response = await api.patch(`/api/tasks/${task.id}/status`).send(body);

    expectError(response, 400, 'VALIDATION_ERROR');
    const stored = await api.get(`/api/tasks/${task.id}`);
    expect(stored.body.status).toBe('pending');
    expect(stored.body.updatedAt).toBe(task.updatedAt);
  });
});

describe('CP-09 — Operar sobre un identificador inexistente', () => {
  test.each([
    ['GET', (id) => api.get(`/api/tasks/${id}`)],
    ['PATCH', (id) => api.patch(`/api/tasks/${id}/status`).send({ status: 'completed' })],
    ['DELETE', (id) => api.delete(`/api/tasks/${id}`)],
  ])('%s → 404 NOT_FOUND sin cambios en la base', async (_method, send) => {
    const existing = await createTask({ title: 'Tarea existente' });
    const missingId = randomUUID();

    const response = await send(missingId);

    expectError(response, 404, 'NOT_FOUND');
    expect(response.body.error.details).toEqual({ id: missingId });
    expect(await listTasks()).toEqual([existing]);
  });
});

describe('CP-10 — Cuerpos malformados', () => {
  const sendRaw = (payload) => api.post('/api/tasks').set('Content-Type', 'application/json').send(payload);

  test.each([
    ['JSON sin cerrar → 400', () => sendRaw('{"title": "x"'), 400, ['INVALID_JSON']],
    ['arreglo → 400', () => sendRaw('["x"]'), 400, ['VALIDATION_ERROR']],
    ['valor primitivo JSON → 400', () => sendRaw('"texto"'), 400, ['INVALID_JSON', 'VALIDATION_ERROR']],
    [
      'cuerpo de más de 10 KB → 413',
      () => sendRaw(JSON.stringify({ title: 'Tarea', description: 'x'.repeat(11 * 1024) })),
      413,
      ['PAYLOAD_TOO_LARGE'],
    ],
  ])('%s, controlado; el servidor sigue atendiendo', async (_label, send, expectedStatus, allowedCodes) => {
    const response = await send();

    expect(response.status).toBe(expectedStatus);
    expect(allowedCodes).toContain(response.body?.error?.code);
    expect(response.body.error.message).toEqual(expect.any(String));
    expect(await listTasks()).toEqual([]);
  });
});
