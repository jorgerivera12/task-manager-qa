# Arquitectura del producto

Este documento describe la arquitectura de `task-manager-qa` y las decisiones que la sustentan. El diseño responde a los requisitos de mantenibilidad del [análisis de calidad](analisis-calidad.md): modularidad (RNF-05), sustituibilidad de la persistencia (RNF-06) y capacidad de prueba (RNF-07). También responde a los requisitos de fiabilidad de la persistencia (RNF-01 a RNF-04).

## 1. Principios de diseño

- **Separación de responsabilidades:** cada módulo tiene un único motivo de cambio.
- **Inversión de dependencias (DIP):** la lógica de negocio depende del contrato `TaskRepository` y no de SQLite.
- **Inyección de dependencias (DI):** el servicio recibe el repositorio en su constructor. Las dependencias se componen en un único módulo, sin frameworks de inyección.
- **Configuración centralizada:** solo `src/config/env.js` lee variables de entorno.
- **Sencillez:** sin ORM, sin clases de entidad ni abstracciones que no respondan a un requisito.

## 2. Vista de capas

```text
                  HTTP (Express 5)
                        │
   routes/tasks.routes.js ──► controllers/task.controller.js
                                        │
                                        ▼
            validators/ ◄── services/task.service.js ──► contracts/task.repository.js
            constants/                                          ▲ (implementa)
            errors/                                             │
                                infrastructure/persistence/sqlite/sqlite-task.repository.js
                                        ▲                       │
                                        │ crea                  ▼
               container.js ──► infrastructure/persistence/repository.factory.js
                    ▲                                     node:sqlite (DatabaseSync)
                    │
        server.js (carga la configuración, compone, escucha y cierra)
```

| Capa o módulo | Responsabilidad |
|---|---|
| `config/env.js` | Leer y validar las variables de entorno (`PORT`, `NODE_ENV`, `DB_PROVIDER`, `DB_PATH`) y devolver una configuración inmutable. |
| `constants/task-status.js` | Definir los estados válidos de una tarea. |
| `errors/app-error.js` | Jerarquía de errores de aplicación con códigos estables, independiente del motor y del protocolo HTTP. |
| `contracts/task.repository.js` | Contrato abstracto del repositorio y verificación de implementaciones (`assertTaskRepository`). |
| `infrastructure/persistence/sqlite/` | Todo lo específico de SQLite: conexión, esquema, sentencias SQL, adaptador y traducción de errores. |
| `infrastructure/persistence/repository.factory.js` | Seleccionar y construir el repositorio según `DB_PROVIDER`. |
| `validators/task.validator.js` | Validar y normalizar las entradas. Rechaza campos desconocidos y cuenta las longitudes en caracteres Unicode (*code points*), igual que `length()` de SQLite. |
| `services/task.service.js` | Reglas de negocio: construir la tarea (identificador, estado inicial y fechas) y lanzar `NotFoundError`. Recibe el repositorio, el generador de identificadores y el reloj por el constructor. |
| `controllers/task.controller.js`, `routes/tasks.routes.js` | Traducir entre HTTP y el servicio, y declarar las rutas. |
| `middlewares/error-handler.js` | Convertir cualquier error en una respuesta `{ error: { code, message, details? } }` y registrar en el servidor la causa interna de los errores 5xx. |
| `container.js` | Raíz de composición: único módulo que invoca la factory. Admite inyectar un repositorio alternativo (por ejemplo, en memoria para las pruebas). |
| `app.js` | `createApp({ taskService })`: construye la aplicación Express sin abrir puertos. |
| `server.js` | Cargar la configuración, componer la aplicación, escuchar y cerrar de forma ordenada ante `SIGINT` o `SIGTERM`. |

## 3. Reglas de dependencia

1. `node:sqlite` y las sentencias SQL solo aparecen en `src/infrastructure/persistence/sqlite/`.
2. Ningún módulo fuera de `src/infrastructure/` importa de esa capa, con una única excepción: `container.js` importa la factory.
3. Los servicios dependen del contrato (`contracts/`), nunca de una implementación concreta.
4. Las rutas, los controladores y los servicios no ejecutan consultas ni conocen el proveedor configurado.

Estas reglas se verifican con una inspección automatizada de importaciones (VA-05) y una comprobación de que existe un único punto de composición (VA-06).

## 4. Patrones aplicados

