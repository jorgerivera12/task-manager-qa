/**
 * Errores de aplicación independientes de la tecnología de persistencia y del transporte HTTP.
 * Cada error expone un código estable (`code`) que las capas superiores utilizan para decidir
 * la respuesta, sin depender del mensaje ni del motor que originó el fallo.
 */
export class AppError extends Error {
  /**
   * @param {string} message Mensaje legible y seguro para mostrar.
   * @param {object} [options]
   * @param {string} [options.code] Código estable del error.
   * @param {number} [options.status] Código HTTP sugerido.
   * @param {unknown} [options.details] Información adicional segura para el cliente.
   * @param {unknown} [options.cause] Error original (uso interno; nunca se expone al cliente).
   */
  constructor(message, { code = 'APP_ERROR', status = 500, details, cause } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}

/** Configuración inválida detectada al iniciar la aplicación. */
export class ConfigurationError extends AppError {
  constructor(message, options = {}) {
    super(message, { ...options, code: 'CONFIGURATION_ERROR', status: 500 });
  }
}
