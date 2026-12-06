/**
 * Construcción de la aplicación Express.
 *
 * Recibe el servicio ya construido (inyección de dependencias): la aplicación HTTP no conoce el
 * repositorio ni el motor de persistencia. No abre puertos, por lo que puede probarse con Supertest.
 */
import express from 'express';
import { createTaskController } from './controllers/task.controller.js';
import { createErrorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { createTaskRouter } from './routes/tasks.routes.js';

/** Tamaño máximo del cuerpo JSON aceptado. */
export const JSON_BODY_LIMIT = '10kb';

/**
 * @param {object} dependencies
 * @param {import('./services/task.service.js').TaskService} dependencies.taskService
 * @param {{ error: (...args: unknown[]) => void }} [dependencies.logger] Destino de los registros de error.
 * @returns {import('express').Express}
 */
export function createApp({ taskService, logger = console } = {}) {
  if (!taskService) {
    throw new TypeError('createApp requiere un taskService.');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  app.use('/api/tasks', createTaskRouter(createTaskController(taskService)));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));
  return app;
}
