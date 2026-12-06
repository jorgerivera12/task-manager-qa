# Reporte de resultados de las pruebas

| Elemento | Valor |
|---|---|
| Objeto de prueba | API REST de gestión de tareas (`task-manager-qa`) |
| Versiones probadas | Ejecución 1: commit `99e471b` más la automatización (registrada en `6343693`). Reejecución: `6343693` más la corrección de DEF-01 (registrada en `0a65c68`). Cobertura, inspección e instalación limpia: `0a65c68`. |
| Ambiente | Ubuntu 24.04.4 LTS, Node.js 24.23.0, npm 11.21.3, SQLite 3.54.1, usuario sin privilegios ([00-entorno.txt](evidencias/00-entorno.txt)) |
| Documentos de referencia | [Criterios de aceptación](criterios-aceptacion.md) · [Plan de pruebas](plan-pruebas.md) · [Casos de prueba](casos-prueba.md) · [Registro de defectos](defectos.md) · [Matriz de calidad y trazabilidad](matriz-calidad-trazabilidad.md) |

En este reporte presento los resultados obtenidos, calculo las métricas definidas antes de las pruebas y evalúo cada criterio de aceptación. También expongo las limitaciones de la evaluación y los riesgos residuales. El dictamen se emite en el informe de validación aplicando la regla de los criterios de aceptación.

Todos los valores se pueden recalcular a partir de las evidencias citadas. Las métricas del catálogo se obtienen con `node scripts/metricas.js <informe JSON>` sobre las copias archivadas de cada ejecución.

## 1. Ejecuciones realizadas

| Ejecución | Fecha | Comando | Suites | Pruebas Jest | Resultado | Evidencia |
|---|---|---|---|---|---|---|
| Ejecución 1 | 2026-12-06 | `npm run test:report` | 11/12 | 113/114 | Falla CP-13 (DEF-01) | [03-ejecucion-1.txt](evidencias/03-ejecucion-1.txt), [resultados-ejecucion-1.json](evidencias/resultados-ejecucion-1.json) |
| Reejecución completa | 2026-12-06 | `npm run test:report` | 12/12 | 114/114 | Todas aprobadas | [05-reejecucion.txt](evidencias/05-reejecucion.txt), [resultados-reejecucion.json](evidencias/resultados-reejecucion.json) |
| Medición de cobertura | 2026-12-06 | `npm run test:coverage` | 12/12 | 114/114 | Umbrales superados | [06-cobertura.txt](evidencias/06-cobertura.txt) |
| Instalación limpia | 2026-12-06 | `npm ci && npm test` en un clon nuevo | 12/12 | 114/114 | Sin errores | [07-instalacion-limpia.txt](evidencias/07-instalacion-limpia.txt), apartado 1 |
| Instalación limpia con todos los comandos del README | 2026-12-06 | Comandos del README, incluidos el servidor y los ejemplos con `curl` | 12/12 | 114/114 | Sin errores con Node.js 24; con Node.js 22 fallan 5 pruebas | [07-instalacion-limpia.txt](evidencias/07-instalacion-limpia.txt), apartado 2 |

Controles comunes a todas las ejecuciones:

- `data/` contenía únicamente `.gitkeep` antes y después de cada una, de modo que ninguna prueba creó ni modificó `data/tasks.db`.
- Las dos ejecuciones adicionales en orden aleatorio (`--randomize`) dieron el mismo resultado en la ejecución 1 y en la reejecución, con las semillas registradas en cada evidencia. Las pruebas no dependen del orden.

En el primer intento de la ejecución 1 no se generó el informe JSON porque Jest no crea el directorio de salida. Fue un error de la automatización y no del producto: lo corregí y repetí la ejecución completa ([defectos.md](defectos.md), sección 3).

## 2. Resultados del catálogo académico

Un caso con variantes parametrizadas solo se considera aprobado si se aprueban todas sus variantes (regla de cómputo 2).

