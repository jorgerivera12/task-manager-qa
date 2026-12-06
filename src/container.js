/**
 * Raíz de composición (composition root).
 *
 * Es el único módulo que conoce cómo se ensamblan las dependencias de la aplicación y el único
 * que invoca la factory de repositorios. Las demás capas reciben sus dependencias ya construidas.
 */
import { createApp } from './app.js';
import { createTaskRepository } from './infrastructure/persistence/repository.factory.js';
import { TaskService } from './services/task.service.js';

/**
 * @typedef {object} Container
 * @property {import('./config/env.js').AppConfig} config
 * @property {import('./contracts/task.repository.js').TaskRepository} taskRepository
 * @property {TaskService} taskService
 * @property {import('express').Express} app
 * @property {() => Promise<void>} close Libera los recursos (cierra el repositorio).
 */

/**
 * Construye el grafo de dependencias de la aplicación.
 *
 * @param {import('./config/env.js').AppConfig} config Configuración validada.
 * @param {object} [overrides]
 * @param {import('./contracts/task.repository.js').TaskRepository} [overrides.taskRepository]
 *   Implementación alternativa del repositorio (p. ej. en memoria para pruebas). Si se indica,
 *   no se invoca la factory.
 * @param {{ error: (...args: unknown[]) => void }} [overrides.logger] Destino de los registros de error.
 * @returns {Promise<Container>}
 */
export async function buildContainer(config, { taskRepository, logger = console } = {}) {
  const repository = taskRepository ?? (await createTaskRepository(config));
  const taskService = new TaskService(repository);
  const app = createApp({ taskService, logger });

  return {
    config,
    taskRepository: repository,
    taskService,
    app,
    close: () => repository.close(),
  };
}
