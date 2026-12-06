# Especificación de casos de prueba

Casos diseñados a partir de los requisitos y riesgos del [análisis de calidad](analisis-calidad.md), antes de automatizarlos. La estrategia, el ambiente y los criterios de entrada y salida están en el [plan de pruebas](plan-pruebas.md); los criterios con los que se juzgan los resultados, en los [criterios de aceptación](criterios-aceptacion.md).

## 1. Resumen

| Categoría | Identificadores | Cantidad | Uso en las métricas |
|---|---|---|---|
| Catálogo académico: positivos | CP-01 a CP-05 | 5 | Base de F-01 a F-04 |
| Catálogo académico: negativos y de límite | CP-06 a CP-10 | 5 | Base de F-01 a F-04 |
| Catálogo académico: recuperación | CP-11 a CP-13 | 3 | Base de F-01 a F-04 |
| Verificaciones arquitectónicas | VA-01 a VA-06 | 6 | Se informan aparte; sustentan CA-09 |
| Verificaciones complementarias de fiabilidad | VF-01 a VF-03 | 3 | Se informan aparte; sustentan CA-10 |

Los 13 casos del catálogo cumplen la cantidad mínima exigida (4 positivos, 3 negativos o de límite y 1 de recuperación). Todos se automatizan.

**Convenciones comunes:**

- Las respuestas de error tienen el formato `{ error: { code, message, details? } }`.
- "Sin cambios en la base" significa que el listado de tareas posterior es idéntico al anterior.
- Un caso con varias variantes (datos parametrizados) está **aprobado solo si todas sus variantes se aprueban**.

## 2. Catálogo académico

### CP-01 — Crear una tarea válida

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Positivo / Alta |
| Requisitos / atributo | RF-01, RF-05 / Adecuación funcional |
| Técnica | Partición de equivalencia (clase válida) |
| Precondiciones | Aplicación compuesta sobre SQLite `:memory:` sin tareas. |
| Datos | `{ "title": "Preparar informe", "description": "Redactar el apartado de métricas" }` y `{ "title": "  Revisar casos  " }` |
| Pasos | 1. `POST /api/tasks` con cada cuerpo. 2. `GET /api/tasks/:id` con el identificador devuelto. |
| Resultado esperado | 201 con cabecera `Location: /api/tasks/<id>`. Cuerpo con `id` en formato UUID, `title` sin espacios laterales, `description` (o `null` si se omite), `status: "pending"` y `createdAt = updatedAt` en formato ISO 8601. La consulta posterior devuelve 200 con los mismos datos. |
| Automatización | `tests/catalog/tasks.api.test.js` |

### CP-02 — Listar tareas con y sin filtro

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Positivo / Alta |
| Requisitos / atributo | RF-02 / Adecuación funcional |
| Técnica | Partición de equivalencia (sin filtro y con cada estado válido) |
| Precondiciones | Base vacía. |
| Datos | Tres tareas creadas en orden (A, B, C); B pasa a `in_progress` y C a `completed`. |
| Pasos | 1. `GET /api/tasks` sobre la base vacía. 2. Crear A, B y C y cambiar sus estados. 3. `GET /api/tasks`. 4. `GET /api/tasks?status=<estado>` para los tres estados. |
| Resultado esperado | 1: 200 con `[]`. 3: 200 con `[A, B, C]` en orden de creación. 4: 200 con `[A]`, `[B]` y `[C]`, respectivamente. |
| Automatización | `tests/catalog/tasks.api.test.js` |

### CP-03 — Consultar una tarea por identificador

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Positivo / Alta |
| Requisitos / atributo | RF-02 / Adecuación funcional |
| Técnica | Partición de equivalencia (identificador existente) |
| Precondiciones | Dos tareas creadas. |
| Pasos | `GET /api/tasks/:id` con el identificador de la segunda tarea. |
| Resultado esperado | 200 con un objeto idéntico al devuelto al crearla, y no con la otra tarea. |
| Automatización | `tests/catalog/tasks.api.test.js` |

