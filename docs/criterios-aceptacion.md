# Criterios de aceptación y regla de dictamen

| Elemento | Valor |
|---|---|
| Momento de definición | Antes de implementar la API y antes de diseñar y ejecutar las pruebas |
| Evidencia del momento de definición | La fecha del commit que incorpora este documento es anterior a la de los commits de implementación y de automatización de pruebas (`git log`) |
| Documentos relacionados | [Análisis de calidad](analisis-calidad.md) · [Matriz de calidad y trazabilidad](matriz-calidad-trazabilidad.md) |

Definí los criterios antes de probar, para que el dictamen dependa de condiciones conocidas de antemano y no se ajuste a los resultados obtenidos.

**Control de cambios.** Si después de este punto fuera necesario modificar un criterio, el cambio se registrará en la sección 7 con su fecha, motivo y efecto sobre el dictamen. El criterio original se conservará.

## 1. Criterios de aceptación

Los criterios marcados como **bloqueantes** determinan por sí solos el dictamen *Requiere correcciones* cuando no se cumplen (sección 6).

| ID | Criterio | Umbral | Medición | Requisitos | Bloqueante |
|---|---|---|---|---|---|
| CA-01 | Operaciones básicas verificadas | 100 % de RF-01 a RF-04 con su caso positivo aprobado (CP-01 a CP-05) | Resultado de CP-01 a CP-05 | RF-01 a RF-04 | **Sí** |
| CA-02 | Cobertura de requisitos | 100 % de los requisitos RF y RNF con al menos un caso o verificación ejecutado y registrado | Matriz de calidad y trazabilidad | Todos | No |
| CA-03 | Tasa de ejecución del catálogo | 100 % de los casos planificados ejecutados | Fórmula F-01 | — | No |
| CA-04 | Casos aprobados | ≥ 90 % de los casos del catálogo aprobados **y** 100 % de los casos de recuperación (CP-11 a CP-13) aprobados | Fórmula F-02 | Todos | No |
| CA-05 | Defectos abiertos graves | 0 defectos abiertos de severidad crítica y 0 de severidad alta | Registro de defectos | Todos | **Sí** |
| CA-06 | Cobertura de código | Sentencias ≥ 80 %, líneas ≥ 80 %, ramas ≥ 70 % | Reporte de cobertura de Jest (v8), con los umbrales configurados en `jest.config.js` | RNF-07 | No |
| CA-07 | Conservación de los datos en la recuperación | 0 registros confirmados perdidos y 0 cambios no confirmados persistidos | Resultado de CP-11 a CP-13 | RNF-01 a RNF-03 | **Sí** |
| CA-08 | Ejecución reproducible | `npm ci && npm test` sin errores en un clon limpio con Node.js 24, siguiendo el README | Registro de la instalación limpia | RNF-08 | No |
| CA-09 | Sustituibilidad de la persistencia | VA-01 a VA-06 aprobadas: (a) 0 referencias a `node:sqlite`, SQL o la capa de infraestructura fuera de la persistencia; (b) contrato aprobado por 2 implementaciones; (c) servicio y API operativos con un repositorio en memoria sin modificar su código; (d) un único módulo invoca la factory | Resultado de VA-01 a VA-06 | RNF-05, RNF-06, RNF-07 | No |
| CA-10 | Protección de los datos ante fallos | Una base corrupta conserva el mismo SHA-256 antes y después del intento de arranque, y 0 respuestas HTTP contienen mensajes del motor | Resultado de VF-01, VF-02 y CP-13 | RF-07, RNF-03 | **Sí** |

### 1.1. Justificación de los umbrales

- **CA-04 (≥ 90 %).** El umbral de ejemplo del material de la asignatura es ≥ 80 %; lo elevé porque el catálogo es pequeño (13 casos), así que un 80 % permitiría que fallaran dos casos completos. En cambio, para la recuperación exijo el 100 %, porque cualquier fallo en ese grupo implica un riesgo de pérdida de datos.
- **CA-06 (80 % / 70 %).** La cobertura es una métrica técnica de apoyo: indica qué código se ejecutó, no qué se verificó. Fijé para las ramas un umbral menor que para las sentencias porque algunas ramas defensivas (por ejemplo, errores del sistema de archivos que no se pueden provocar de forma portable) son difíciles de alcanzar sin pruebas artificiales.
- **CA-01, CA-05, CA-07 y CA-10 como bloqueantes.** Representan, respectivamente, que el producto no cumple su función básica, que tiene defectos graves sin resolver o que puede perder o destruir información. Ningún otro resultado favorable compensa estos incumplimientos.

## 2. Fórmulas de medición

