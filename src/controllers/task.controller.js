/**
 * Controlador HTTP de tareas: traduce peticiones y respuestas HTTP a llamadas del servicio.
 * No contiene reglas de negocio ni conoce la persistencia. Los errores se propagan al
 * middleware de errores (Express 5 reenvía automáticamente las promesas rechazadas).
 */

/**
 * @param {import('../services/task.service.js').TaskService} taskService
 */
export function createTaskController(taskService) {
  return Object.freeze({
    async create(req, res) {
      const task = await taskService.createTask(req.body);
      res.status(201).location(`${req.baseUrl}/${encodeURIComponent(task.id)}`).json(task);
    },

    async list(req, res) {
      res.json(await taskService.listTasks(req.query));
    },

    async getById(req, res) {
      res.json(await taskService.getTask(req.params.id));
    },

    async updateStatus(req, res) {
      res.json(await taskService.updateTaskStatus(req.params.id, req.body));
    },

    async remove(req, res) {
      await taskService.deleteTask(req.params.id);
      res.status(204).end();
    },
  });
}