### CP-04 — Actualizar el estado

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Positivo / Alta |
| Requisitos / atributo | RF-03, RF-05 / Adecuación funcional |
| Técnica | Transición de estados |
| Precondiciones | Una tarea en `pending`; reloj del servicio controlado. |
| Pasos | 1. `PATCH /api/tasks/:id/status` con `in_progress`. 2. Lo mismo con `completed`. 3. Lo mismo con `pending`. 4. `GET /api/tasks/:id` después de cada cambio. |
| Resultado esperado | Cada `PATCH` devuelve 200 con el nuevo `status`, `updatedAt` mayor o igual que el anterior y `createdAt` sin cambios. Cada consulta posterior refleja el estado guardado. |
| Automatización | `tests/catalog/tasks.api.test.js` |

### CP-05 — Eliminar una tarea

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Positivo / Alta |
| Requisitos / atributo | RF-04, RF-05 / Adecuación funcional |
| Técnica | Partición de equivalencia (identificador existente) |
| Precondiciones | Dos tareas creadas (A y B). |
| Pasos | 1. `DELETE /api/tasks/<A>`. 2. `GET /api/tasks/<A>`. 3. `GET /api/tasks`. |
| Resultado esperado | 1: 204 sin cuerpo. 2: 404 `NOT_FOUND`. 3: 200 con `[B]`, que no se ve afectada. |
| Automatización | `tests/catalog/tasks.api.test.js` |

### CP-06 — Rechazar títulos inválidos

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Negativo / Media |
| Requisitos / atributo | RF-06 / Adecuación funcional (corrección), Fiabilidad |
| Técnica | Partición de equivalencia (clases inválidas) |
| Precondiciones | Una tarea existente. |
| Datos (variantes) | Sin `title`; `null`; `""`; `"     "`; `123`; `["Tarea"]`; `{ "title": "Tarea válida", "status": "completed" }` (campo no permitido). |
| Pasos | `POST /api/tasks` con cada variante y, a continuación, `GET /api/tasks`. |
| Resultado esperado | 400 `VALIDATION_ERROR`, con `details` que identifica el campo (`title` o el campo no permitido). Sin cambios en la base. |
| Automatización | `tests/catalog/tasks.api.test.js` (parametrizado) |

### CP-07 — Valores límite de título y descripción

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Límite / Media |
| Requisitos / atributo | RF-06 / Adecuación funcional (corrección) |
| Técnica | Análisis de valores límite |
| Datos (variantes) | Título de 2, 3, 100 y 101 caracteres; título `"  ab  "` (2 tras eliminar los espacios) y `"  abc  "` (3); título de 3 caracteres fuera del plano multilingüe básico (`"𝐀𝐁𝐂"`, letras matemáticas U+1D400 a U+1D402: 3 *code points*, 6 unidades UTF-16); descripción de 500 y 501 caracteres. |
| Pasos | `POST /api/tasks` con cada variante. |
| Resultado esperado | Se aceptan (201) los títulos de 3 y 100, `"  abc  "` (guardado como `"abc"`), `"𝐀𝐁𝐂"` y la descripción de 500. Se rechazan (400 `VALIDATION_ERROR`) los títulos de 2 y 101, `"  ab  "` y la descripción de 501. |
| Automatización | `tests/catalog/tasks.api.test.js` (parametrizado) |

### CP-08 — Rechazar estados inválidos

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Negativo / Media |
| Requisitos / atributo | RF-03, RF-06 / Adecuación funcional (corrección) |
| Técnica | Partición de equivalencia (clases inválidas) |
| Precondiciones | Una tarea en `pending`. |
| Datos (variantes) | `"done"`, `"PENDING"`, `null`, `5`, cuerpo `{}` y `{ "status": "completed", "title": "x" }`. |
| Pasos | `PATCH /api/tasks/:id/status` con cada variante y, a continuación, `GET /api/tasks/:id`. |
| Resultado esperado | 400 `VALIDATION_ERROR`; la tarea conserva `status: "pending"` y su `updatedAt` original. |
| Automatización | `tests/catalog/tasks.api.test.js` (parametrizado) |

