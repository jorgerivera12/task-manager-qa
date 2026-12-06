/**
 * Rutas HTTP del recurso de tareas.
 */
import { Router } from 'express';

/**
 * @param {ReturnType<typeof import('../controllers/task.controller.js').createTaskController>} controller
 * @returns {import('express').Router}
 */
export function createTaskRouter(controller) {
  const router = Router();

  router.post('/', controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.patch('/:id/status', controller.updateStatus);
  router.delete('/:id', controller.remove);

  return router;
}
