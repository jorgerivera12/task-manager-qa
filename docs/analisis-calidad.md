# Análisis de calidad del producto

| Elemento | Valor |
|---|---|
| Producto | `task-manager-qa`: API REST de gestión de tareas |
| Modelo de calidad | ISO/IEC 25010:2011 (ocho características) |
| Momento de elaboración | Antes de implementar la API y antes de diseñar y ejecutar las pruebas |
| Documentos relacionados | [Matriz de calidad y trazabilidad](matriz-calidad-trazabilidad.md) · [Criterios de aceptación](criterios-aceptacion.md) |

## 1. Propósito y alcance de la evaluación

El objetivo de la evaluación es decidir si el gestor de tareas está listo para entregarse. Para ello, emitiré uno de tres dictámenes (*Aceptable*, *Aceptable con condiciones* o *Requiere correcciones*), sustentado en criterios medibles definidos de antemano y en evidencias obtenidas de ejecuciones reales.

**Objeto evaluado:** API REST desarrollada en JavaScript (Node.js 24 LTS, Express 5) con persistencia en SQLite mediante el módulo nativo `node:sqlite`.

| Incluido en el alcance | Excluido del alcance |
|---|---|
| Creación, consulta, actualización de estado y eliminación de tareas | Interfaz gráfica de usuario |
| Persistencia en SQLite y creación automática del esquema | Autenticación y autorización |
| Validación de entradas y manejo de errores | Pruebas de carga, rendimiento y concurrencia multiproceso |
| Recuperación ante reinicios, interrupciones y fallos de escritura | Despliegue en servidores o contenedores |
| Desacoplamiento entre la lógica de negocio y el motor de persistencia | Implementación de otros motores y migración de datos entre motores |

## 2. Usuarios y partes interesadas

| Perfil | Necesidad principal | Relación con el producto |
|---|---|---|
| Persona usuaria (cliente de la API) | Registrar, consultar, actualizar y eliminar tareas con la confianza de que la información no se pierde ni se corrompe. | Consume los endpoints HTTP directamente o mediante una aplicación cliente. |
| Equipo responsable de la entrega | Decidir la liberación con criterios objetivos, evidencias verificables y riesgos conocidos. | Recibe el informe de validación y el dictamen. |
| Desarrollador o mantenedor | Modificar el producto, sustituir la persistencia y revalidarlo sin introducir regresiones. | Trabaja sobre el código, las pruebas automatizadas y la documentación. |

## 3. Funciones del producto

| ID | Función | Operación HTTP |
|---|---|---|
| RF-01 | Crear una tarea con título obligatorio, descripción opcional y estado inicial `pending`. | `POST /api/tasks` |
| RF-02 | Consultar tareas: listar todas, filtrar por estado y obtener una por su identificador. | `GET /api/tasks`, `GET /api/tasks?status=…`, `GET /api/tasks/:id` |
| RF-03 | Actualizar el estado a `pending`, `in_progress` o `completed`. | `PATCH /api/tasks/:id/status` |
| RF-04 | Eliminar una tarea. | `DELETE /api/tasks/:id` |
| RF-05 | Persistir las tareas en SQLite (`data/tasks.db`) con el esquema creado automáticamente. | Transversal |
| RF-06 | Validar el cuerpo de la petición, el título, la descripción, el estado y el filtro de consulta. | Transversal |
| RF-07 | Responder a los errores con el código HTTP adecuado y un formato uniforme, sin exponer detalles internos. | Transversal |

## 4. Riesgos del producto

El nivel de riesgo se obtiene al combinar el impacto y la probabilidad cualitativos con la siguiente matriz:

| Impacto \ Probabilidad | Baja | Media | Alta |
|---|---|---|---|
| **Alto** | Medio | Alto | Alto |
| **Medio** | Bajo | Medio | Alto |
| **Bajo** | Bajo | Bajo | Medio |