### CP-09 — Operar sobre un identificador inexistente

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Negativo / Media |
| Requisitos / atributo | RF-07 / Fiabilidad (tolerancia a fallos) |
| Técnica | Partición de equivalencia (identificador inexistente) |
| Precondiciones | Una tarea existente. |
| Datos | Un UUID válido que no existe en la base. |
| Pasos | `GET`, `PATCH …/status` (con un estado válido) y `DELETE` sobre el identificador inexistente; después, `GET /api/tasks`. |
| Resultado esperado | Las tres operaciones devuelven 404 `NOT_FOUND`, con el identificador en `details`. Sin cambios en la base. |
| Automatización | `tests/catalog/tasks.api.test.js` (parametrizado) |

### CP-10 — Cuerpos malformados

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Negativo / Media |
| Requisitos / atributo | RF-07 / Fiabilidad (tolerancia a fallos) |
| Técnica | Partición de equivalencia (cuerpos no válidos) |
| Datos (variantes) | JSON sin cerrar (`{"title": "x"`); un arreglo (`["x"]`); un valor primitivo JSON (`"texto"`); un cuerpo de más de 10 KB. |
| Pasos | `POST /api/tasks` con cada variante y, a continuación, `GET /api/tasks`. |
| Resultado esperado | JSON sin cerrar: 400 `INVALID_JSON`. Arreglo: 400 `VALIDATION_ERROR`. Valor primitivo: 400 con formato de error uniforme (código `INVALID_JSON` o `VALIDATION_ERROR`; ambos satisfacen RF-07). Cuerpo grande: 413 `PAYLOAD_TOO_LARGE`. En todos los casos la consulta posterior devuelve 200, es decir, el servidor sigue atendiendo, y no hay cambios en la base. |
| Automatización | `tests/catalog/tasks.api.test.js` (parametrizado) |

### CP-11 — Recuperación tras un reinicio

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Recuperación / Alta |
| Requisitos / atributo | RNF-01 / Fiabilidad (recuperación) |
| Técnica | Reinicio controlado sobre un archivo persistente |
| Precondiciones | Archivo SQLite nuevo en un directorio temporal. |
| Pasos | 1. Componer la aplicación sobre el archivo. 2. Crear tres tareas (A, B y C), pasar B a `completed` y eliminar C. 3. Cerrar la aplicación (`close()`). 4. Componer una aplicación nueva sobre el mismo archivo. 5. `GET /api/tasks`. |
| Resultado esperado | 200 con exactamente `[A (pending), B (completed)]`, con los mismos identificadores, títulos y fechas confirmados antes del cierre. C no aparece. |
| Automatización | `tests/catalog/recovery.test.js` |

### CP-12 — Recuperación tras una interrupción abrupta con una transacción abierta

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Recuperación / Alta |
| Requisitos / atributo | RNF-02 / Fiabilidad (recuperación y tolerancia a fallos) |
| Técnica | Inyección de fallos (terminación del proceso con `SIGKILL`) |
| Precondiciones | Archivo SQLite temporal con una tarea A confirmada en `pending`. Linux, usuario sin privilegios. |
| Pasos | 1. Lanzar un proceso hijo que abre la base con `openDatabase` (la misma configuración que usa la aplicación), inicia una transacción, inserta una tarea X, cambia A a `completed` y avisa al proceso padre sin confirmar. 2. El padre termina el hijo con `SIGKILL`. 3. Componer la aplicación sobre el mismo archivo. 4. `GET /api/tasks`. 5. `POST /api/tasks` con una tarea nueva y `GET /api/tasks`. |
| Resultado esperado | El hijo termina por `SIGKILL`. 4: 200 con `[A]` en `pending`, sin X. 5: 201 y el listado contiene A y la nueva tarea, porque la base sigue operativa. |
| Observación | El caso verifica la garantía de atomicidad del motor con la configuración que usa la aplicación (`openDatabase`, con el diario de reversión, `journal_mode = DELETE`), no una lógica transaccional propia. |
| Automatización | `tests/catalog/recovery.test.js` con `tests/support/interrupted-transaction.child.js` |

