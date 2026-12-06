# Plan de pruebas

Plan de pruebas elaborado según la estructura de documentación de ISO/IEC/IEEE 29119-3. Los criterios con los que se juzgarán los resultados no se redefinen aquí: están en los [criterios de aceptación](criterios-aceptacion.md), versionados antes de implementar el producto.

| Elemento | Valor |
|---|---|
| Producto | `task-manager-qa`: API REST de gestión de tareas |
| Versión objeto de prueba | Commit `e97e68f` (API REST con validación e inyección de dependencias), más las correcciones que surjan de los defectos registrados |
| Fecha del plan | 6 de diciembre de 2026 |
| Documentos relacionados | [Análisis de calidad](analisis-calidad.md) · [Matriz de calidad y trazabilidad](matriz-calidad-trazabilidad.md) · [Criterios de aceptación](criterios-aceptacion.md) · [Arquitectura](arquitectura.md) · [Casos de prueba](casos-prueba.md) |

## 1. Objetivo

Obtener evidencia objetiva y reproducible de que el producto cumple los requisitos RF-01 a RF-07 y RNF-01 a RNF-08, para determinar el grado de cumplimiento de los criterios CA-01 a CA-10 y fundamentar el dictamen de entrega.

## 2. Alcance

| Incluido | Excluido |
|---|---|
| Operaciones de la API: crear, listar, filtrar, consultar, cambiar el estado y eliminar | Interfaz gráfica |
| Validación de entradas y manejo de errores HTTP | Autenticación y autorización |
| Persistencia SQLite: esquema, restricciones, durabilidad y atomicidad | Pruebas de carga, rendimiento y concurrencia multiproceso |
| Recuperación ante reinicio, interrupción abrupta, fallo de escritura y archivo dañado | Cortes de energía o fallos de hardware reales |
| Contrato del repositorio, inyección de dependencias y reglas de dependencia entre capas | Otros sistemas operativos y versiones de Node.js |
| Cobertura de código de `src/` (excepto `server.js`) | Migración de datos hacia otros motores |

**Elementos de prueba:** los módulos de `src/` descritos en la [arquitectura](arquitectura.md). `src/server.js` solo contiene el arranque y se verifica con el smoke test (`evidencias/02-smoke-api.txt`). Por eso queda fuera de la medición de cobertura.

## 3. Ambiente de prueba

| Componente | Versión o configuración |
|---|---|
| Sistema operativo | Ubuntu 24.04.4 LTS (Linux 6.14), usuario sin privilegios de administrador |
| Node.js / npm | 24.23.0 / 11.21.3 (fijado con `.nvmrc`) |
| SQLite | 3.54.1 (embebido en `node:sqlite`) |
| Express / Jest / Supertest | 5.3.0 / 30.5.2 / 7.3.2 |
| Ejecución de Jest | `node --experimental-vm-modules node_modules/jest/bin/jest.js` (módulos ES) |

El ambiente está registrado en [`evidencias/00-entorno.txt`](evidencias/00-entorno.txt). Si se ejecuta la suite en un ambiente distinto, por ejemplo en integración continua, la evidencia correspondiente indicará su configuración.

## 4. Estrategia

### 4.1. Niveles y tipos de prueba

| Nivel | Qué se prueba | Tipo | Identificadores |
|---|---|---|---|
| Integración HTTP | La API completa con Supertest sobre SQLite `:memory:` | Funcional, negativa y de valores límite | CP-01 a CP-10 |
| Recuperación | La API y la persistencia sobre archivos SQLite temporales | Recuperación con inyección de fallos | CP-11 a CP-13 |
| Contrato | Toda implementación de `TaskRepository` | Conformidad con el contrato | VA-01, VA-02 |
| Unitario | El servicio con dobles; la factory y la configuración | Funcional y estructural | VA-03, VA-06 |
| Integración con repositorio alternativo | La API compuesta con un repositorio en memoria | Sustituibilidad | VA-04 |
| Inspección automatizada | Importaciones y uso de la factory en `src/` | Análisis estático | VA-05, VA-06 |
| Complementario de fiabilidad | El traductor de errores, la base dañada y las restricciones del esquema | Tolerancia a fallos e integridad | VF-01 a VF-03 |

### 4.2. Técnicas de diseño