| ID | Riesgo | Impacto | Probabilidad | Nivel | Atributo afectado | Requisito que lo trata |
|---|---|---|---|---|---|---|
| RP-01 | Pérdida de tareas ya confirmadas después de un reinicio o una caída del servicio. | Alto | Media | **Alto** | Fiabilidad | RNF-01 |
| RP-02 | Cambios aplicados a medias cuando el proceso se interrumpe durante una escritura. | Alto | Baja | Medio | Fiabilidad | RNF-02 |
| RP-03 | Un fallo de escritura (permisos, disco lleno, archivo bloqueado) provoca la caída del servicio o la pérdida de registros existentes. | Alto | Baja | Medio | Fiabilidad | RNF-03 |
| RP-04 | Una base de datos dañada se elimina o se sobrescribe automáticamente y se pierde la posibilidad de recuperarla. | Alto | Baja | Medio | Fiabilidad | RNF-03 |
| RP-05 | Se almacenan datos inválidos (títulos vacíos, estados inexistentes, textos excesivos). | Medio | Alta | **Alto** | Adecuación funcional, Fiabilidad | RF-06, RNF-04 |
| RP-06 | Una operación básica produce un resultado incorrecto (estado no guardado, tarea equivocada eliminada). | Alto | Media | **Alto** | Adecuación funcional | RF-01 a RF-05 |
| RP-07 | Errores internos expuestos al cliente (mensajes del motor, trazas) o caída ante peticiones malformadas. | Medio | Media | Medio | Fiabilidad | RF-07 |
| RP-08 | La lógica de negocio queda acoplada al motor de base de datos y sustituirlo exige reescribir la aplicación. | Medio | Media | Medio | Mantenibilidad | RNF-05, RNF-06 |
| RP-09 | Regresiones introducidas al modificar el producto sin una suite automatizada que las detecte. | Medio | Alta | **Alto** | Mantenibilidad | RNF-07, RNF-08 |
| RP-10 | Inyección de SQL a través de los campos de texto. | Alto | Baja | Medio | Fiabilidad (preventivo) | RNF-04 |

Asigné probabilidad alta a RP-05 porque cualquier cliente puede enviar datos arbitrarios. También la asigné a RP-09, porque el producto se construye por incrementos y cada etapa modifica código existente. RP-10 tiene probabilidad baja solo si todas las consultas se parametrizan, lo cual es precisamente un requisito (RNF-04).

## 5. Requisitos de calidad

| ID | Requisito | Atributo (subcaracterística) |
|---|---|---|
| RF-01 a RF-04 | Operaciones básicas de gestión de tareas (sección 3). | Adecuación funcional (completitud y corrección funcional) |
| RF-05 | Persistencia en SQLite con creación automática del esquema. | Adecuación funcional (completitud); Fiabilidad |
| RF-06 | Validación de entradas. | Adecuación funcional (corrección); Fiabilidad (tolerancia a fallos) |
| RF-07 | Manejo de errores con códigos HTTP y formato uniforme, sin detalles internos. | Fiabilidad (tolerancia a fallos) |
| RNF-01 | **Durabilidad:** las transacciones confirmadas se conservan tras reiniciar el servicio. | Fiabilidad (recuperación) |
| RNF-02 | **Atomicidad ante interrupciones:** una transacción no confirmada se revierte ante una interrupción abrupta y los registros previos permanecen intactos. | Fiabilidad (recuperación y tolerancia a fallos) |
| RNF-03 | **Fallo de persistencia controlado:** un error de escritura devuelve un error de aplicación, conserva los registros existentes y mantiene operativas las lecturas. Una base de datos corrupta no se elimina ni se sobrescribe automáticamente. | Fiabilidad (tolerancia a fallos) |
| RNF-04 | **Integridad de los datos:** el esquema impone restricciones (clave primaria, `NOT NULL`, `CHECK`) y todas las consultas SQL están parametrizadas. | Fiabilidad (tolerancia a fallos); Adecuación funcional (corrección) |
| RNF-05 | **Modularidad:** capas con una responsabilidad única y dependencias en una sola dirección. | Mantenibilidad (modularidad) |
| RNF-06 | **Sustituibilidad de la persistencia:** la implementación del repositorio puede sustituirse sin modificar rutas, controladores ni servicios. | Mantenibilidad (modificabilidad) |
| RNF-07 | **Capacidad de prueba:** las dependencias se inyectan, lo que permite usar dobles de prueba, y la cobertura de código alcanza el umbral definido. | Mantenibilidad (capacidad de prueba) |
| RNF-08 | **Ejecución reproducible:** el producto se instala y su suite se ejecuta desde cero siguiendo el README. | Mantenibilidad (capacidad de prueba) |

**Sustituir no es migrar.** RNF-06 se refiere a reemplazar la *implementación* del repositorio (por ejemplo, un adaptador para PostgreSQL) sin tocar el resto de la aplicación. No implica que trasladar el esquema y los datos existentes a otro motor sea automático: esa migración requeriría scripts específicos, adaptar tipos y restricciones y verificar que los datos son equivalentes, y queda fuera del alcance de esta evaluación.

## 6. Selección de atributos ISO/IEC 25010

Seleccioné tres de las ocho características del modelo, porque son las que responden a los riesgos de nivel alto y medio identificados en la sección 4.

### 6.1. Adecuación funcional