| Patrón o principio | Dónde se aplica | Propósito |
|---|---|---|
| Repository | `contracts/task.repository.js` | Ofrecer a la lógica de negocio una colección de tareas sin exponer cómo se almacenan. |
| Adapter | `sqlite/sqlite-task.repository.js` | Adaptar la API síncrona de `DatabaseSync` al contrato asíncrono, convertir las filas (`snake_case`) en objetos de dominio (`camelCase`) y traducir los errores. |
| Factory | `persistence/repository.factory.js` | Concentrar en un único lugar la decisión de qué implementación se construye. |
| Inversión e inyección de dependencias | Constructor del servicio y `container.js` | Permitir que las pruebas usen un repositorio en memoria y que el motor se cambie sin modificar los consumidores. |
| Traducción de errores | `sqlite/sqlite-error.mapper.js` | Impedir que los errores propios del motor lleguen a las capas superiores. |

## 5. Contrato `TaskRepository`

JavaScript no dispone de interfaces nativas. Por eso expreso el contrato con tres mecanismos complementarios:

- Una clase base abstracta que no se puede instanciar y cuyos métodos lanzan `NotImplementedError`.
- La documentación JSDoc de cada operación.
- Una suite de pruebas de contrato reutilizable, que debe aprobar toda implementación.

| Método | Entrada | Resultado | Errores |
|---|---|---|---|
| `create(task)` | Tarea completa construida por el servicio | `Promise<Task>` con la tarea almacenada | `DataIntegrityError` (ID duplicado o restricción violada), `PersistenceError` |
| `findAll(filters)` | `{ status? }` | `Promise<Task[]>` en orden de creación | `PersistenceError` |
| `findById(id)` | Identificador | `Promise<Task \| null>` | `PersistenceError` |
| `updateStatus(id, status, updatedAt)` | Identificador, estado y fecha de modificación | `Promise<Task \| null>` con la tarea actualizada | `DataIntegrityError`, `PersistenceError` |
| `delete(id)` | Identificador | `Promise<boolean>` (`false` si no existía) | `PersistenceError` |
| `close()` | — | `Promise<void>`; idempotente | `PersistenceError` |

Reglas comunes: todas las operaciones son asíncronas, devuelven copias de los datos y no validan reglas de negocio, porque reciben datos ya validados por el servicio.

**Decisiones sobre la firma:**

- `updateStatus` recibe `updatedAt` como tercer parámetro. Así, la fecha de modificación la calcula el servicio, que también fija `createdAt` al crear la tarea. La regla de negocio queda en un solo lugar y no se repite en cada implementación del repositorio. Además, el servicio puede probarse con un reloj controlado.
- `close()` forma parte del contrato como operación de ciclo de vida. Por defecto no hace nada, para las implementaciones que no tienen recursos que liberar. Esto evita que otras capas tengan que conocer la conexión subyacente para cerrarla.

## 6. Implementación SQLite

### 6.1. Esquema

El esquema (`schema.sql`) se aplica automáticamente cuando la base es nueva (`PRAGMA user_version = 0`), dentro de una transacción, y deja registrada la versión 1. Si la base ya está inicializada, no se escribe nada al abrirla. Por eso puede abrirse aunque el archivo no admita escritura, y las lecturas siguen disponibles.

| Columna | Restricción | Propósito |
|---|---|---|
| `id` | `TEXT NOT NULL PRIMARY KEY`, no vacío | Identidad única de la tarea |
| `title` | `NOT NULL`, como máximo 100 caracteres y al menos 3 sin espacios laterales | Segunda barrera frente a títulos inválidos |
| `description` | `NULL` o como máximo 500 caracteres | Segunda barrera frente a textos excesivos |
| `status` | `NOT NULL`, `CHECK (status IN ('pending','in_progress','completed'))` | Solo estados válidos |
| `created_at`, `updated_at` | `NOT NULL`, `updated_at >= created_at` | Coherencia temporal |

La tabla se declara `STRICT`, de modo que SQLite rechaza valores de un tipo distinto al declarado. El índice `idx_tasks_status` sirve a las consultas filtradas por estado. La lista de estados del `CHECK` duplica deliberadamente `TASK_STATUSES`; una prueba automatizada verifica que ambas coinciden (VF-03).

### 6.2. Configuración de la conexión

| PRAGMA | Valor | Justificación |
|---|---|---|
| `journal_mode` | `DELETE` (solo en archivos) | Diario de reversión: las transacciones no confirmadas se descartan al reabrir la base, y abrir un archivo sin permiso de escritura no crea archivos auxiliares. Sustituye a `WAL` como corrección de DEF-01 (ver la nota siguiente). |
| `synchronous` | `FULL` | Prioriza la durabilidad de cada transacción confirmada frente al rendimiento de escritura (conflicto de atributos aceptado). |
| `busy_timeout` | `5000` ms | Espera ante bloqueos temporales en lugar de fallar de inmediato. |

