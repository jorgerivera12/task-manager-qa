/**
 * Configuración de Jest para módulos ES nativos (sin transformación).
 * Se ejecuta con: node --experimental-vm-modules node_modules/jest/bin/jest.js
 */
export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  coverageProvider: 'v8',
  collectCoverageFrom: [
    'src/**/*.js',
    // Punto de arranque: solo carga configuración, escucha y cierra; no contiene lógica evaluable.
    '!src/server.js',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'json-summary', 'lcov'],
  // Umbrales del criterio de aceptación CA-06 (docs/criterios-aceptacion.md).
  coverageThreshold: {
    global: {
      statements: 80,
      lines: 80,
      branches: 70,
    },
  },
};
