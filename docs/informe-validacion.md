# Informe de validación

| Elemento | Valor |
|---|---|
| Producto evaluado | API REST de gestión de tareas (`task-manager-qa`) |
| Versión evaluada | Commit `0a65c68` (código) y `cd3ea18` (resultados, métricas y CI) |
| Responsable de la evaluación | Jorge Luis Rivera Yarigcicha |
| Fecha | 2026-12-06 |
| Marco de referencia | ISO/IEC 25010 (modelo de calidad del producto) e ISO/IEC/IEEE 29119 (proceso y documentación de pruebas) |
| Documentos de soporte | [Análisis de calidad](analisis-calidad.md) · [Criterios de aceptación](criterios-aceptacion.md) · [Plan de pruebas](plan-pruebas.md) · [Casos de prueba](casos-prueba.md) · [Reporte de resultados](reporte-resultados.md) · [Registro de defectos](defectos.md) · [Matriz de calidad y trazabilidad](matriz-calidad-trazabilidad.md) |

## 1. Resumen ejecutivo

Evalué si la API de gestión de tareas está lista para entregarse, frente a diez criterios de aceptación que definí antes de implementar y probar el producto.

- **Primera ejecución.** De los 13 casos del catálogo se aprobaron 12. El caso de recuperación CP-13 detectó un defecto de severidad alta (DEF-01): después de un fallo de permisos, la escritura no se recuperaba al restaurar el permiso de la base de datos.
- **Corrección y reejecución.** Corregí el defecto y repetí la suite completa: se aprobaron los 13 casos, las 6 verificaciones arquitectónicas y las 3 de fiabilidad (114 pruebas automatizadas), sin regresiones.
- **Criterios y verificaciones adicionales.** Se cumplen los 10 criterios, incluidos los cuatro bloqueantes. La instalación desde un clon limpio siguiendo el README termina sin errores con Node.js 24, y la cobertura de código es del 96,88 % en sentencias y del 93,54 % en ramas.
- **Riesgos residuales.** No queda ninguno de nivel alto. Quedan tres de nivel medio: el servicio no tiene autenticación, no hay copias de seguridad automáticas y el módulo `node:sqlite` todavía no es estable.

**Dictamen: Aceptable con condiciones.** Las tres condiciones de la sección 5 responden a esos riesgos.

## 2. Contexto de la evaluación

### 2.1. Objeto y alcance

El producto es una API REST (Node.js 24, Express 5) que crea, consulta, actualiza el estado y elimina tareas, con persistencia en SQLite mediante el módulo nativo `node:sqlite`. La arquitectura separa la lógica de negocio del motor de persistencia mediante un contrato de repositorio, una factory y un único punto de composición.

La evaluación cubre la funcionalidad, la persistencia, la validación, el manejo de errores, la recuperación ante fallos y la sustituibilidad de la persistencia. Quedan fuera del alcance la interfaz gráfica, la autenticación, las pruebas de carga y concurrencia multiproceso, el despliegue y la migración de datos entre motores.

### 2.2. Atributos de calidad evaluados

| Característica ISO/IEC 25010 | Subcaracterísticas | Requisitos |
|---|---|---|
| Adecuación funcional | Completitud, corrección | RF-01 a RF-07 |
| Fiabilidad | Tolerancia a fallos, capacidad de recuperación | RNF-01 a RNF-04 |
| Mantenibilidad | Modularidad, modificabilidad, capacidad de prueba | RNF-05 a RNF-08 |

### 2.3. Proceso seguido

Seguí la secuencia del plan de pruebas basado en ISO/IEC/IEEE 29119-3:

1. Definí los requisitos, la matriz de calidad y los criterios de aceptación antes de implementar la API (commit `841abe0`).
2. Especifiqué los casos y las verificaciones (commit `99e471b`).
3. Automaticé y ejecuté la suite (commit `6343693`).
4. Registré y corregí el defecto encontrado (commit `0a65c68`).
5. Calculé las métricas y evalué los criterios (commit `cd3ea18`).

El orden de los commits en el historial del repositorio permite comprobar que los criterios no se ajustaron a los resultados. Su registro de cambios no contiene ninguna modificación.

### 2.4. Ambiente

