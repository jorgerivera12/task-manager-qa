# Task Manager QA

Proyecto académico de Verificación y Validación de Software.

## Objetivo

Desarrollar una API REST para la gestión de tareas y evaluar
su calidad mediante los estándares internacionales
ISO/IEC 25010 e ISO/IEC/IEEE 29119.

## Tecnologías

- Node.js 24 LTS
- JavaScript (módulos ES)
- Express 5
- SQLite mediante el módulo nativo `node:sqlite`
- Jest
- Supertest
- Git y GitHub

## Funcionalidades

- Creación de tareas.
- Consulta de tareas.
- Actualización del estado.
- Eliminación de tareas.
- Persistencia de datos en SQLite.
- Validación de entradas.
- Manejo de errores.

## Requisitos del entorno

- Node.js 24 LTS (versión fijada en `.nvmrc`; con nvm: `nvm use`).
- npm 11 o superior (incluido con Node.js 24).

## Configuración

La configuración se centraliza en `src/config/env.js` y se lee de variables de entorno.
Para personalizarla, copie `.env.example` como `.env`:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP de la API. |
| `NODE_ENV` | `development` | `development`, `test` o `production`. |
| `DB_PROVIDER` | `sqlite` | Proveedor de persistencia. |
| `DB_PATH` | `data/tasks.db` | Ruta de la base de datos (`:memory:` en `test` si no se define). |

La base de datos generada en `data/` no se versiona.

## Instalación y ejecución

```bash
git clone https://github.com/jorgerivera12/task-manager-qa.git
cd task-manager-qa
nvm use          # selecciona Node.js 24 según .nvmrc
npm ci           # instala las versiones exactas de package-lock.json
npm start        # inicia la API en http://localhost:3000
```

Al iniciar, la aplicación crea `data/tasks.db` y su esquema si no existen. El servidor se detiene con `Ctrl+C`: deja de aceptar conexiones y cierra la base de datos de forma ordenada.

Para desarrollo, `npm run dev` reinicia el servidor al modificar el código.

## Pruebas

```bash
npm test               # ejecuta la suite completa
npm run test:coverage  # suite completa con el reporte de cobertura (coverage/)
npm run test:report    # suite, cobertura e informe JSON (reports/jest-results.json)
npm run metrics        # calcula las métricas de los criterios a partir del informe JSON
```

Las pruebas usan SQLite en memoria o archivos temporales: nunca crean ni modifican `data/tasks.db`. El caso CP-13 provoca un fallo de escritura quitando el permiso del archivo, por lo que debe ejecutarse con un usuario sin privilegios; como `root` se omite y se informa como no ejecutado.

| Directorio | Contenido |
|---|---|
| `tests/catalog/` | Casos del catálogo CP-01 a CP-13 (API y recuperación). |
| `tests/contracts/` | Suite de contrato del repositorio, ejecutada con SQLite y con un repositorio en memoria (VA-01, VA-02). |
| `tests/unit/` | Servicio con dobles, configuración, factory y traducción de errores (VA-03, VA-06, VF-01). |
| `tests/integration/` | Repositorio alternativo inyectado, base dañada y restricciones del esquema (VA-04, VF-02, VF-03). |
| `tests/architecture/` | Inspección automatizada de las dependencias entre capas (VA-05, VA-06). |
| `tests/support/` | Repositorio en memoria, composición para pruebas y utilidades de archivos temporales. |

## API

Todas las rutas reciben y devuelven JSON.

| Método | Ruta | Descripción | Respuesta correcta | Errores |
|---|---|---|---|---|
| `POST` | `/api/tasks` | Crea una tarea (`title` obligatorio, `description` opcional). | `201` + tarea | `400`, `500` |
| `GET` | `/api/tasks` | Lista las tareas en orden de creación. Filtro opcional `?status=`. | `200` + lista | `400` |
| `GET` | `/api/tasks/:id` | Obtiene una tarea. | `200` + tarea | `404` |
| `PATCH` | `/api/tasks/:id/status` | Cambia el estado (`pending`, `in_progress` o `completed`). | `200` + tarea | `400`, `404`, `500` |
| `DELETE` | `/api/tasks/:id` | Elimina una tarea. | `204` | `404`, `500` |

**Reglas de validación:**

- `title`: texto de 3 a 100 caracteres, sin contar los espacios laterales.
- `description`: texto opcional de hasta 500 caracteres.
- No se admiten campos adicionales.

**Formato de error:**

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Los datos de la tarea no son válidos.", "details": [{ "field": "title", "message": "..." }] } }
```

| Código | HTTP | Situación |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Datos de entrada inválidos. |
| `INVALID_JSON` | 400 | Cuerpo que no es JSON válido. |
| `NOT_FOUND` | 404 | La tarea no existe. |
| `ROUTE_NOT_FOUND` | 404 | La ruta no existe. |
| `DATA_INTEGRITY_ERROR` | 409 | Restricción de integridad violada en el almacenamiento. |
| `PAYLOAD_TOO_LARGE` | 413 | Cuerpo mayor de 10 KB. |
| `PERSISTENCE_ERROR` | 500 | El almacenamiento no pudo completar la operación. |
| `INTERNAL_ERROR` | 500 | Error no previsto. |

**Ejemplos:**

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Preparar informe","description":"Redactar el apartado de métricas"}'

curl http://localhost:3000/api/tasks?status=pending

curl -X PATCH http://localhost:3000/api/tasks/<id>/status \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}'

curl -X DELETE http://localhost:3000/api/tasks/<id>
```

## Arquitectura

```text
routes → controllers → services → contracts (TaskRepository) ← infrastructure/persistence/sqlite
                                                                 ▲
                         container.js (único punto de composición) → repository.factory
```

La lógica de negocio depende del contrato `TaskRepository` y no del motor de base de datos. La implementación SQLite está aislada en `src/infrastructure/persistence/sqlite/`, y el proveedor se selecciona con `DB_PROVIDER` a través de la factory. El detalle está en [docs/arquitectura.md](docs/arquitectura.md).

## Documentación de calidad

| Documento | Contenido |
|---|---|
| [docs/analisis-calidad.md](docs/analisis-calidad.md) | Usuarios, funciones, riesgos, requisitos y atributos ISO/IEC 25010 seleccionados. |
| [docs/matriz-calidad-trazabilidad.md](docs/matriz-calidad-trazabilidad.md) | Matriz necesidad → atributo → requisito → métrica → método → evidencia → decisión. |
| [docs/criterios-aceptacion.md](docs/criterios-aceptacion.md) | Criterios de aceptación, fórmulas, escala de severidad y regla de dictamen. |
| [docs/arquitectura.md](docs/arquitectura.md) | Capas, reglas de dependencia, patrones (Repository, Adapter, Factory, DI), contrato del repositorio y persistencia SQLite. |
| [docs/plan-pruebas.md](docs/plan-pruebas.md) | Plan de pruebas (ISO/IEC/IEEE 29119-3): objetivo, alcance, ambiente, estrategia, riesgos, roles y criterios. |
| [docs/casos-prueba.md](docs/casos-prueba.md) | Especificación de los 13 casos del catálogo y de las verificaciones arquitectónicas y de fiabilidad. |
| [docs/reporte-resultados.md](docs/reporte-resultados.md) | Resultados de las ejecuciones, métricas, evaluación de los criterios, limitaciones y riesgos residuales. |
| [docs/defectos.md](docs/defectos.md) | Registro de defectos: severidad, causa, corrección, estado y evidencias. |
| [docs/evidencias/](docs/evidencias/) | Salidas reales de las verificaciones y ejecuciones. |

## Estado del proyecto

En desarrollo.
