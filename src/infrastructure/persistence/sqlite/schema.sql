-- Esquema de la base de datos SQLite (versión 1).
-- Se aplica automáticamente al abrir una base de datos nueva (PRAGMA user_version = 0).
-- Las restricciones son una segunda barrera: la aplicación valida los datos antes de guardarlos.
-- La lista de estados del CHECK debe coincidir con src/constants/task-status.js.

CREATE TABLE IF NOT EXISTS tasks (
  id          TEXT NOT NULL PRIMARY KEY CHECK (length(id) > 0),
  title       TEXT NOT NULL CHECK (length(title) <= 100 AND length(trim(title)) >= 3),
  description TEXT CHECK (description IS NULL OR length(description) <= 500),
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL CHECK (updated_at >= created_at)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status);