Ubuntu 24.04.4 LTS, Node.js 24.23.0, npm 11.21.3, SQLite 3.54.1, Jest 30.5.2 y Supertest 7.3.2, con un usuario sin privilegios. Los resultados solo son válidos para este ambiente.

El repositorio incluye un flujo de integración continua que repite `npm ci` y la suite con cobertura en cada cambio publicado en la rama principal. Su ejecución en GitHub Actions (`ubuntu-latest`, Node.js según `.nvmrc`) se completó correctamente (confirmado el 6 de diciembre de 2026); el registro está en la pestaña *Actions* del repositorio. Es un segundo ambiente Linux, así que no amplía la validez de los resultados a otros sistemas operativos.

## 3. Resultados

| Indicador | Ejecución 1 | Última ejecución completa |
|---|---|---|
| Casos del catálogo ejecutados (F-01) | 13/13 (100 %) | 13/13 (100 %) |
| Casos del catálogo aprobados (F-02) | 12/13 (92,31 %) | 13/13 (100 %) |
| Casos de recuperación aprobados | 2/3 | 3/3 |
| Verificaciones arquitectónicas / de fiabilidad | 6/6 y 3/3 | 6/6 y 3/3 |
| Requisitos con evidencia (F-03) | 14/15 | 15/15 (100 %) |
| Criterios de aceptación satisfechos (F-04) | 6/10 | 10/10 (100 %) |
| Defectos abiertos críticos / altos (F-05) | 0 / 1 | 0 / 0 |
| Tasa de resolución de defectos (F-06) | 0 % | 100 % (1/1, sin reaperturas) |
| Cobertura de código (F-07): sentencias / ramas | 96,87 % / 93,54 % | 96,88 % / 93,54 % |
| Pruebas Jest (dato descriptivo) | 113/114 | 114/114 |

El detalle por caso, la evaluación de cada criterio y la interpretación de las métricas están en el [reporte de resultados](reporte-resultados.md). Cada valor se puede recalcular a partir de las evidencias de `docs/evidencias/`.

### 3.1. Defecto encontrado

| ID | Severidad | Descripción | Causa | Corrección | Estado |
|---|---|---|---|---|---|
| DEF-01 | Alta | Tras abrir la base sin permiso de escritura y restaurar después el permiso, crear, actualizar y eliminar seguían respondiendo 500. | En modo WAL, SQLite creaba los archivos auxiliares con los mismos permisos que la base (444) y no los eliminaba al cerrar. | Cambio al diario de reversión (`journal_mode = DELETE`), tras descartar con un prototipo la apertura en modo de solo lectura. | Cerrado tras la reejecución completa |

El defecto no causó pérdida de datos: las lecturas siguieron disponibles y las tareas confirmadas se conservaron. Sin embargo, la aplicación dejaba un estado que impedía su propia recuperación. Lo detectó el único caso diseñado para ese escenario. Si el criterio CA-04 solo hubiera exigido el porcentaje global de aprobados (≥ 90 %), el producto lo habría superado con el defecto abierto. La exigencia adicional del 100 % en los casos de recuperación y el criterio bloqueante CA-05 impidieron aceptarlo en ese estado.

## 4. Análisis por atributo de calidad

### 4.1. Adecuación funcional

- **Evidencia.** Las cinco operaciones básicas (CP-01 a CP-05) se aprobaron en ambas ejecuciones. Las validaciones de entrada (CP-06 a CP-08) se verificaron con particiones de equivalencia y valores límite, incluido el cálculo de la longitud en caracteres Unicode y no en unidades UTF-16 (CP-07). Las respuestas de error para identificadores inexistentes y cuerpos malformados (CP-09, CP-10) siguen un formato uniforme y el servicio continúa atendiendo después de cada error.
- **Valoración.** Las funciones especificadas están completas y son correctas para los casos diseñados.
- **Debilidad.** El análisis de cobertura reveló comportamientos documentados sin verificación automatizada: la respuesta a una ruta inexistente (comprobada solo de forma manual), la respuesta a un error no previsto y dos reglas de validación de la descripción.

### 4.2. Fiabilidad

