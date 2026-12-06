/**
 * Punto de arranque del servidor HTTP.
 * Carga la configuración, compone la aplicación, escucha en el puerto configurado y realiza un
 * cierre ordenado (deja de aceptar conexiones y cierra el repositorio) ante SIGINT o SIGTERM.
 */
import { createServer } from 'node:http';
import { relative } from 'node:path';
import { loadConfig, PROJECT_ROOT } from './config/env.js';
import { buildContainer } from './container.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main() {
  const config = loadConfig();
  const container = await buildContainer(config);
  const server = createServer(container.app);

  server.on('error', async (error) => {
    console.error(`No se pudo iniciar el servidor HTTP: ${error.message}`);
    await container.close();
    process.exitCode = 1;
  });

  server.listen(config.port, () => {
    console.log(
      `API de tareas escuchando en http://localhost:${config.port} ` +
        `(entorno: ${config.env}, proveedor: ${config.db.provider}, base de datos: ${displayPath(config.db.path)})`,
    );
  });

  const shutdown = (signal) => {
    console.log(`Señal ${signal} recibida: cerrando el servidor...`);
    setTimeout(() => {
      console.error('El cierre ordenado superó el tiempo límite; se fuerza la salida.');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();

    server.close(async (error) => {
      await container.close();
      console.log('Servidor detenido y base de datos cerrada.');
      process.exitCode = error ? 1 : 0;
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

function displayPath(path) {
  const rel = relative(PROJECT_ROOT, path);
  return rel.startsWith('..') || path === ':memory:' ? path : rel;
}

main().catch((error) => {
  console.error(`No se pudo iniciar la aplicación: ${error.message}`);
  if (error.cause instanceof Error) console.error(`Causa: ${error.cause.message}`);
  process.exitCode = 1;
});