- **Subcaracterísticas:** completitud funcional y corrección funcional.
- **Justificación:** el producto existe para gestionar tareas. Si alguna de las operaciones básicas falta o produce un resultado incorrecto (RP-06), o si se aceptan datos inválidos (RP-05), el producto no cumple su propósito, sin importar sus demás cualidades.
- **Requisitos asociados:** RF-01 a RF-06 y RNF-04.

### 6.2. Fiabilidad

- **Subcaracterísticas:** tolerancia a fallos y recuperación.
- **Justificación:** la persistencia concentra los riesgos de mayor impacto (RP-01 a RP-04): perder tareas confirmadas, dejar cambios a medias o destruir una base de datos dañada. A esto se suma la necesidad de responder de forma controlada ante peticiones inválidas o fallos internos (RP-07, RP-10).
- **Requisitos asociados:** RF-07 y RNF-01 a RNF-04.

### 6.3. Mantenibilidad

- **Subcaracterísticas:** modularidad, modificabilidad y capacidad de prueba.
- **Justificación:** el producto debe poder modificarse y revalidarse sin regresiones (RP-09). Además, aunque hoy utiliza SQLite, debe admitir la sustitución del motor de persistencia sin reescribir la lógica de negocio (RP-08). Esto exige separar responsabilidades, invertir las dependencias hacia contratos y poder ejecutar la suite completa con dobles de prueba.
- **Requisitos asociados:** RNF-05 a RNF-08.

### 6.4. Características no seleccionadas

| Característica | Motivo de la exclusión | Riesgo residual que se acepta |
|---|---|---|
| Rendimiento | No existe un requisito de carga: el producto está pensado para un único proceso y un volumen reducido de tareas. | `DatabaseSync` es síncrono y bloquea el bucle de eventos durante cada consulta; además, `synchronous = FULL` penaliza las escrituras. |
| Compatibilidad | El producto no se integra con otros sistemas; su única interfaz es la API HTTP con JSON. | La API no publica un contrato formal (por ejemplo, OpenAPI) que facilite la interoperabilidad. |
| Usabilidad | No hay interfaz gráfica; los usuarios son clientes de la API. Cuido la claridad de los mensajes de error, pero no la mido. | No se evalúa la experiencia de las personas que integran la API. |
| Seguridad | La autenticación y la autorización quedan fuera del alcance. Se aplican dos controles preventivos: SQL parametrizado (RNF-04) y ocultación de los errores internos (RF-07). | Cualquier cliente con acceso de red puede consultar y modificar todas las tareas. |
| Portabilidad | El entorno se fija en Node.js 24 (`.nvmrc`) y se evalúa en un solo sistema operativo. | No se verifica el funcionamiento en Windows ni en macOS. `node:sqlite` tiene estabilidad 1.2 (*release candidate*) en Node.js 24. |

## 7. Conflictos entre atributos y decisiones adoptadas

| Decisión | Atributo favorecido | Atributo afectado | Justificación |
|---|---|---|---|
| `PRAGMA synchronous = FULL` | Fiabilidad (durabilidad ante cortes de energía) | Rendimiento (escrituras más lentas) | Perder una tarea confirmada (RP-01) tiene más impacto que una latencia mayor en un producto sin requisitos de carga. |
| Validación en la aplicación y restricciones `CHECK` en el esquema | Fiabilidad (defensa en profundidad) | Mantenibilidad (las reglas existen en dos lugares) | Para evitar que las dos definiciones diverjan, verificaré con una prueba automatizada que los estados permitidos coinciden en ambas. |
| Contrato de repositorio asíncrono sobre un motor síncrono | Mantenibilidad (modificabilidad) | Simplicidad y un coste mínimo de rendimiento | Permite incorporar en el futuro motores con controladores asíncronos sin modificar los servicios. |
| No exponer los mensajes del motor al cliente | Fiabilidad y seguridad | Analizabilidad (diagnóstico desde el cliente) | El error original se conserva internamente (`cause`) y se registra en el servidor, de modo que se puede diagnosticar sin revelar detalles al cliente. |

## 8. Ambiente de evaluación

Ambiente registrado en [`evidencias/00-entorno.txt`](evidencias/00-entorno.txt):

| Componente | Versión |
|---|---|
| Sistema operativo | Ubuntu 24.04.4 LTS (Linux 6.14) |
| Node.js / npm | 24.23.0 / 11.21.3 |
| SQLite (embebido en Node.js) | 3.54.1 |
| Express | 5.3.0 |
| Jest / Supertest | 30.5.2 / 7.3.2 |

Los resultados de la evaluación solo son válidos para este ambiente y no se extrapolan a otros sistemas operativos, versiones de Node.js ni motores de base de datos.
