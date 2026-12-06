# Matriz de calidad y trazabilidad

La matriz sigue la cadena de evaluación **Necesidad → Atributo → Requisito → Métrica o criterio → Método de prueba → Evidencia → Decisión**. Los requisitos, atributos y riesgos se justifican en el [análisis de calidad](analisis-calidad.md); los umbrales globales y la regla de dictamen, en los [criterios de aceptación](criterios-aceptacion.md).

**Estado:** elaborada antes de diseñar y ejecutar las pruebas. La columna *Evidencia* indica el registro que respaldará cada decisión. La columna *Decisión* se completará con los resultados reales de la ejecución.

**Identificadores de los métodos de prueba:** `CP-XX` son los casos del catálogo académico; `VA-XX`, las verificaciones arquitectónicas; `VF-XX`, las verificaciones complementarias de fiabilidad. Se especifican en el documento de casos de prueba.

## 1. Matriz

| Necesidad | Atributo | Requisito | Métrica/criterio | Método de prueba | Evidencia | Decisión |
|---|---|---|---|---|---|---|
| N-01. Registrar tareas nuevas | Adecuación funcional (completitud, corrección) | RF-01 Crear tarea | Una petición válida devuelve 201 con un identificador UUID, `status: pending`, `createdAt` y `updatedAt`, y la tarea creada se puede consultar después. | Integración HTTP sobre SQLite en memoria; partición de equivalencia (CP-01) | Registro de ejecución del catálogo (CP-01) | Pendiente de ejecución |
| N-02. Consultar las tareas registradas | Adecuación funcional (completitud, corrección) | RF-02 Consultar tareas | El listado devuelve todas las tareas en orden de creación; el filtro `status` devuelve solo las coincidentes; la consulta por ID devuelve los mismos datos que se guardaron. | Integración HTTP (CP-02, CP-03) | Registro de ejecución del catálogo (CP-02, CP-03) | Pendiente de ejecución |
| N-03. Reflejar el avance del trabajo | Adecuación funcional (corrección) | RF-03 Actualizar estado | Los tres estados válidos se aceptan con 200; el estado y `updatedAt` quedan persistidos y se devuelven en consultas posteriores. | Integración HTTP; transición de estados (CP-04); estados inválidos rechazados sin cambios (CP-08) | Registro de ejecución del catálogo (CP-04, CP-08) | Pendiente de ejecución |
| N-04. Retirar tareas que ya no se necesitan | Adecuación funcional (corrección) | RF-04 Eliminar tarea | La eliminación devuelve 204; una consulta posterior devuelve 404 y el resto de las tareas no cambia. | Integración HTTP (CP-05) | Registro de ejecución del catálogo (CP-05) | Pendiente de ejecución |
| N-05. Conservar la información entre usos | Adecuación funcional (completitud); Fiabilidad | RF-05 Persistencia en SQLite | El esquema se crea automáticamente sobre una base nueva; el 100 % de la suite de contrato del repositorio SQLite se aprueba. | Integración (CP-01, CP-04, CP-05); prueba de contrato (VA-01) | Registro de ejecución (CP-01, CP-04, CP-05, VA-01) | Pendiente de ejecución |
| N-06. Impedir que se registren datos inválidos | Adecuación funcional (corrección); Fiabilidad (tolerancia a fallos) | RF-06 Validación de entradas | El 100 % de las entradas inválidas se rechaza con 400 `VALIDATION_ERROR` sin cambios en la base de datos. Se aceptan títulos de 3 y 100 caracteres y descripciones de 500; se rechazan títulos de 2 y 101 y descripciones de 501. | Partición de equivalencia y valores límite (CP-06, CP-07, CP-08) | Registro de ejecución (CP-06, CP-07, CP-08) | Pendiente de ejecución |
| N-07. Recibir errores comprensibles sin que el servicio se detenga | Fiabilidad (tolerancia a fallos) | RF-07 Manejo de errores | El 100 % de los errores devuelve el código HTTP esperado con el formato `{ error: { code, message } }`; 0 respuestas contienen mensajes del motor; el servidor sigue atendiendo peticiones después de un JSON malformado. | Integración HTTP (CP-09, CP-10, CP-13); unitaria del traductor de errores (VF-01) | Registro de ejecución (CP-09, CP-10, CP-13, VF-01) | Pendiente de ejecución |
| N-08. No perder las tareas confirmadas | Fiabilidad (recuperación) | RNF-01 Durabilidad | 0 registros confirmados perdidos tras cerrar y reconstruir la aplicación sobre el mismo archivo de base de datos. | Recuperación con un archivo SQLite temporal (CP-11) | Registro de ejecución (CP-11) | Pendiente de ejecución |
| N-09. No dejar cambios a medias | Fiabilidad (recuperación, tolerancia a fallos) | RNF-02 Atomicidad ante interrupciones | Tras interrumpir con `SIGKILL` un proceso con una transacción abierta: 0 cambios no confirmados presentes, el 100 % de los registros previos intactos y la API operativa sobre la misma base. | Inyección de fallos con un proceso hijo interrumpido (CP-12) | Registro de ejecución (CP-12) | Pendiente de ejecución |
| N-10. Que un fallo del almacenamiento no destruya la información | Fiabilidad (tolerancia a fallos) | RNF-03 Fallo de persistencia controlado | Una escritura sobre una base sin permiso de escritura devuelve 500 `PERSISTENCE_ERROR`, conserva los registros y mantiene las lecturas. Ante una base corrupta, el arranque se detiene con un error controlado y el SHA-256 del archivo no cambia. | Inyección de fallos por permisos (CP-13); base corrupta (VF-02); traducción de errores del motor (VF-01) | Registro de ejecución (CP-13, VF-01, VF-02) | Pendiente de ejecución |
| N-11. Mantener los datos íntegros aunque falle una validación | Fiabilidad (tolerancia a fallos); Adecuación funcional (corrección) | RNF-04 Integridad de los datos | El esquema rechaza el 100 % de las inserciones directas inválidas (`CHECK`, `NOT NULL`, clave primaria) y acepta todos los estados válidos. Un texto con sintaxis SQL se almacena de forma literal. 0 consultas construidas por concatenación. | Integración sobre el esquema (VF-03); inspección del adaptador | Registro de ejecución (VF-03); evidencia de inspección | Pendiente de ejecución |
| N-12. Comprender y modificar el producto por partes | Mantenibilidad (modularidad) | RNF-05 Modularidad | 0 violaciones de las reglas de dependencia entre capas. | Inspección automatizada de importaciones (VA-05) | Registro de ejecución (VA-05) | Pendiente de ejecución |
| N-13. Cambiar el motor de persistencia sin reescribir la aplicación | Mantenibilidad (modificabilidad) | RNF-06 Sustituibilidad de la persistencia | (a) 0 referencias a `node:sqlite`, SQL o la capa de infraestructura fuera de la persistencia; (b) suite de contrato aprobada por 2 implementaciones; (c) servicio y API operativos con un repositorio en memoria, sin modificar su código; (d) un único módulo invoca la factory de repositorios. | Pruebas de contrato (VA-01, VA-02); dobles de prueba (VA-03, VA-04); inspección (VA-05, VA-06) | Registro de ejecución (VA-01 a VA-06) | Pendiente de ejecución |
| N-14. Revalidar el producto después de cada cambio | Mantenibilidad (capacidad de prueba) | RNF-07 Capacidad de prueba | Cobertura de código ≥ 80 % en sentencias y líneas y ≥ 70 % en ramas; servicio verificado con dobles de prueba inyectados. | Medición de cobertura con Jest (v8); unitaria con dobles (VA-03) | Reporte de cobertura; registro de ejecución (VA-03) | Pendiente de ejecución |
| N-15. Instalar y verificar el producto sin ayuda | Mantenibilidad (capacidad de prueba) | RNF-08 Ejecución reproducible | `npm ci && npm test` se completa sin errores en un clon limpio con Node.js 24, siguiendo solo el README. | Instalación limpia con registro | Registro de la instalación limpia | Pendiente de ejecución |