| Caso | Tipo | Pruebas (variantes) | Ejecución 1 | Reejecución |
|---|---|---|---|---|
| CP-01 Crear una tarea válida | Positivo | 2 | Aprobado | Aprobado |
| CP-02 Listar tareas con y sin filtro | Positivo | 1 | Aprobado | Aprobado |
| CP-03 Consultar una tarea por identificador | Positivo | 1 | Aprobado | Aprobado |
| CP-04 Actualizar el estado | Positivo | 1 | Aprobado | Aprobado |
| CP-05 Eliminar una tarea | Positivo | 1 | Aprobado | Aprobado |
| CP-06 Rechazar títulos inválidos | Negativo | 7 | Aprobado | Aprobado |
| CP-07 Valores límite de título y descripción | Límite | 9 | Aprobado | Aprobado |
| CP-08 Rechazar estados inválidos | Negativo | 6 | Aprobado | Aprobado |
| CP-09 Operar sobre un identificador inexistente | Negativo | 3 | Aprobado | Aprobado |
| CP-10 Cuerpos malformados | Negativo | 4 | Aprobado | Aprobado |
| CP-11 Recuperación tras un reinicio | Recuperación | 1 | Aprobado | Aprobado |
| CP-12 Interrupción abrupta con una transacción abierta | Recuperación | 1 | Aprobado | Aprobado |
| CP-13 Fallo de escritura controlado | Recuperación | 1 | **Fallido** (DEF-01) | Aprobado |

## 3. Verificaciones complementarias

Se informan por separado y no alteran F-01 ni F-02 (regla de cómputo 3). Sus resultados fueron idénticos en las dos ejecuciones.

| Verificación | Pruebas | Resultado | | Verificación | Pruebas | Resultado |
|---|---|---|---|---|---|---|
| VA-01 Contrato con SQLite | 10 | Aprobada | | VA-06 Punto único de composición | 18 | Aprobada |
| VA-02 Contrato con repositorio en memoria | 10 | Aprobada | | VF-01 Traducción de errores del motor | 14 | Aprobada |
| VA-03 Servicio con dobles | 7 | Aprobada | | VF-02 Base de datos dañada | 1 | Aprobada |
| VA-04 API con repositorio alternativo | 1 | Aprobada | | VF-03 Restricciones del esquema | 10 | Aprobada |
| VA-05 Reglas de dependencia | 5 | Aprobada | | | | |

Verificaciones arquitectónicas: 6/6 aprobadas. Verificaciones de fiabilidad: 3/3 aprobadas.

## 4. Métricas

| ID | Métrica | Ejecución 1 | Reejecución (última ejecución completa) | Fuente |
|---|---|---|---|---|
| F-01 | Tasa de ejecución | 13/13 = 100 % | 13/13 = 100 % | `npm run metrics` (03, 05) |
| F-02 | Casos aprobados | 12/13 = 92,31 % | 13/13 = 100 % | `npm run metrics` (03, 05) |
| — | Desglose de F-02 | Positivos 5/5; negativos y de límite 5/5; recuperación 2/3 | Positivos 5/5; negativos y de límite 5/5; recuperación 3/3 | `npm run metrics` |
| F-03 | Cobertura de requisitos | 14/15 = 93,33 % (RNF-08 sin verificar todavía) | 15/15 = 100 %: 14 con evidencia automatizada y RNF-08 con el registro de la instalación limpia | `npm run metrics`; [07](evidencias/07-instalacion-limpia.txt) |
| F-04 | Cumplimiento de criterios | 6/10 = 60 % (sección 5) | 10/10 = 100 % (sección 5) | Este reporte |
| F-05 | Defectos abiertos por severidad | Crítica 0, alta 1, media 0, baja 0 | Crítica 0, alta 0, media 0, baja 0 | [defectos.md](defectos.md) |
| F-06 | Tasa de resolución | 0/1 = 0 % | 1/1 = 100 %, sin reaperturas ni regresiones | [defectos.md](defectos.md) |
| F-07 | Cobertura de código | Sentencias 96,87 %; ramas 93,54 %; funciones 89,18 %; líneas 96,87 % | Sentencias 96,88 %; ramas 93,54 %; funciones 89,18 %; líneas 96,88 % | [03](evidencias/03-ejecucion-1.txt), [06](evidencias/06-cobertura.txt) |
| — | Total de pruebas Jest (descriptivo) | 114 (113 aprobadas) | 114 (114 aprobadas) | Informe JSON |
| — | Tiempo de la suite (descriptivo) | 2,2 s | 2,4 s (6,6 s con cobertura) | 03, 05, 06 |

La variación de F-07 entre ejecuciones se debe a que la corrección de DEF-01 añadió cuatro líneas de comentario y cambió el valor de un PRAGMA en `database.js`.

### 4.1. Interpretación