- **Recuperación.** Los tres escenarios de recuperación se aprobaron en la versión corregida. Las tareas confirmadas se conservan tras un reinicio (CP-11), una transacción interrumpida con `SIGKILL` no deja cambios parciales (CP-12) y un fallo de escritura se rechaza de forma controlada, conserva los datos y se recupera al restaurar el permiso (CP-13).
- **Tolerancia a fallos.** Una base de datos dañada no se modifica: su SHA-256 es idéntico antes y después del intento de arranque (VF-02). Ninguna respuesta expone mensajes del motor (VF-01, CP-13). El esquema rechaza los datos inválidos aunque se omita la validación de la aplicación, y los textos con sintaxis SQL se almacenan de forma literal (VF-03).
- **Valoración.** Es la característica en la que las pruebas aportaron más valor, porque encontraron el único defecto. La corrección cambió una decisión de diseño documentada y se verificó con una reejecución completa.
- **Límites.** No se verificaron cortes de energía, fallos de hardware ni disco lleno.

### 4.3. Mantenibilidad

- **Modularidad.** La inspección automatizada de las importaciones no encontró ninguna violación de las reglas de dependencia (VA-05).
- **Modificabilidad.** La misma suite de contrato se aprobó con dos implementaciones del repositorio (VA-01, VA-02). La API completa funcionó con un repositorio en memoria inyectado, sin modificar su código (VA-04), y un único módulo invoca la factory (VA-06). Que la corrección de DEF-01 se limitara a una línea de `database.js`, sin tocar ninguna otra capa, confirma en la práctica este aislamiento.
- **Capacidad de prueba.** El servicio se verificó con dobles inyectados (VA-03), la cobertura supera los umbrales y todos los comandos del README funcionan en un clon limpio con Node.js 24 ([07-instalacion-limpia.txt](evidencias/07-instalacion-limpia.txt)). La misma verificación mostró una dependencia de la versión: con Node.js 22, npm solo advierte de la incompatibilidad y la suite falla en 5 pruebas, por el cargador de módulos ES de Jest y por la advertencia de SQLite experimental de esa versión. El campo `engines` documenta la versión requerida, pero no la impone.
- **Límite.** La sustitución se demostró con un repositorio en memoria, no con un segundo motor real; sustituir la persistencia no equivale a migrar los datos.

## 5. Dictamen

### 5.1. Aplicación de la regla

| Condición de la regla | Resultado |
|---|---|
| Criterios bloqueantes (CA-01, CA-05, CA-07, CA-10) | Se cumplen los cuatro. |
| Criterios no bloqueantes (CA-02, CA-03, CA-04, CA-06, CA-08, CA-09) | Se cumplen los seis. |
| Riesgos residuales de nivel alto | Ninguno. |
| Riesgos residuales de nivel medio que exigen condiciones | Tres: RR-01, RR-02 y RR-03. |

Con todos los criterios cumplidos y sin riesgos altos, el producto reúne las condiciones de *Aceptable*. Sin embargo, la regla establece *Aceptable con condiciones* cuando quedan riesgos residuales de nivel medio que exigen condiciones explícitas para la entrega, y es el caso de los tres riesgos indicados. Apliqué la condición más restrictiva: aceptar sin condiciones supondría entregar sin advertir de la falta de autenticación, de copias de seguridad y de estabilidad de `node:sqlite`.

**Dictamen: Aceptable con condiciones.**

### 5.2. Condiciones de la entrega

| ID | Qué se debe aceptar o cumplir | Por qué | Cómo se verifica |
|---|---|---|---|
| C-1 | El servicio solo se ejecuta en `localhost` o en una red de confianza mientras no se incorpore autenticación. | RR-01: cualquier cliente con acceso a la red podría leer, modificar o eliminar tareas. | Revisión de la configuración del entorno donde se ejecute; la incorporación de autenticación requeriría nuevos casos de prueba. |
| C-2 | Quien opere el servicio realiza copias periódicas de la base de datos (`DB_PATH`) hasta que exista un mecanismo automático (mejora M-2). | RR-02: la aplicación protege la base frente a sus propios fallos, pero no frente a borrados o fallos del disco. | Restaurar una copia en un directorio temporal y comprobar que la API lista las mismas tareas. |
| C-3 | El producto se ejecuta con Node.js 24, como indica `.nvmrc`, y antes de cambiar de versión se repite la suite completa con la nueva. | RR-03: `node:sqlite` tiene estabilidad 1.2 (*release candidate*) y su comportamiento podría cambiar. Con Node.js 22, la suite ya falla en 5 pruebas. | `npm ci && npm test` con la nueva versión, sin fallos en las pruebas de contrato ni de recuperación. |