- **Partición de equivalencia:** clases válidas e inválidas de cada entrada (título, descripción, estado, cuerpo, identificador).
- **Análisis de valores límite:** longitudes 2, 3, 100 y 101 del título y 500 y 501 de la descripción, con y sin espacios laterales.
- **Inyección de fallos:** interrupción abrupta (`SIGKILL`) de un proceso con una transacción abierta, archivo sin permiso de escritura y archivo que no es una base de datos.
- **Pruebas de contrato:** una suite reutilizable que debe aprobar toda implementación del repositorio.
- **Análisis estático automatizado:** comprobación de las reglas de dependencia sobre el código fuente.

### 4.3. Automatización

Todos los casos y verificaciones se automatizan con Jest y Supertest. Cada `describe` incluye el identificador del caso (`CP-XX`, `VA-XX` o `VF-XX`), lo que permite vincular cada resultado con su especificación y calcular las métricas por caso.

| Directorio | Contenido |
|---|---|
| `tests/catalog/` | CP-01 a CP-13 |
| `tests/contracts/` | Suite de contrato reutilizable (`task-repository.contract.js`) y su ejecución con cada implementación |
| `tests/unit/` | Servicio, validador, traductor de errores, factory y configuración |
| `tests/integration/` | VA-04, VF-02 y VF-03 |
| `tests/architecture/` | Inspección de dependencias y del punto de composición |
| `tests/support/` | Repositorio en memoria, construcción de la aplicación de prueba, bases temporales y proceso hijo de CP-12 |

## 5. Datos de prueba

- Las pruebas de integración usan SQLite `:memory:`. Las de recuperación usan archivos en directorios temporales del sistema, que se eliminan al terminar cada prueba.
- **Ninguna prueba utiliza `data/tasks.db`.** La configuración aplica `:memory:` por defecto cuando `NODE_ENV=test`, valor que Jest establece automáticamente. Además, se verificará que la ejecución de la suite no crea ni modifica ese archivo.
- Cada prueba construye su propia aplicación y su propia base, de modo que no depende del orden de ejecución. La independencia se comprobará ejecutando la suite en orden aleatorio (`--randomize`).
- Cuando una prueba depende de las fechas, el reloj se inyecta en el servicio para que los resultados sean deterministas.

## 6. Riesgos del proyecto de pruebas

| ID | Riesgo | Efecto | Mitigación |
|---|---|---|---|
| RT-01 | La misma persona diseña, implementa y prueba el producto. | Sesgo de confirmación: los casos pueden no cuestionar las propias suposiciones. | Especificar los casos y sus resultados esperados a partir de los requisitos, antes de automatizarlos. Incluir verificaciones de contrato y de inspección que no dependen de la implementación. Declararlo como limitación. |
| RT-02 | Jest ejecuta módulos ES en modo experimental (`--experimental-vm-modules`). | Advertencias en la salida o un comportamiento distinto en otra versión. | Fijar las versiones de Node.js y Jest; documentar la advertencia. |
| RT-03 | CP-12 y CP-13 dependen de señales y permisos POSIX. | En Windows o con el usuario `root`, el fallo no se puede provocar. | Ejecutar como usuario sin privilegios en Linux. Si no se cumple la precondición, el caso se informa como **no ejecutado** y no como aprobado. |
| RT-04 | Las pruebas que miden fechas dependen del reloj del sistema. | Resultados no deterministas. | Inyectar el reloj en el servicio. |
| RT-05 | Pruebas que comparten estado o archivos. | Fallos intermitentes que dependen del orden. | Una base por prueba, directorios temporales y ejecución aleatoria. |
| RT-06 | Interpretar como defecto un error de la propia prueba. | Métricas de defectos incorrectas. | Analizar cada fallo antes de registrarlo (regla de cómputo 6 de los criterios). |

## 7. Roles y responsabilidades

| Rol | Responsabilidad | Responsable |
|---|---|---|
| Gestión de pruebas | Planificar, hacer el seguimiento y decidir las acciones de control | Jorge Rivera |
| Diseño de pruebas | Especificar los casos a partir de los requisitos y los riesgos | Jorge Rivera |
| Ejecución | Ejecutar la suite y registrar las evidencias | Jorge Rivera |
| Desarrollo | Diagnosticar y corregir los defectos y participar en la reejecución | Jorge Rivera |
| Negocio | Definir los criterios de aceptación y emitir el dictamen | Jorge Rivera (como responsable de la evaluación) |