- **F-01 y F-02.** Que el 100 % de los casos esté ejecutado y aprobado indica conformidad con los 13 casos diseñados, no ausencia de defectos. El catálogo verifica comportamientos concretos y no recorre todas las combinaciones de entradas.
- **Ejecución 1 frente a reejecución.** El 92,31 % de la ejecución 1 superaba por sí solo el umbral general de CA-04 (≥ 90 %). Sin embargo, el criterio exige además el 100 % de los casos de recuperación, y precisamente el caso fallido pertenecía a ese grupo. Por eso el umbral compuesto que definí antes de las pruebas evitó aceptar un producto que no se recuperaba de un fallo de escritura.
- **F-03.** Indica que cada requisito tiene al menos una evidencia, no la profundidad de su verificación. RF-06 y RF-07, por ejemplo, tienen evidencia, pero el análisis de cobertura reveló reglas concretas sin verificar (limitación L-06).
- **F-07.** Los porcentajes superan con holgura los umbrales, pero no garantizan que lo ejecutado se haya comprobado. El análisis línea a línea de la evidencia 06 encontró tres comportamientos documentados sin verificación automatizada:
  - la respuesta 404 `ROUTE_NOT_FOUND` de las rutas inexistentes;
  - la respuesta 500 `INTERNAL_ERROR` de los errores no previstos;
  - dos clases de equivalencia de la descripción: un valor que no es texto y un texto formado solo por espacios.

  El resto del código sin cubrir corresponde a métodos abstractos del contrato y a ramas defensivas.
- **F-05 y F-06.** Solo se registró un defecto, de severidad alta, y se cerró tras una reejecución completa sin regresiones. Haber encontrado un único defecto no permite concluir que no existan otros; solo indica que no los detectaron los casos diseñados.

## 5. Evaluación de los criterios de aceptación

Los criterios se evalúan sobre la última ejecución completa (la reejecución), con todos los defectos anteriores registrados (regla de cómputo 5). La columna *Ejecución 1* se incluye para mostrar la evolución.

| ID | Criterio | Bloqueante | Ejecución 1 | Última ejecución | Evidencia |
|---|---|---|---|---|---|
| CA-01 | Operaciones básicas verificadas (CP-01 a CP-05) | Sí | Cumple (5/5) | **Cumple** (5/5) | 03, 05 |
| CA-02 | 100 % de los requisitos con evidencia | No | No cumple (14/15) | **Cumple** (15/15) | 05, 07 |
| CA-03 | 100 % de los casos ejecutados | No | Cumple | **Cumple** | 03, 05 |
| CA-04 | ≥ 90 % de aprobados y 100 % de recuperación | No | No cumple (recuperación 2/3) | **Cumple** (100 %; 3/3) | 03, 05 |
| CA-05 | 0 defectos abiertos críticos o altos | Sí | No cumple (DEF-01 abierto) | **Cumple** | [defectos.md](defectos.md) |
| CA-06 | Sentencias y líneas ≥ 80 %, ramas ≥ 70 % | No | Cumple | **Cumple** (96,88 / 96,88 / 93,54) | 06 |
| CA-07 | 0 registros confirmados perdidos y 0 cambios no confirmados persistidos | Sí | Cumple | **Cumple** | 03, 05 |
| CA-08 | `npm ci && npm test` sin errores en un clon limpio | No | No evaluado | **Cumple** | 07 |
| CA-09 | Sustituibilidad (VA-01 a VA-06) | No | Cumple | **Cumple** (6/6) | 03, 05 |
| CA-10 | Base corrupta intacta y 0 mensajes del motor | Sí | Cumple | **Cumple** | 03, 05 (VF-01, VF-02, CP-13) |

**F-04:** 10/10 criterios satisfechos en la última ejecución, incluidos los cuatro bloqueantes (CA-01, CA-05, CA-07 y CA-10).

Sobre CA-07 en la ejecución 1: incluso con DEF-01 abierto, CP-13 confirmó que las escrituras rechazadas no alteraban los datos y que las lecturas devolvían las tareas intactas. El defecto afectaba a la disponibilidad de la escritura, no a la conservación de los datos.

## 6. Situación de los riesgos del producto después de las pruebas

