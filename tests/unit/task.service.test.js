/**
 * VA-03 — TaskService con un repositorio en memoria y con dobles (mocks).
 * El servicio se prueba sin ningún motor de base de datos.
 */
import { jest } from '@jest/globals';
import { NotFoundError, PersistenceError, ValidationError } from '../../src/errors/app-error.js';
import { TaskService } from '../../src/services/task.service.js';
import { InMemoryTaskRepository } from '../support/in-memory-task.repository.js';

const FIXED_DATE = new Date('2026-12-06T09:00:00.000Z');

function mockRepository(overrides = {}) {
  return {
    create: jest.fn(async (task) => task),
    findAll: jest.fn(async () => []),
    findById: jest.fn(async () => null),
    updateStatus: jest.fn(async () => null),
    delete: jest.fn(async () => false),
    close: jest.fn(async () => {}),
    ...overrides,
  };
}

describe('VA-03 — TaskService con dobles de prueba', () => {
  test('construye la tarea con el identificador y el reloj inyectados y la guarda en el repositorio en memoria', async () => {
    const repository = new InMemoryTaskRepository();
    const service = new TaskService(repository, { generateId: () => 'id-fijo', now: () => FIXED_DATE });

    const task = await service.createTask({ title: '  Tarea  ', description: '  Detalle  ' });

    const expected = {
      id: 'id-fijo',
      title: 'Tarea',
      description: 'Detalle',
      status: 'pending',
      createdAt: FIXED_DATE.toISOString(),
      updatedAt: FIXED_DATE.toISOString(),
    };
    expect(task).toEqual(expected);
    await expect(repository.findById('id-fijo')).resolves.toEqual(expected);
  });

  test('actualiza el estado con la fecha del reloj inyectado', async () => {
    const repository = mockRepository({ updateStatus: jest.fn(async (id, status, updatedAt) => ({ id, status, updatedAt })) });
    const service = new TaskService(repository, { now: () => FIXED_DATE });

    await service.updateTaskStatus('t-1', { status: 'completed' });

    expect(repository.updateStatus).toHaveBeenCalledWith('t-1', 'completed', FIXED_DATE.toISOString());
  });

  test('traslada los filtros validados al repositorio', async () => {
    const repository = mockRepository();
    const service = new TaskService(repository);

    await service.listTasks({ status: 'completed', pagina: '2' });
    await service.listTasks();

    expect(repository.findAll).toHaveBeenNthCalledWith(1, { status: 'completed' });
    expect(repository.findAll).toHaveBeenNthCalledWith(2, {});
  });

  test('no llama al repositorio si la validación falla', async () => {
    const repository = mockRepository();
    const service = new TaskService(repository);

    await expect(service.createTask({ title: 'ab' })).rejects.toBeInstanceOf(ValidationError);
    await expect(service.updateTaskStatus('t-1', { status: 'done' })).rejects.toBeInstanceOf(ValidationError);
    await expect(service.listTasks({ status: 'archivada' })).rejects.toBeInstanceOf(ValidationError);

    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.updateStatus).not.toHaveBeenCalled();
    expect(repository.findAll).not.toHaveBeenCalled();
  });

  test('lanza NotFoundError cuando el repositorio devuelve null o false', async () => {
    const service = new TaskService(mockRepository());

    await expect(service.getTask('x')).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.updateTaskStatus('x', { status: 'completed' })).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.deleteTask('x')).rejects.toBeInstanceOf(NotFoundError);
  });

  test('propaga sin alterar un PersistenceError del repositorio', async () => {
    const failure = new PersistenceError('La base de datos no admite operaciones de escritura.');
    const service = new TaskService(mockRepository({ create: jest.fn(async () => { throw failure; }) }));

    await expect(service.createTask({ title: 'Tarea' })).rejects.toBe(failure);
  });

  test('rechaza en el constructor un objeto que no implementa el contrato', () => {
    expect(() => new TaskService({})).toThrow(TypeError);
    expect(() => new TaskService(null)).toThrow(TypeError);
    expect(() => new TaskService({ ...mockRepository(), delete: undefined })).toThrow(/delete/);
  });
});