### CP-13 — Fallo de escritura controlado

| Campo | Contenido |
|---|---|
| Tipo / prioridad | Recuperación / Alta |
| Requisitos / atributo | RNF-03, RF-07 / Fiabilidad (tolerancia a fallos) |
| Técnica | Inyección de fallos (archivo sin permiso de escritura) |
| Precondiciones | Archivo SQLite temporal con dos tareas (A y B). Linux, usuario sin privilegios. Si se ejecuta como `root`, el fallo no se puede provocar y el caso se informa como **no ejecutado**. |
| Pasos | 1. Cerrar la aplicación y quitar el permiso de escritura (`chmod 444`). 2. Componer la aplicación sobre el archivo. 3. `POST /api/tasks`, `PATCH /api/tasks/<A>/status` y `DELETE /api/tasks/<B>`. 4. `GET /api/tasks`. 5. Cerrar, restaurar el permiso (`chmod 644`), componer de nuevo y hacer `POST /api/tasks`. |
| Resultado esperado | 3: las tres operaciones devuelven 500 `PERSISTENCE_ERROR`, y el cuerpo no contiene texto del motor (ni "sqlite" ni "readonly", sin distinguir mayúsculas). 4: 200 con `[A, B]` sin cambios, porque las lecturas siguen disponibles. 5: 201, porque la escritura se recupera al restaurar el permiso. |
| Automatización | `tests/catalog/recovery.test.js` |

## 3. Verificaciones arquitectónicas

| ID | Verificación | Requisitos | Técnica | Resultado esperado | Automatización |
|---|---|---|---|---|---|
| VA-01 | La suite de contrato se ejecuta con `SqliteTaskRepository` sobre `:memory:`. | RF-05, RNF-06 | Prueba de contrato | Se aprueban todas las comprobaciones del contrato (sección 3.1). | `tests/contracts/sqlite-task.repository.contract.test.js` |
| VA-02 | La misma suite se ejecuta con `InMemoryTaskRepository`. | RNF-06 | Prueba de contrato | Se aprueban todas las comprobaciones, sin modificar la suite: el contrato es reutilizable. | `tests/contracts/in-memory-task.repository.contract.test.js` |
| VA-03 | `TaskService` con un repositorio en memoria y con dobles. | RNF-07 | Unitaria con dobles | Construye la tarea con el identificador y el reloj inyectados; no llama al repositorio si la validación falla; lanza `NotFoundError` cuando el repositorio devuelve `null` o `false`; propaga sin alterar un `PersistenceError`; rechaza en el constructor un objeto que no implementa el contrato (`TypeError`). | `tests/unit/task.service.test.js` |
| VA-04 | La API se compone con `buildContainer` y un repositorio en memoria inyectado. | RNF-06 | Integración con un repositorio alternativo | Crear, listar, consultar, cambiar el estado y eliminar responden como en CP-01 a CP-05. La composición funciona con `DB_PROVIDER` no registrado, lo que demuestra que no se invoca la factory. No se modifica el código de rutas, controladores ni servicio. | `tests/integration/alternative-repository.test.js` |
| VA-05 | Inspección automatizada de las importaciones de `src/`. | RNF-05, RNF-06 | Análisis estático | 0 violaciones: `node:sqlite` y las sentencias SQL solo aparecen en `src/infrastructure/persistence/sqlite/`; ningún módulo fuera de `src/infrastructure/` la importa, salvo `container.js` (factory); el servicio solo importa contratos, constantes, errores, validadores y módulos nativos de Node.js. | `tests/architecture/dependencies.test.js` |
| VA-06 | Punto único de composición, factory y configuración. | RNF-06 | Inspección y unitaria | `createTaskRepository` solo se referencia en `container.js`. La factory devuelve un `SqliteTaskRepository` para `sqlite`, lanza `ConfigurationError` para un proveedor no registrado, acepta un registro alternativo de proveedores y rechaza (`TypeError`) uno incompleto. `loadConfig` aplica los valores por defecto, usa `:memory:` en `test` sin `DB_PATH` y rechaza valores inválidos. | `tests/architecture/dependencies.test.js`, `tests/unit/repository.factory.test.js`, `tests/unit/env.test.js` |

