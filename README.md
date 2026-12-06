# Task Manager QA

[![CI](https://github.com/jorgerivera12/task-manager-qa/actions/workflows/ci.yml/badge.svg)](https://github.com/jorgerivera12/task-manager-qa/actions/workflows/ci.yml)

Proyecto académico de Verificación y Validación de Software.

## Objetivo

Desarrollar una API REST para la gestión de tareas y evaluar su calidad mediante los estándares internacionales ISO/IEC 25010 (modelo de calidad del producto) e ISO/IEC/IEEE 29119 (proceso y documentación de pruebas). El repositorio contiene el producto, las pruebas automatizadas, la documentación de calidad y las evidencias reales de cada ejecución.

## Tecnologías

- Node.js 24 LTS
- JavaScript (módulos ES)
- Express 5
- SQLite mediante el módulo nativo `node:sqlite` (sin ORM)
- Jest y Supertest
- Git, GitHub y GitHub Actions

## Funcionalidades

- Creación de tareas.
- Consulta de tareas, con filtro por estado.
- Actualización del estado.
- Eliminación de tareas.
- Persistencia de datos en SQLite con creación automática del esquema.
- Validación de entradas.
- Manejo de errores con un formato uniforme.

## Requisitos del entorno

- Node.js 24 LTS. La versión está fijada en `.nvmrc`: con nvm basta `nvm use`; sin nvm, instale cualquier versión 24.x. Con versiones anteriores (por ejemplo, Node.js 22), npm solo muestra una advertencia, pero la suite de pruebas no se ejecuta correctamente.
- npm 11 o superior (incluido con Node.js 24).
- Para ejecutar la suite completa, un usuario sin privilegios de administrador (ver [Pruebas](#pruebas)).

## Configuración

La configuración se centraliza en `src/config/env.js` y se lee de variables de entorno. Para personalizarla, copie `.env.example` como `.env`:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP de la API. |
| `NODE_ENV` | `development` | `development`, `test` o `production`. |
| `DB_PROVIDER` | `sqlite` | Proveedor de persistencia. |
| `DB_PATH` | `data/tasks.db` | Ruta de la base de datos (`:memory:` en `test` si no se define). Las rutas relativas se resuelven desde la raíz del proyecto. |

Un valor inválido de `PORT` o `NODE_ENV`, o un proveedor no registrado, detiene el arranque con un error de configuración. La base de datos generada en `data/` no se versiona.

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

Si el archivo de la base de datos está dañado, la aplicación no arranca y lo deja intacto: nunca lo elimina ni lo sobrescribe.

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

El flujo de integración continua (`.github/workflows/ci.yml`) ejecuta `npm ci` y `npm run test:coverage` con Node.js 24 en cada cambio publicado en `main` y en cada *pull request*.

## API

Todas las rutas reciben y devuelven JSON.

| Método | Ruta | Descripción | Respuesta correcta | Errores |
|---|---|---|---|---|
| `POST` | `/api/tasks` | Crea una tarea (`title` obligatorio, `description` opcional). | `201` + tarea y cabecera `Location` | `400`, `413`, `500` |
| `GET` | `/api/tasks` | Lista las tareas en orden de creación. Filtro opcional `?status=`. | `200` + lista | `400` |
| `GET` | `/api/tasks/:id` | Obtiene una tarea. | `200` + tarea | `404` |
| `PATCH` | `/api/tasks/:id/status` | Cambia el estado (`pending`, `in_progress` o `completed`). | `200` + tarea | `400`, `404`, `500` |
| `DELETE` | `/api/tasks/:id` | Elimina una tarea. | `204` | `404`, `500` |

Una tarea tiene la forma `{ "id", "title", "description", "status", "createdAt", "updatedAt" }`. El identificador es un UUID y las fechas están en formato ISO 8601. Toda tarea nueva empieza en estado `pending`.

**Reglas de validación:**

- `title`: texto obligatorio de 3 a 100 caracteres, sin contar los espacios laterales, que se eliminan.
- `description`: texto opcional de hasta 500 caracteres. Se eliminan los espacios laterales, y una descripción omitida o vacía se guarda como `null`.
- `status`: uno de `pending`, `in_progress` o `completed`.
- No se admiten campos adicionales en el cuerpo, y el cuerpo no puede superar los 10 KB.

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

Las respuestas de error nunca incluyen mensajes del motor de base de datos; el error original se registra en el servidor.

**Ejemplos:**

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Preparar informe","description":"Redactar el apartado de métricas"}'

curl "http://localhost:3000/api/tasks?status=pending"

curl http://localhost:3000/api/tasks/<id>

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

La lógica de negocio depende del contrato `TaskRepository` y no del motor de base de datos. La implementación SQLite está aislada en `src/infrastructure/persistence/sqlite/`, y el proveedor se selecciona con `DB_PROVIDER` a través de la factory. Los patrones aplicados son Repository, Adapter, Factory e inyección de dependencias. Una prueba automatizada verifica estas reglas de dependencia en cada ejecución (VA-05). El detalle está en [docs/arquitectura.md](docs/arquitectura.md).

### Cómo añadir un proveedor de persistencia

1. Crear `src/infrastructure/persistence/<proveedor>/` con una clase que extienda `TaskRepository` y traduzca los errores del motor a errores de aplicación.
2. Registrar el proveedor en `DEFAULT_PROVIDERS` de `src/infrastructure/persistence/repository.factory.js`.
3. Ejecutar con él la suite de contrato, añadiendo un archivo como `tests/contracts/sqlite-task.repository.contract.test.js` que llame a `runTaskRepositoryContract`.
4. Configurar `DB_PROVIDER=<proveedor>`.

Ni los servicios, ni los controladores, ni las rutas necesitan cambios ([docs/arquitectura.md](docs/arquitectura.md), secciones 8 y 9).

## Estructura del repositorio

```text
├── .github/workflows/ci.yml   Integración continua
├── data/                      Base de datos local (no versionada)
├── docs/                      Documentación de calidad y evidencias
├── scripts/metricas.js        Cálculo de las métricas desde el informe de Jest
├── src/
│   ├── config/                Configuración centralizada (variables de entorno)
│   ├── constants/             Estados de una tarea
│   ├── contracts/             Contrato TaskRepository
│   ├── controllers/           Controladores HTTP
│   ├── errors/                Jerarquía de errores de aplicación
│   ├── infrastructure/        Factory y adaptador SQLite (esquema, conexión, errores)
│   ├── middlewares/           Manejo centralizado de errores
│   ├── routes/                Rutas de la API
│   ├── services/              Lógica de negocio
│   ├── validators/            Validación de entradas
│   ├── app.js                 Construcción de la aplicación Express
│   ├── container.js           Único punto de composición
│   └── server.js              Arranque y cierre ordenado
└── tests/                     Pruebas automatizadas (ver la sección Pruebas)
```

## Documentación de calidad

| Documento | Contenido |
|---|---|
| [docs/informe-validacion.md](docs/informe-validacion.md) | Informe de validación: resultados, análisis por atributo, dictamen, condiciones y mejoras priorizadas. |
| [docs/analisis-calidad.md](docs/analisis-calidad.md) | Usuarios, funciones, riesgos, requisitos y atributos ISO/IEC 25010 seleccionados. |
| [docs/matriz-calidad-trazabilidad.md](docs/matriz-calidad-trazabilidad.md) | Matriz necesidad → atributo → requisito → métrica → método → evidencia → decisión. |
| [docs/criterios-aceptacion.md](docs/criterios-aceptacion.md) | Criterios de aceptación, fórmulas, escala de severidad y regla de dictamen. |
| [docs/arquitectura.md](docs/arquitectura.md) | Capas, reglas de dependencia, patrones (Repository, Adapter, Factory, DI), contrato del repositorio y persistencia SQLite. |
| [docs/plan-pruebas.md](docs/plan-pruebas.md) | Plan de pruebas (ISO/IEC/IEEE 29119-3): objetivo, alcance, ambiente, estrategia, riesgos, roles y criterios. |
| [docs/casos-prueba.md](docs/casos-prueba.md) | Especificación de los 13 casos del catálogo y de las verificaciones arquitectónicas y de fiabilidad. |
| [docs/reporte-resultados.md](docs/reporte-resultados.md) | Resultados de las ejecuciones, métricas, evaluación de los criterios, limitaciones y riesgos residuales. |
| [docs/defectos.md](docs/defectos.md) | Registro de defectos: severidad, causa, corrección, estado y evidencias. |
| [docs/evidencias/](docs/evidencias/) | Salidas reales de las verificaciones y ejecuciones. |

### Cómo regenerar las evidencias principales

| Evidencia | Comando |
|---|---|
| Ejecución de la suite e informe JSON | `npm run test:report` |
| Métricas del catálogo (F-01 a F-03) | `npm run metrics`, o `node scripts/metricas.js docs/evidencias/resultados-reejecucion.json` para recalcular las registradas |
| Cobertura de código (F-07) | `npm run test:coverage` |
| Independencia de las pruebas | `npm test -- --randomize` |
| Instalación limpia | Clonar el repositorio en un directorio vacío y ejecutar `nvm use`, `npm ci` y `npm test` |
| Auditoría de dependencias | `npm audit --omit=dev` y `npm audit` |

## Resultados

| Indicador | Resultado |
|---|---|
| Casos del catálogo aprobados | 13/13 (ejecución 1: 12/13) |
| Verificaciones arquitectónicas y de fiabilidad | 6/6 y 3/3 |
| Criterios de aceptación satisfechos | 10/10 |
| Defectos | 1 registrado (alta), 1 cerrado |
| Cobertura de código | 96,88 % sentencias, 93,54 % ramas |

## Estado del proyecto

Evaluación completada. Dictamen: **Aceptable con condiciones**, que se explican en el [informe de validación](docs/informe-validacion.md).