| ID | Métrica | Fórmula | Interpretación |
|---|---|---|---|
| F-01 | Tasa de ejecución | (casos del catálogo ejecutados / casos del catálogo planificados) × 100 | Indica el avance de la ejecución, no la calidad del producto. |
| F-02 | Porcentaje de casos aprobados | (casos del catálogo aprobados / casos del catálogo ejecutados) × 100 | Indica el grado de conformidad del producto con los casos diseñados. |
| F-03 | Cobertura de requisitos | (requisitos con evidencia / requisitos aplicables) × 100 | Indica cuántos requisitos tienen evidencia, no la profundidad con que se probaron. |
| F-04 | Cumplimiento de criterios | (criterios de aceptación satisfechos / criterios aplicables) × 100 | Resume el estado frente a los criterios; debe leerse junto con cuáles son bloqueantes. |
| F-05 | Defectos abiertos por severidad | Número de defectos no cerrados, por nivel de severidad | Más defectos no implica necesariamente más riesgo: la severidad es la que pondera el impacto. |
| F-06 | Tasa de resolución | (defectos cerrados / defectos registrados) × 100 | Considera reaperturas y regresiones detectadas en la reejecución. |
| F-07 | Cobertura de código | Porcentajes de sentencias, ramas, funciones y líneas que informa Jest (v8) | Métrica técnica: indica qué código se ejecutó, no qué comportamientos se verificaron. |

## 3. Reglas de cómputo

1. **Unidad de medida.** Las métricas F-01 a F-04 se calculan sobre los **13 casos del catálogo académico** (`CP-01` a `CP-13`).
2. **Variantes parametrizadas.** Un caso puede ejecutarse como varias pruebas automatizadas (por ejemplo, cada valor límite de CP-07). Las variantes no se cuentan como casos independientes: **un caso está aprobado solo si todas sus variantes se aprueban**, y está ejecutado solo si se ejecutaron todas (ninguna omitida).
3. **Verificaciones complementarias.** Las verificaciones arquitectónicas (`VA-01` a `VA-06`) y de fiabilidad (`VF-01` a `VF-03`) se informan por separado, como aprobadas sobre el total. Sustentan CA-09 y CA-10, pero no alteran F-01 ni F-02.
4. **Total de pruebas Jest.** El número total de pruebas automatizadas, incluidas las variantes, se informa como dato descriptivo y no se mezcla con las métricas del catálogo.
5. **Ejecuciones.** Se informan por separado los resultados de la primera ejecución y, si hubo correcciones, los de la reejecución completa. Los criterios se evalúan sobre la **última ejecución completa**, siempre que todos los defectos detectados en ejecuciones anteriores estén registrados.
6. **Fallos de las pruebas frente a defectos del producto.** Si una prueba falla por un error en la propia prueba y no en el producto, se corrige y se documenta como tal, pero no se registra como defecto del producto.
7. **Defecto abierto.** Es un defecto registrado cuya corrección no se ha confirmado mediante una reejecución aprobada.

## 4. Escala de severidad de defectos

| Severidad | Definición | Ejemplos en este producto |
|---|---|---|
| **Crítica** | Pérdida o corrupción de datos, o caída del servicio. | Una tarea confirmada desaparece tras un reinicio; una base corrupta se sobrescribe; una petición malformada detiene el proceso. |
| **Alta** | Una operación básica no está disponible o produce un resultado incorrecto. | Cambiar el estado no se refleja en consultas posteriores; eliminar borra una tarea distinta. |
| **Media** | Validación o código de error incorrecto, con alternativa disponible. | Se acepta un título de 101 caracteres; un ID inexistente devuelve 500 en lugar de 404. |
| **Baja** | Defecto de mensaje o de formato sin efecto funcional. | Mensaje de error poco claro; campo con un nombre distinto al documentado sin afectar al funcionamiento. |

## 5. Valoración de los riesgos residuales

Los riesgos que permanezcan después de las pruebas se valorarán con la matriz de impacto y probabilidad definida en el análisis de calidad (sección 4). Para cada riesgo se indicarán el control existente y la aceptación propuesta.

## 6. Regla de dictamen

| Dictamen | Condición |
|---|---|
| **Aceptable** | Se cumplen todos los criterios (CA-01 a CA-10) y ningún riesgo residual de nivel alto queda sin tratar. |
| **Aceptable con condiciones** | Se cumplen todos los criterios bloqueantes (CA-01, CA-05, CA-07 y CA-10), pero no se cumple algún criterio no bloqueante, o quedan riesgos residuales de nivel medio o alto que exigen condiciones explícitas para la entrega. |
| **Requiere correcciones** | No se cumple al menos uno de los criterios bloqueantes (CA-01, CA-05, CA-07 o CA-10). |

Cada condición del dictamen *Aceptable con condiciones* deberá indicar qué se debe corregir o aceptar, por qué y cómo se verificará.

## 7. Registro de cambios de los criterios

| Fecha | Criterio | Cambio | Motivo | Efecto sobre el dictamen |
|---|---|---|---|---|
| — | — | Sin cambios desde su definición | — | — |
