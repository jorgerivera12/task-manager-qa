# Registro de defectos

Este registro sigue el procedimiento de gestión de defectos del [plan de pruebas](plan-pruebas.md#9-gestión-de-defectos). La severidad se asigna con la escala de los [criterios de aceptación](criterios-aceptacion.md#4-escala-de-severidad-de-defectos). Antes de registrar un fallo, analicé si su origen estaba en el producto o en la propia prueba (regla de cómputo 6).

## 1. Resumen

| ID | Caso que lo detectó | Severidad | Estado | Detectado en | Evidencias |
|---|---|---|---|---|---|
| DEF-01 | CP-13 | Alta | Cerrado | Ejecución 1 | [03-ejecucion-1.txt](evidencias/03-ejecucion-1.txt), [04-diagnostico-def-01.txt](evidencias/04-diagnostico-def-01.txt), [05-reejecucion.txt](evidencias/05-reejecucion.txt) |

| Indicador | Valor |
|---|---|
| Defectos registrados | 1 (alta: 1) |
| Defectos cerrados | 1 |
| Defectos abiertos por severidad | crítica 0, alta 0, media 0, baja 0 |

## 2. Detalle

### DEF-01 — La escritura no se recupera después de restaurar el permiso de la base de datos

| Campo | Contenido |
|---|---|
| Caso que lo detectó | CP-13 — Fallo de escritura controlado (paso 5) |
| Requisitos afectados | RNF-03 (tolerancia a fallos de escritura), RF-01, RF-03 y RF-04 (operaciones de escritura) |
| Severidad | **Alta**: una vez resuelto el incidente de permisos según el procedimiento, crear, cambiar el estado y eliminar siguen sin estar disponibles. No hay pérdida ni corrupción de datos: las lecturas funcionan y las tareas confirmadas se conservan, por lo que no se clasifica como crítica. |
| Resultado esperado | Después de cerrar la aplicación, restaurar el permiso (`chmod 644`) y volver a componerla, `POST /api/tasks` responde 201. |
| Resultado real | `POST /api/tasks` responde 500 `PERSISTENCE_ERROR`. Los pasos 1 a 4 del caso se cumplen. El fallo se repite en todas las ejecuciones, también en orden aleatorio. |
| Causa | `openDatabase` configura la conexión en modo WAL. Al abrir en ese modo un archivo sin permiso de escritura, SQLite crea los archivos auxiliares `tasks.db-wal` y `tasks.db-shm` con los mismos permisos que la base (444). Como la conexión no puede escribir, no los elimina al cerrarse. Al restaurar el permiso de `tasks.db`, `tasks.db-shm` sigue en 444 y cada escritura falla con `SQLITE_READONLY`. La aplicación, por tanto, deja un estado que impide su propia recuperación. |
| Origen | Producto (configuración de la conexión en `src/infrastructure/persistence/sqlite/database.js`). La prueba sigue el procedimiento especificado en CP-13 sin desviaciones. |
| Alternativas analizadas | 1) Abrir la conexión en modo de solo lectura cuando el archivo no admite escritura: **descartada**, porque los lectores en modo WAL también necesitan `-shm` y SQLite lo vuelve a crear en 444. 2) Usar el diario de reversión (`journal_mode = DELETE`): en un prototipo aislado, la base en 444 se lee sin crear archivos auxiliares, la escritura se recupera al restaurar el permiso y una transacción interrumpida se sigue descartando al reabrir (garantía de CP-12). |
| Corrección | Sustituir `journal_mode = WAL` por `journal_mode = DELETE` en `openDatabase`, manteniendo `synchronous = FULL`. Actualicé la decisión de diseño en [arquitectura.md](arquitectura.md#62-configuración-de-la-conexión) y la observación de CP-12 en [casos-prueba.md](casos-prueba.md). No fue necesario modificar ninguna prueba. La ventaja que se pierde, que los lectores no bloqueen a los escritores, no es relevante para una aplicación de un solo proceso. |
| Limitación conocida de la corrección | Una base creada en modo WAL que ya no admita escritura cuando se abra con la versión corregida no se puede convertir, y la apertura falla con un `PersistenceError` controlado. Una base WAL con permiso de escritura se convierte automáticamente al abrirse. |
| Historial de estados | Detectado y analizado en la ejecución 1 (commit `6343693`) → corregido en un commit separado → reejecutado → **cerrado**. |
| Verificación | Reejecución completa de la suite (regresión): 114/114 pruebas y 13/13 casos aprobados, con CP-13 y CP-12 aprobados, sin cambios en el resultado de ninguna otra prueba y con el mismo resultado en dos ejecuciones en orden aleatorio. La repetición del diagnóstico confirma que abrir la base sin permiso de escritura ya no deja archivos auxiliares. |
| Evidencia de la reejecución | [05-reejecucion.txt](evidencias/05-reejecucion.txt) y [resultados-reejecucion.json](evidencias/resultados-reejecucion.json) |
| Nota sobre evidencias anteriores | [01-verificacion-persistencia.txt](evidencias/01-verificacion-persistencia.txt) muestra `journal_mode=wal` porque se obtuvo con la configuración previa a la corrección. Se conserva sin cambios como registro histórico. |

## 3. Fallos atribuidos a las pruebas (no son defectos del producto)

| Fecha | Descripción | Corrección | Evidencia |
|---|---|---|---|
| 2026-12-06 | En el primer intento de `npm run test:report`, Jest no creó el directorio `reports/` indicado en `--outputFile` y no se generó el informe JSON, aunque las pruebas sí se ejecutaron. | Se añadió el script `pretest:report`, que crea `reports/` antes de la ejecución, y se repitió la ejecución completa. | [03-ejecucion-1.txt](evidencias/03-ejecucion-1.txt), apartado 2 |
