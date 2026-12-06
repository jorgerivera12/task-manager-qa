/**
 * Casos del catálogo académico CP-11 a CP-13: recuperación (docs/casos-prueba.md).
 * Se ejecutan sobre archivos SQLite temporales; nunca sobre data/tasks.db.
 */
import { spawn } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { buildTestContainer } from '../support/build-test-app.js';
import { createTempDir, isRoot } from '../support/temp-db.js';

const CHILD_SCRIPT = join(import.meta.dirname, '..', 'support', 'interrupted-transaction.child.js');

let temp;
const openContainers = [];

beforeEach(() => {
  temp = createTempDir();
});

afterEach(async () => {
  await Promise.all(openContainers.splice(0).map((container) => container.close()));
  try {
    chmodSync(temp.dbPath, 0o644);
  } catch {
    // El archivo puede no existir si la prueba falló antes de crearlo.
  }
  temp.cleanup();
});

async function openApp() {
  const container = await buildTestContainer({ dbPath: temp.dbPath });
  openContainers.push(container);
  return { container, api: request(container.app) };
}

async function closeApp({ container }) {
  openContainers.splice(openContainers.indexOf(container), 1);
  await container.close();
}

/** Ejecuta el proceso hijo, espera a que tenga la transacción abierta y lo termina con SIGKILL. */
function killChildWithOpenTransaction(dbPath, existingTaskId) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CHILD_SCRIPT, dbPath, existingTaskId], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('El proceso hijo no abrió la transacción a tiempo.'));
    }, 10_000);

    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('TRANSACCION_ABIERTA')) child.kill('SIGKILL');
    });
    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stderr });
    });
    child.on('error', reject);
  });
}

describe('CP-11 — Recuperación tras un reinicio', () => {
  test('conserva exactamente las tareas confirmadas antes del cierre', async () => {
    const first = await openApp();
    const a = (await first.api.post('/api/tasks').send({ title: 'Tarea A' }).expect(201)).body;
    const b = (await first.api.post('/api/tasks').send({ title: 'Tarea B', description: 'Se completará' }).expect(201)).body;
    const c = (await first.api.post('/api/tasks').send({ title: 'Tarea C' }).expect(201)).body;
    const completedB = (await first.api.patch(`/api/tasks/${b.id}/status`).send({ status: 'completed' }).expect(200)).body;
    await first.api.delete(`/api/tasks/${c.id}`).expect(204);
    await closeApp(first);

    const second = await openApp();
    const response = await second.api.get('/api/tasks');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([a, completedB]);
    expect(response.body[0].status).toBe('pending');
    expect(response.body[1].status).toBe('completed');
  });
});

describe('CP-12 — Recuperación tras una interrupción abrupta con una transacción abierta', () => {
  test('descarta los cambios no confirmados y la base sigue operativa', async () => {
    const first = await openApp();
    const a = (await first.api.post('/api/tasks').send({ title: 'Tarea A' }).expect(201)).body;
    await closeApp(first);

    const child = await killChildWithOpenTransaction(temp.dbPath, a.id);
    expect(child.stderr).toBe('');
    expect(child.signal).toBe('SIGKILL');

    const second = await openApp();
    const afterCrash = await second.api.get('/api/tasks');
    expect(afterCrash.status).toBe(200);
    expect(afterCrash.body).toEqual([a]);

    const created = await second.api.post('/api/tasks').send({ title: 'Tarea posterior' });
    expect(created.status).toBe(201);
    expect((await second.api.get('/api/tasks')).body.map((task) => task.id)).toEqual([a.id, created.body.id]);
  });
});

describe('CP-13 — Fallo de escritura controlado', () => {
  // Como root, los permisos de archivo no impiden escribir: la precondición no se cumple y el
  // caso se omite, por lo que se informa como no ejecutado (docs/plan-pruebas.md, RT-03).
  const testUnlessRoot = isRoot ? test.skip : test;

  testUnlessRoot('rechaza las escrituras con 500 PERSISTENCE_ERROR, conserva los datos y se recupera', async () => {
    const first = await openApp();
    const a = (await first.api.post('/api/tasks').send({ title: 'Tarea A' }).expect(201)).body;
    const b = (await first.api.post('/api/tasks').send({ title: 'Tarea B' }).expect(201)).body;
    await closeApp(first);

    chmodSync(temp.dbPath, 0o444);
    const readOnly = await openApp();

    const failedWrites = [
      await readOnly.api.post('/api/tasks').send({ title: 'No debe guardarse' }),
      await readOnly.api.patch(`/api/tasks/${a.id}/status`).send({ status: 'completed' }),
      await readOnly.api.delete(`/api/tasks/${b.id}`),
    ];
    for (const response of failedWrites) {
      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('PERSISTENCE_ERROR');
      expect(JSON.stringify(response.body)).not.toMatch(/sqlite|readonly/i);
    }

    const list = await readOnly.api.get('/api/tasks');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([a, b]);
    await closeApp(readOnly);

    chmodSync(temp.dbPath, 0o644);
    const restored = await openApp();
    const created = await restored.api.post('/api/tasks').send({ title: 'Escritura recuperada' });
    expect(created.status).toBe(201);
  });
});