| Riesgo | Nivel inicial | Verificación | Resultado | Situación |
|---|---|---|---|---|
| RP-01 Pérdida de tareas confirmadas | Alto | CP-11 | Aprobado | Mitigado en el ambiente probado |
| RP-02 Cambios a medias por interrupción | Medio | CP-12 | Aprobado (también tras cambiar el modo de diario) | Mitigado |
| RP-03 Fallo de escritura | Medio | CP-13, VF-01 | El riesgo se materializó como DEF-01 y se corrigió | Mitigado tras la corrección |
| RP-04 Base corrupta eliminada o sobrescrita | Medio | VF-02 | Aprobado (SHA-256 sin cambios) | Mitigado |
| RP-05 Datos inválidos almacenados | Alto | CP-06, CP-07, CP-08, VF-03 | Aprobados | Mitigado; quedan dos reglas de la descripción sin verificar (L-06) |
| RP-06 Operación básica incorrecta | Alto | CP-01 a CP-05, VA-01 | Aprobados | Mitigado |
| RP-07 Errores internos expuestos o caída | Medio | CP-09, CP-10, VF-01 | Aprobados | Parcialmente mitigado: el error no previsto (`INTERNAL_ERROR`) no se verificó (L-06) |
| RP-08 Acoplamiento al motor | Medio | VA-01 a VA-06 | Aprobadas | Mitigado para la sustitución; la migración real queda fuera del alcance (L-07) |
| RP-09 Regresiones no detectadas | Alto | Cobertura, VA-03, instalación limpia | La suite detectó DEF-01 y confirmó la ausencia de regresiones tras corregirlo | Mitigado; el flujo de integración continua repite la suite en cada cambio publicado y su ejecución se completó correctamente |
| RP-10 Inyección de SQL | Medio | VF-03, inspección del adaptador ([08](evidencias/08-inspeccion-dependencias.txt)) | Aprobada; las interpolaciones solo insertan constantes del código | Mitigado |

## 7. Limitaciones de la evaluación

| ID | Limitación | Efecto sobre las conclusiones |
|---|---|---|
| L-01 | Un solo ambiente: Linux, Node.js 24.23.0 y SQLite 3.54.1. El flujo de integración continua añade un segundo ambiente Linux (`ubuntu-latest`, con la versión de `.nvmrc`); su ejecución en GitHub Actions se completó correctamente (confirmado el 6 de diciembre de 2026; el registro está en la pestaña *Actions* del repositorio). | Los resultados no se extrapolan a Windows, macOS ni a otras versiones de Node.js. Con Node.js 22, la suite falla en 5 pruebas, y `engines` no impide instalar con esa versión ([07](evidencias/07-instalacion-limpia.txt), apartado 2). |
| L-02 | `node:sqlite` tiene un nivel de estabilidad 1.2 (*release candidate*) en Node.js 24. | Una actualización de Node.js podría cambiar su comportamiento; la suite permite detectarlo. |
| L-03 | La misma persona diseñó, implementó y probó el producto. | No hay independencia entre el desarrollo y la verificación; los casos pueden compartir las suposiciones del diseño. |
| L-04 | La recuperación se verificó con la interrupción del proceso (`SIGKILL`), permisos de archivo y un archivo dañado. | No se verificaron cortes de energía, fallos de hardware ni disco lleno. |
| L-05 | No hay pruebas de carga, rendimiento ni concurrencia multiproceso (fuera del alcance). | No se conoce el comportamiento con muchas peticiones simultáneas ni con varios procesos sobre la misma base. |
| L-06 | Comportamientos documentados sin verificación automatizada: 404 `ROUTE_NOT_FOUND` (solo verificado de forma manual en [02-smoke-api.txt](evidencias/02-smoke-api.txt)), 500 `INTERNAL_ERROR`, y la descripción que no es texto o que contiene solo espacios. | Las decisiones de RF-06 y RF-07 se apoyan en los casos aprobados, pero no cubren estas reglas. |
| L-07 | La sustituibilidad se verificó con un repositorio en memoria, no con un segundo motor real. | Se demuestra que el código no depende de SQLite; no se demuestra el coste de migrar los datos. |
| L-08 | Una base creada en modo WAL que ya no admita escritura cuando se abra con la versión corregida no se puede convertir y falla con un error controlado (limitación de la corrección de DEF-01). | Solo afecta a bases creadas antes de la corrección; no hay ninguna versionada ni desplegada. |
| L-09 | La suite usa la ejecución de módulos ES de Jest, que requiere `--experimental-vm-modules`. | Un cambio en esa funcionalidad experimental podría afectar a la automatización, no al producto. |

## 8. Riesgos residuales

