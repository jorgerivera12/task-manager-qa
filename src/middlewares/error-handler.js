/**
 * Manejo centralizado de errores HTTP.
 *
 * Todas las respuestas de error tienen el formato { error: { code, message, details? } }.
 * - Errores de aplicación (AppError): se usa su código, estado HTTP y mensaje, que nunca
 *   contienen información del motor de persistencia.
 * - Errores del análisis del cuerpo (JSON malformado, cuerpo demasiado grande): 4xx controlado.
 * - Cualquier otro error: 500 con un mensaje genérico.
 * Los errores 5xx se registran en el servidor con su causa interna para el diagnóstico.
 */
import { AppError } from '../errors/app-error.js';

/** Respuesta 404 para rutas que no existen. */
export function notFoundHandler(req, res) {
  sendError(res, 404, {
    code: 'ROUTE_NOT_FOUND',
    message: `No existe la ruta ${req.method} ${req.path}.`,
  });
}

/**
 * @param {object} [options]
 * @param {{ error: (...args: unknown[]) => void }} [options.logger] Destino de los registros (por defecto, console).
 */
export function createErrorHandler({ logger = console } = {}) {
  // Express identifica los middlewares de error por sus cuatro parámetros.
  return function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);

    const { status, body } = toHttpError(error);
    if (status >= 500) {
      logger.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${status} ${body.code}`, describeCause(error));
    }
    return sendError(res, status, body);
  };
}

function toHttpError(error) {
  if (error instanceof AppError) {
    const body = { code: error.code, message: error.message };
    if (error.details !== undefined) body.details = error.details;
    return { status: error.status, body };
  }

  // Errores generados por express.json() (body-parser).
  if (error?.type === 'entity.parse.failed') {
    return { status: 400, body: { code: 'INVALID_JSON', message: 'El cuerpo de la petición no es un JSON válido.' } };
  }
  if (error?.type === 'entity.too.large') {
    return { status: 413, body: { code: 'PAYLOAD_TOO_LARGE', message: 'El cuerpo de la petición supera el tamaño permitido.' } };
  }
  if (error?.expose === true && Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return { status: error.status, body: { code: 'BAD_REQUEST', message: 'La petición no es válida.' } };
  }

  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Se produjo un error interno en el servidor.' } };
}

function describeCause(error) {
  const cause = error?.cause;
  return cause instanceof Error ? `${error.message} | causa: ${cause.message}` : error;
}

function sendError(res, status, body) {
  return res.status(status).json({ error: body });
}