## 2. Trazabilidad de riesgos

| Riesgo | Nivel | Requisitos | Métodos de prueba |
|---|---|---|---|
| RP-01 Pérdida de tareas confirmadas | Alto | RNF-01 | CP-11 |
| RP-02 Cambios a medias por interrupción | Medio | RNF-02 | CP-12 |
| RP-03 Fallo de escritura | Medio | RNF-03, RF-07 | CP-13, VF-01 |
| RP-04 Base corrupta eliminada o sobrescrita | Medio | RNF-03 | VF-02 |
| RP-05 Datos inválidos almacenados | Alto | RF-06, RNF-04 | CP-06, CP-07, CP-08, VF-03 |
| RP-06 Operación básica incorrecta | Alto | RF-01 a RF-05 | CP-01 a CP-05, VA-01 |
| RP-07 Errores internos expuestos o caída | Medio | RF-07 | CP-09, CP-10, VF-01 |
| RP-08 Acoplamiento al motor | Medio | RNF-05, RNF-06 | VA-01 a VA-06 |
| RP-09 Regresiones no detectadas | Alto | RNF-07, RNF-08 | Cobertura, VA-03, instalación limpia |
| RP-10 Inyección de SQL | Medio | RNF-04 | VF-03, inspección del adaptador |

## 3. Valores de la columna *Decisión*

| Valor | Condición |
|---|---|
| **Cumple** | Todos los casos y verificaciones vinculados se aprueban y la métrica alcanza el criterio. |
| **Cumple parcialmente** | La métrica alcanza el criterio solo en parte, o algún caso vinculado falla por un defecto de severidad media o baja. |
| **No cumple** | La métrica no alcanza el criterio, o algún caso vinculado falla por un defecto de severidad crítica o alta. |