Los riesgos se valoran con la matriz de impacto y probabilidad del [análisis de calidad](analisis-calidad.md#4-riesgos-del-producto), considerando el contexto de uso definido en él: una API sin despliegue en servidores y con autenticación fuera del alcance.

| ID | Riesgo residual | Impacto | Probabilidad | Nivel | Control existente | Aceptación propuesta |
|---|---|---|---|---|---|---|
| RR-01 | Exposición de la API sin autenticación si se publica fuera de un entorno de confianza. | Alto | Baja | Medio | Ninguno en el producto; la autenticación está fuera del alcance. | Aceptar con la condición de no exponer el servicio fuera de `localhost` o de una red de confianza. |
| RR-02 | Pérdida de la base de datos por causas externas (borrado, fallo del disco), porque no hay copias de seguridad automáticas. | Alto | Baja | Medio | La aplicación nunca elimina ni sobrescribe la base (VF-02); el archivo está en una ruta configurable (`DB_PATH`). | Aceptar con la condición de que quien opere el servicio copie periódicamente `data/tasks.db`. |
| RR-03 | Cambios de comportamiento de `node:sqlite` al actualizar Node.js (L-02). | Medio | Media | Medio | Versión fijada con `.nvmrc` y `engines`; `node:sqlite` solo se usa en `database.js`; las pruebas de contrato y de recuperación detectan cambios. | Aceptar con la condición de repetir la suite completa antes de actualizar Node.js. |
| RR-04 | Comportamientos de error y validación sin verificación automatizada (L-06). | Medio | Baja | Bajo | Código revisado y verificación manual de `ROUTE_NOT_FOUND`. | Tratar como mejora: añadir los casos correspondientes. |
| RR-05 | Bloqueo del event loop por el acceso síncrono (`DatabaseSync`) bajo carga. | Medio | Baja | Bajo | Consultas simples con índice; contrato asíncrono que permite sustituir el adaptador. | Aceptar para el contexto de uso previsto. |
| RR-06 | Conflictos de bloqueo si varios procesos usan el mismo archivo. | Medio | Baja | Bajo | `busy_timeout` de 5 s; los errores de bloqueo se traducen a `PERSISTENCE_ERROR`. | Aceptar; ejecutar una sola instancia por archivo de base de datos. |
| RR-07 | 18 vulnerabilidades moderadas en dependencias de desarrollo (cadena de Jest: `glob` y `minimatch`); 0 en producción ([08](evidencias/08-inspeccion-dependencias.txt)). | Bajo | Baja | Bajo | No se incluyen en las dependencias de producción; la corrección propuesta por npm no las elimina. | Aceptar y revisar cuando Jest publique una versión corregida. |
| RR-08 | Migración de datos a otro motor no cubierta (L-07). | Medio | Baja | Bajo | Contrato del repositorio y factory que permiten incorporar un proveedor. | Aceptar; fuera del alcance. |

No queda ningún riesgo residual de nivel alto. Quedan tres de nivel medio (RR-01, RR-02 y RR-03), que requieren condiciones explícitas para la entrega.

## 9. Trazabilidad de las evidencias

| Evidencia | Contenido |
|---|---|
| [00-entorno.txt](evidencias/00-entorno.txt) | Ambiente y cadena de herramientas |
| [01-verificacion-persistencia.txt](evidencias/01-verificacion-persistencia.txt) | Verificación inicial de la persistencia (configuración anterior a DEF-01) |
| [02-smoke-api.txt](evidencias/02-smoke-api.txt) | Smoke test del servidor real |
| [03-ejecucion-1.txt](evidencias/03-ejecucion-1.txt) | Ejecución 1, métricas y orden aleatorio |
| [04-diagnostico-def-01.txt](evidencias/04-diagnostico-def-01.txt) | Diagnóstico de DEF-01 y alternativas |
| [05-reejecucion.txt](evidencias/05-reejecucion.txt) | Reejecución completa tras la corrección |
| [06-cobertura.txt](evidencias/06-cobertura.txt) | Cobertura por módulo e interpretación del código no cubierto |
| [07-instalacion-limpia.txt](evidencias/07-instalacion-limpia.txt) | Instalación limpia siguiendo el README |
| [08-inspeccion-dependencias.txt](evidencias/08-inspeccion-dependencias.txt) | Inspección de las sentencias SQL y auditoría de dependencias |
| `resultados-ejecucion-1.json`, `resultados-reejecucion.json` | Informes de Jest archivados para recalcular las métricas |
