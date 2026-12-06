/**
 * Suite de contrato reutilizable para cualquier implementación de TaskRepository (CT-01 a CT-10,
 * docs/casos-prueba.md, sección 3.1).
 *
 * No es un archivo *.test.js: se invoca desde un archivo de prueba por cada implementación.
 * Para verificar un proveedor nuevo basta con llamar a runTaskRepositoryContract con una función
 * que cree una instancia vacía del repositorio.
 */
import { TaskRepository, assertTaskRepository } from '../../src/contracts/task.repository.js';
import { DataIntegrityError } from '../../src/errors/app-error.js';

const CREATED_AT = '2026-12-06T12:00:00.000Z';

function makeTask(overrides = {}) {
  return {
    id: 'tarea-1',
    title: 'Tarea de contrato',
    description: null,
    status: 'pending',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

/**
 * @param {string} name Nombre de la implementación (para los títulos de las pruebas).
 * @param {() => Promise<TaskRepository> | TaskRepository} createRepository Crea una instancia vacía.
 */
export function runTaskRepositoryContract(name, createRepository) {
  describe(`Contrato TaskRepository: ${name}`, () => {
    let repository;

    beforeEach(async () => {
      repository = await createRepository();
    });

    afterEach(async () => {
      await repository.close();
    });

    test('CT-01 supera assertTaskRepository y el contrato abstracto no se puede instanciar', () => {
      expect(assertTaskRepository(repository)).toBe(repository);
      expect(repository).toBeInstanceOf(TaskRepository);
      expect(() => new TaskRepository()).toThrow(TypeError);
    });

    test('CT-02 create devuelve la tarea almacenada con los mismos valores', async () => {
      const task = makeTask({ description: 'Descripción' });
      await expect(repository.create(task)).resolves.toEqual(task);
    });

    test('CT-03 findAll devuelve [] sin datos y respeta el orden de creación aunque coincida createdAt', async () => {
      await expect(repository.findAll()).resolves.toEqual([]);
      for (const id of ['x', 'y', 'z']) await repository.create(makeTask({ id }));
      expect((await repository.findAll()).map((task) => task.id)).toEqual(['x', 'y', 'z']);
    });

    test('CT-04 findAll({ status }) devuelve solo las tareas con ese estado', async () => {
      await repository.create(makeTask({ id: 'p', status: 'pending' }));
      await repository.create(makeTask({ id: 'i', status: 'in_progress' }));
      await repository.create(makeTask({ id: 'c', status: 'completed' }));

      expect((await repository.findAll({ status: 'in_progress' })).map((task) => task.id)).toEqual(['i']);
      expect((await repository.findAll({ status: 'completed' })).map((task) => task.id)).toEqual(['c']);
    });

    test('CT-05 findById devuelve la tarea o null si no existe', async () => {
      const task = await repository.create(makeTask());
      await expect(repository.findById(task.id)).resolves.toEqual(task);
      await expect(repository.findById('inexistente')).resolves.toBeNull();
    });

    test('CT-06 updateStatus devuelve la tarea actualizada o null si no existe', async () => {
      const task = await repository.create(makeTask());
      const updatedAt = '2026-12-06T12:30:00.000Z';

      const updated = await repository.updateStatus(task.id, 'completed', updatedAt);

      expect(updated).toEqual({ ...task, status: 'completed', updatedAt });
      await expect(repository.findById(task.id)).resolves.toEqual(updated);
      await expect(repository.updateStatus('inexistente', 'completed', updatedAt)).resolves.toBeNull();
    });

    test('CT-07 delete devuelve true si la tarea existía y false si no', async () => {
      const task = await repository.create(makeTask());
      await expect(repository.delete(task.id)).resolves.toBe(true);
      await expect(repository.findById(task.id)).resolves.toBeNull();
      await expect(repository.delete(task.id)).resolves.toBe(false);
    });

    test('CT-08 modificar un objeto devuelto no altera lo almacenado', async () => {
      const created = await repository.create(makeTask());
      created.title = 'Modificado fuera';
      const found = await repository.findById(created.id);
      found.status = 'completed';
      (await repository.findAll())[0].title = 'Modificado en la lista';

      await expect(repository.findById(created.id)).resolves.toEqual(makeTask());
    });

    test('CT-09 create con un identificador existente lanza DataIntegrityError', async () => {
      await repository.create(makeTask());
      await expect(repository.create(makeTask({ title: 'Otra tarea' }))).rejects.toBeInstanceOf(DataIntegrityError);
    });

    test('CT-10 close es idempotente', async () => {
      await expect(repository.close()).resolves.toBeUndefined();
      await expect(repository.close()).resolves.toBeUndefined();
    });
  });
}