### 3.1. Comprobaciones de la suite de contrato (VA-01 y VA-02)

| ID | Comprobación |
|---|---|
| CT-01 | La implementación supera `assertTaskRepository` y no se puede instanciar el contrato abstracto. |
| CT-02 | `create` devuelve la tarea almacenada con los mismos valores recibidos. |
| CT-03 | `findAll` devuelve `[]` sin datos, y las tareas en orden de creación aunque compartan `createdAt`. |
| CT-04 | `findAll({ status })` devuelve solo las tareas con ese estado. |
| CT-05 | `findById` devuelve la tarea o `null` si no existe. |
| CT-06 | `updateStatus` devuelve la tarea con el nuevo `status` y `updatedAt`, o `null` si no existe. |
| CT-07 | `delete` devuelve `true` si la tarea existía y `false` si no. |
| CT-08 | Modificar un objeto devuelto no altera lo almacenado. |
| CT-09 | `create` con un identificador existente lanza `DataIntegrityError`. |
| CT-10 | `close` es idempotente. |

## 4. Verificaciones complementarias de fiabilidad

| ID | Verificación | Requisitos | Técnica | Resultado esperado | Automatización |
|---|---|---|---|---|---|
| VF-01 | Traducción de errores del motor. | RF-07, RNF-03 | Unitaria | Los códigos 275, 1555 y 1299 (restricciones) producen `DataIntegrityError`. Los códigos 8, 5, 6, 10, 13, 14, 11 y 26 producen `PersistenceError` con un mensaje propio. Un error ajeno al motor produce `PersistenceError` con el mensaje genérico. Un `AppError` se devuelve sin cambios. El error original se conserva en `cause` y ningún mensaje traducido contiene "SQLITE". | `tests/unit/sqlite-error.mapper.test.js` |
| VF-02 | Base de datos dañada. | RNF-03 | Inyección de fallos | Un archivo con contenido que no es una base de datos hace que `createTaskRepository` (y `buildContainer`) fallen con `PersistenceError`. El SHA-256 del archivo es idéntico antes y después, y no se crean archivos adicionales en el directorio. | `tests/integration/corrupt-database.test.js` |
| VF-03 | Restricciones del esquema. | RNF-04 | Integración sobre el esquema | Inserciones directas con estado inválido, título nulo, título de menos de 3 caracteres sin espacios laterales, título de 101, descripción de 501, `updated_at < created_at` o identificador duplicado se rechazan con un error de restricción. Los tres valores de `TASK_STATUSES` se aceptan. La lista del `CHECK` del esquema coincide con `TASK_STATUSES`. Un título con sintaxis SQL (`x'); DROP TABLE tasks;--`) creado mediante la API se almacena de forma literal y la tabla permanece intacta. | `tests/integration/schema-constraints.test.js` |

## 5. Cobertura de requisitos por los casos

| Requisito | Casos y verificaciones |
|---|---|
| RF-01 | CP-01 |
| RF-02 | CP-02, CP-03 |
| RF-03 | CP-04, CP-08 |
| RF-04 | CP-05 |
| RF-05 | CP-01, CP-04, CP-05, VA-01 |
| RF-06 | CP-06, CP-07, CP-08 |
| RF-07 | CP-09, CP-10, CP-13, VF-01 |
| RNF-01 | CP-11 |
| RNF-02 | CP-12 |
| RNF-03 | CP-13, VF-01, VF-02 |
| RNF-04 | VF-03 |
| RNF-05 | VA-05 |
| RNF-06 | VA-01 a VA-06 |
| RNF-07 | VA-03 y medición de cobertura (CA-06) |
| RNF-08 | Instalación limpia registrada (CA-08) |

Los 15 requisitos tienen al menos un caso o verificación asignado.