**Cambio de decisión (DEF-01).** La configuración inicial usaba `journal_mode = WAL`. La ejecución 1 mostró que, al abrir en ese modo un archivo sin permiso de escritura, SQLite crea `-wal` y `-shm` con los mismos permisos y no los elimina al cerrar, por lo que la escritura no se recuperaba al restaurar el permiso de la base (CP-13). Con el diario de reversión se conserva la garantía de CP-12 y se elimina ese estado residual. La ventaja que se pierde, que los lectores no bloqueen a los escritores, no es relevante para una aplicación de un solo proceso. Una base creada en modo WAL se convierte al abrirse con permiso de escritura. El análisis está en [defectos.md](defectos.md) y en [04-diagnostico-def-01.txt](evidencias/04-diagnostico-def-01.txt).

### 6.3. Consultas

Todas las operaciones usan sentencias preparadas con parámetros `?`. Las únicas interpolaciones en el SQL insertan constantes del código: la lista fija de columnas y la versión del esquema. Ningún dato recibido se concatena. `updateStatus` utiliza `UPDATE … RETURNING`, de modo que actualizar y devolver la tarea es una única sentencia atómica. El listado se ordena por `created_at` y, en caso de empate, por `rowid`, lo que conserva el orden de inserción.

### 6.4. Política ante fallos

- **Base de datos dañada:** nunca se elimina, renombra ni sobrescribe automáticamente. La apertura falla con `PersistenceError` y el archivo queda intacto para su diagnóstico manual.
- **Fallo de escritura** (solo lectura, disco lleno, error de E/S): la operación falla con `PersistenceError`, sin alterar los registros existentes.
- **Interrupción con una transacción abierta:** SQLite descarta los cambios no confirmados al reabrir la base.

### 6.5. Traducción de errores

La clasificación usa el código numérico de SQLite (`errcode`) y no el texto del mensaje. El error original se conserva en `cause` para el diagnóstico interno.

| Código primario de SQLite | Error de aplicación | HTTP |
|---|---|---|
| 19 `CONSTRAINT` (incluye CHECK, PRIMARY KEY, NOT NULL) | `DataIntegrityError` | 409 |
| 8 `READONLY` | `PersistenceError` | 500 |
| 5 `BUSY`, 6 `LOCKED` | `PersistenceError` | 500 |
| 10 `IOERR`, 13 `FULL`, 14 `CANTOPEN` | `PersistenceError` | 500 |
| 11 `CORRUPT`, 26 `NOTADB` | `PersistenceError` | 500 |
| Cualquier otro error | `PersistenceError` | 500 |

Los mensajes de los errores de aplicación no mencionan el motor ni reproducen el mensaje original.

## 7. Selección del proveedor y ciclo de vida

La factory mantiene un registro de proveedores (`DEFAULT_PROVIDERS`) indexado por el valor de `DB_PROVIDER`. Si el proveedor no está registrado, lanza `ConfigurationError`. Antes de devolver el repositorio, comprueba que implementa todos los métodos del contrato.

La creación es **asíncrona** por dos motivos:

1. Cada proveedor se carga con `import()` solo cuando se selecciona. Así, el controlador de un motor no instalado no impide arrancar con otro proveedor.
2. Los motores cliente-servidor necesitan establecer la conexión de forma asíncrona.

El repositorio se crea una vez al arrancar y se cierra con `close()` durante el cierre ordenado del servidor.

## 8. Cómo incorporar un nuevo proveedor

1. Crear `src/infrastructure/persistence/<proveedor>/` con una clase que extienda `TaskRepository` y traduzca los errores del motor a errores de aplicación.
2. Registrar el proveedor en `DEFAULT_PROVIDERS` de la factory.
3. Ejecutar la suite de contrato con la nueva implementación.
4. Configurar `DB_PROVIDER=<proveedor>` y las variables de conexión que requiera, añadiéndolas a `src/config/env.js`.

No es necesario modificar rutas, controladores, servicios ni validadores.

## 9. Sustituir no es migrar

La arquitectura permite **sustituir la implementación** de la persistencia con un impacto acotado a la capa de infraestructura y a la configuración. Eso **no** convierte en automática la **migración** de una base existente a otro motor. Trasladar el esquema y los datos requiere:

- Scripts de migración.
- Adaptar los tipos y las restricciones (por ejemplo, `CHECK` y `STRICT` no tienen un equivalente directo en todos los motores).
- Pruebas que verifiquen que los datos migrados son equivalentes.

Esa migración queda fuera del alcance del producto y se considera un riesgo residual.
