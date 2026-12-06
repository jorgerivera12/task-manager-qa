/**
 * VA-06 (configuración) — Configuración centralizada y salvaguarda de las pruebas.
 */
import { join } from 'node:path';
import { IN_MEMORY_DB_PATH, PROJECT_ROOT, loadConfig } from '../../src/config/env.js';
import { ConfigurationError } from '../../src/errors/app-error.js';

describe('VA-06 — Configuración (loadConfig)', () => {
  test('aplica los valores por defecto', () => {
    expect(loadConfig({})).toEqual({
      env: 'development',
      port: 3000,
      db: { provider: 'sqlite', path: join(PROJECT_ROOT, 'data', 'tasks.db') },
    });
  });

  test('usa una base en memoria en NODE_ENV=test cuando no se define DB_PATH', () => {
    expect(loadConfig({ NODE_ENV: 'test' }).db.path).toBe(IN_MEMORY_DB_PATH);
  });

  test('resuelve rutas relativas desde la raíz del proyecto y conserva las absolutas', () => {
    expect(loadConfig({ DB_PATH: 'otra/base.db' }).db.path).toBe(join(PROJECT_ROOT, 'otra', 'base.db'));
    expect(loadConfig({ DB_PATH: '/var/tmp/base.db' }).db.path).toBe('/var/tmp/base.db');
  });

  test('normaliza los valores y devuelve una configuración inmutable', () => {
    const config = loadConfig({ PORT: ' 8080 ', DB_PROVIDER: ' SQLite ', NODE_ENV: 'production' });

    expect(config).toEqual(expect.objectContaining({ env: 'production', port: 8080 }));
    expect(config.db.provider).toBe('sqlite');
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.db)).toBe(true);
  });

  test.each([
    ['PORT no numérico', { PORT: 'abc' }],
    ['PORT 0', { PORT: '0' }],
    ['PORT fuera de rango', { PORT: '70000' }],
    ['PORT decimal', { PORT: '3.5' }],
    ['NODE_ENV desconocido', { NODE_ENV: 'staging' }],
  ])('lanza ConfigurationError: %s', (_label, env) => {
    expect(() => loadConfig(env)).toThrow(ConfigurationError);
  });
});