## 6. Recomendaciones: mejoras priorizadas

| Prioridad | Mejora | Qué cambiar | Por qué (riesgo que reduce) | Cómo verificarla |
|---|---|---|---|---|
| 1 | **M-1. Verificar las respuestas de error y las validaciones que quedaron sin prueba automatizada** | Añadir una verificación que componga la aplicación con un servicio doble que lance un error genérico y compruebe la respuesta 500 `INTERNAL_ERROR`, sin detalles internos y con el registro en el servidor. Añadir la ruta inexistente (404 `ROUTE_NOT_FOUND`) y dos variantes de CP-06 para la descripción que no es texto (400) y la que contiene solo espacios (se guarda como `null`). | RR-04 y RP-07: un error no previsto es justo la situación en la que una regresión podría exponer información interna o romper el formato de error, y hoy ninguna prueba lo detectaría. | Las nuevas pruebas se aprueban; las líneas 15-19 y 53-56 de `error-handler.js` y 54 y 58 de `task.validator.js` aparecen cubiertas en el reporte de cobertura; se repite la suite completa sin regresiones. |
| 2 | **M-2. Copias de seguridad automáticas de la base de datos** | Añadir un script `npm run backup` que use la función `backup()` de `node:sqlite` (disponible en Node.js 24) para copiar la base en caliente a un archivo con fecha, sin detener el servicio. | RR-02 y RP-01: la pérdida del archivo por causas externas es el riesgo de mayor impacto que permanece. Esta mejora convierte la condición C-2 en un mecanismo verificable. | Una prueba crea tareas, ejecuta la copia, abre la copia con `openDatabase` y comprueba que contiene las mismas tareas y que `PRAGMA integrity_check` devuelve `ok`. |
| 3 | **M-3. Ampliar el flujo de integración continua a otras versiones de Node.js** | Añadir al flujo una matriz con la última versión 24.x y la siguiente versión de Node.js, esta última como trabajo no bloqueante. Configurar además `engine-strict=true` en un archivo `.npmrc` para que `npm ci` rechace las versiones no compatibles en lugar de solo advertir. | RR-03, L-01 y L-02: anticipa cambios de `node:sqlite` antes de actualizar y amplía la evaluación más allá de un único ambiente. | El flujo se ejecuta en todas las versiones de la matriz; un fallo en la versión siguiente se analiza antes de cambiar `.nvmrc`. `npm ci` con Node.js 22 termina con error y un mensaje que indica la versión requerida. |

Ordené las mejoras por la relación entre el riesgo que reducen y su coste. M-1 es la de menor coste y cierra la diferencia entre lo documentado y lo verificado. M-2 trata el riesgo residual de mayor impacto. M-3 reduce un riesgo cuya probabilidad aumenta con el tiempo.

## 7. Conclusión

El producto cumple los requisitos funcionales y de calidad seleccionados en el ambiente evaluado, con la evidencia de una suite automatizada, reproducible e independiente del orden de ejecución.

El proceso de verificación cumplió su propósito: un caso diseñado a partir de un riesgo identificado de antemano encontró un defecto real de severidad alta, que se analizó hasta su causa, se corrigió con un cambio mínimo y se verificó sin regresiones. Los resultados también muestran los límites de las métricas. Un 92,31 % de casos aprobados habría ocultado un defecto que bloqueaba la recuperación, y una cobertura del 96,88 % convivía con comportamientos documentados sin verificar. Por eso el dictamen se apoya en los criterios bloqueantes y en el análisis de las evidencias, y no en un porcentaje aislado.

El dictamen es **Aceptable con condiciones**: el producto se puede entregar si se cumplen las condiciones C-1 a C-3, y las mejoras M-1 a M-3 constituyen el siguiente ciclo de trabajo recomendado.
