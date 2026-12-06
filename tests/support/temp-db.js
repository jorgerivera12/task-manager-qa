/**
 * Directorios temporales para las pruebas que necesitan un archivo SQLite real.
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** true si el proceso se ejecuta como root: los permisos de archivo no le impiden escribir. */
export const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;

/**
 * Crea un directorio temporal exclusivo para una prueba.
 * @returns {{ dir: string, dbPath: string, cleanup: () => void }}
 */
export function createTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'task-manager-qa-'));
  return {
    dir,
    dbPath: join(dir, 'tasks.db'),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

/** SHA-256 del contenido de un archivo. */
export function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}
