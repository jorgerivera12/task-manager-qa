# Task Manager QA

Proyecto académico de Verificación y Validación de Software.

## Objetivo

Desarrollar una API REST para la gestión de tareas y evaluar
su calidad mediante los estándares internacionales
ISO/IEC 25010 e ISO/IEC/IEEE 29119.

## Tecnologías

- Node.js 24 LTS
- JavaScript (módulos ES)
- Express 5
- SQLite mediante el módulo nativo `node:sqlite`
- Jest
- Supertest
- Git y GitHub

## Funcionalidades

- Creación de tareas.
- Consulta de tareas.
- Actualización del estado.
- Eliminación de tareas.
- Persistencia de datos en SQLite.
- Validación de entradas.
- Manejo de errores.

## Requisitos del entorno

- Node.js 24 LTS (versión fijada en `.nvmrc`; con nvm: `nvm use`).
- npm 11 o superior (incluido con Node.js 24).

## Configuración

La configuración se centraliza en `src/config/env.js` y se lee de variables de entorno.
Para personalizarla, copie `.env.example` como `.env`:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP de la API. |
| `NODE_ENV` | `development` | `development`, `test` o `production`. |
| `DB_PROVIDER` | `sqlite` | Proveedor de persistencia. |
| `DB_PATH` | `data/tasks.db` | Ruta de la base de datos (`:memory:` en `test` si no se define). |

La base de datos generada en `data/` no se versiona.

## Documentación de calidad

| Documento | Contenido |
|---|---|
| [docs/analisis-calidad.md](docs/analisis-calidad.md) | Usuarios, funciones, riesgos, requisitos y atributos ISO/IEC 25010 seleccionados. |
| [docs/matriz-calidad-trazabilidad.md](docs/matriz-calidad-trazabilidad.md) | Matriz necesidad → atributo → requisito → métrica → método → evidencia → decisión. |
| [docs/criterios-aceptacion.md](docs/criterios-aceptacion.md) | Criterios de aceptación, fórmulas, escala de severidad y regla de dictamen. |
| [docs/arquitectura.md](docs/arquitectura.md) | Capas, reglas de dependencia, patrones (Repository, Adapter, Factory, DI), contrato del repositorio y persistencia SQLite. |
| [docs/evidencias/](docs/evidencias/) | Salidas reales de las verificaciones y ejecuciones. |

## Estado del proyecto

En desarrollo.