Como una misma persona asume todos los roles, separé las actividades en el tiempo. Los criterios se versionaron antes de implementar, los casos se especifican antes de automatizarlos y los resultados se registran sin modificar los criterios.

## 8. Criterios de entrada, salida, suspensión y reanudación

| Tipo | Condición |
|---|---|
| **Entrada** | Ambiente verificado (`evidencias/00-entorno.txt`); criterios de aceptación versionados (commit `841abe0`); API implementada y con el smoke test superado (`evidencias/02-smoke-api.txt`); casos especificados en [casos-prueba.md](casos-prueba.md). |
| **Salida** | Todos los casos del catálogo ejecutados; resultados y defectos registrados; CA-01 a CA-10 evaluados con evidencias; riesgos residuales documentados. |
| **Suspensión** | El ambiente no cumple lo especificado (versión de Node.js distinta, `npm ci` fallido); un defecto impide arrancar la aplicación o bloquea más de la mitad de los casos; se detecta que una prueba modificó `data/tasks.db`. |
| **Reanudación** | La causa de la suspensión se corrige y queda registrada; se vuelve a ejecutar la **suite completa**, no solo los casos afectados. |

## 9. Gestión de defectos

Los defectos se registran en `docs/defectos.md` con estos campos: identificador (`DEF-XX`), caso que lo detectó, severidad (según la escala de los criterios de aceptación), descripción, resultado esperado frente al real, causa, corrección, estado y evidencia de la reejecución.

```text
Detectado → Analizado → Corregido → Reejecutado ─┬─► Cerrado
                                                  └─► Reabierto (si la reejecución falla)
```

- Antes de registrar un fallo como defecto, se analiza si su origen está en el producto o en la prueba.
- Cada corrección se verifica volviendo a ejecutar el caso afectado y la suite completa (regresión).
- Los resultados de la primera ejecución se conservan; la reejecución se registra en una evidencia separada.

## 10. Seguimiento y control

| Indicador observado | Acción de control prevista |
|---|---|
| Casos especificados frente a automatizados | Si algún caso no se puede automatizar, se documenta el motivo y se ejecuta de forma manual con su registro. |
| Casos ejecutados y aprobados | Ante un fallo, se analiza la causa y, si es un defecto del producto, se registra y se prioriza según su severidad. |
| Defectos abiertos por severidad | Un defecto crítico o alto bloquea el dictamen favorable (CA-05) y se corrige antes de cerrar las pruebas. |
| Cobertura de código | Si no se alcanza el umbral de CA-06, se analizan las ramas no cubiertas y se añaden pruebas solo cuando correspondan a un comportamiento especificado. |
| Archivo `data/tasks.db` | Si aparece o cambia durante las pruebas, se suspende la ejecución (sección 8). |

## 11. Métricas

Se calcularán las métricas F-01 a F-07 de los [criterios de aceptación](criterios-aceptacion.md), con sus reglas de cómputo: los casos del catálogo como unidad de medida, un caso aprobado solo si se aprueban todas sus variantes, y las verificaciones VA y VF informadas por separado. El cálculo se automatizará a partir del informe JSON de Jest y del resumen de cobertura, para que se pueda reproducir.

## 12. Entregables

| Entregable | Ubicación |
|---|---|
| Plan de pruebas | `docs/plan-pruebas.md` |
| Especificación de casos | `docs/casos-prueba.md` |
| Pruebas automatizadas | `tests/` |
| Registros de ejecución y reejecución | `docs/evidencias/` |
| Registro de defectos | `docs/defectos.md` |
| Resultados, métricas y riesgos residuales | `docs/reporte-resultados.md` |
| Informe de validación y dictamen | `docs/informe-validacion.md` |

## 13. Secuencia de actividades

| Orden | Actividad | Depende de |
|---|---|---|
| 1 | Implementar los recursos de apoyo y automatizar los casos y verificaciones | Especificación de casos |
| 2 | Primera ejecución completa y registro | 1 |
| 3 | Análisis de fallos, registro de defectos, corrección y reejecución completa (si procede) | 2 |
| 4 | Cálculo de métricas, interpretación y riesgos residuales | 2 y 3 |
| 5 | Informe de validación y dictamen | 4 |
