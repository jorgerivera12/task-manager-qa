/**
 * VA-04 — La API completa funciona con un repositorio alternativo (en memoria) inyectado en la
 * raíz de composición, sin modificar rutas, controladores ni servicio.
 */
import request from 'supertest';
import { buildTestContainer } from '../support/build-test-app.js';
import { InMemoryTaskRepository } from '../support/in-memory-task.repository.js';

describe('VA-04 — API con un repositorio en memoria inyectado', () => {
  test('ejecuta el ciclo completo de una tarea y no invoca la factory', async () => {
    const repository = new InMemoryTaskRepository();
    // Un proveedor no registrado haría fallar la factory: si la composición funciona, no se invocó.
    const container = await buildTestContainer({ taskRepository: repository, env: { DB_PROVIDER: 'no-registrado' } });
    const api = request(container.app);

    try {
      expect(container.taskRepository).toBe(repository);

      const created = await api.post('/api/tasks').send({ title: 'Tarea en memoria' });
      expect(created.status).toBe(201);
      expect(created.body.status).toBe('pending');

      expect((await api.get('/api/tasks')).body).toEqual([created.body]);
      expect((await api.get(`/api/tasks/${created.body.id}`)).body).toEqual(created.body);

      const updated = await api.patch(`/api/tasks/${created.body.id}/status`).send({ status: 'completed' });
      expect(updated.status).toBe(200);
      expect(updated.body.status).toBe('completed');
      expect((await api.get('/api/tasks').query({ status: 'completed' })).body).toHaveLength(1);

      expect((await api.delete(`/api/tasks/${created.body.id}`)).status).toBe(204);
      expect((await api.get(`/api/tasks/${created.body.id}`)).status).toBe(404);
      await expect(repository.findAll()).resolves.toEqual([]);
    } finally {
      await container.close();
    }
  });
});
