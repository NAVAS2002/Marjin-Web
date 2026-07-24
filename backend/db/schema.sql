-- ============================================
-- MARJIN - Esquema de Base de Datos
-- SQLite (compatible con PostgreSQL)
-- ============================================

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- ---- Categorías ----
CREATE TABLE IF NOT EXISTS categories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  icon        TEXT DEFAULT '📋',
  color       TEXT DEFAULT '#29B6F6',
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Usuarios ----
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK(role IN ('admin','worker')),
  active        INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ---- Solicitantes (Clientes) ----
CREATE TABLE IF NOT EXISTS solicitantes (
  id          TEXT PRIMARY KEY,
  nombre      TEXT NOT NULL,
  email       TEXT,
  telefono    TEXT,
  ruc         TEXT,
  cedula      TEXT,
  empresa     TEXT,
  notas       TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Tareas ----
CREATE TABLE IF NOT EXISTS tasks (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT,
  assigned_to     TEXT REFERENCES users(id),
  status          TEXT DEFAULT 'pendiente'
                  CHECK(status IN ('pendiente','en_progreso','revision','completada','vencida')),
  priority        TEXT DEFAULT 'media'
                  CHECK(priority IN ('alta','media','baja')),
  payment         REAL DEFAULT 0,
  paid            INTEGER DEFAULT 0,
  paid_at         TEXT,
  due_date        TEXT,
  progress        INTEGER DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
  category_id     TEXT REFERENCES categories(id),
  solicitante_id  TEXT REFERENCES solicitantes(id),
  completed_at    TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- ---- Comentarios ----
CREATE TABLE IF NOT EXISTS comments (
  id          TEXT PRIMARY KEY,
  task_id     TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users(id),
  text        TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Documentos ----
CREATE TABLE IF NOT EXISTS documents (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  type         TEXT,
  size         INTEGER DEFAULT 0,
  url          TEXT,
  task_id      TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  shared_with  TEXT DEFAULT 'all',
  uploaded_by  TEXT REFERENCES users(id),
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ---- Mensajes ----
CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  from_id     TEXT NOT NULL REFERENCES users(id),
  to_id       TEXT NOT NULL REFERENCES users(id),
  text        TEXT NOT NULL,
  read        INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Notificaciones ----
CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT REFERENCES users(id),
  type        TEXT DEFAULT 'sistema',
  message     TEXT NOT NULL,
  read        INTEGER DEFAULT 0,
  key_unique  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Auditoría ----
CREATE TABLE IF NOT EXISTS audit_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   TEXT REFERENCES users(id),
  user_name TEXT,
  action    TEXT NOT NULL,
  module    TEXT DEFAULT 'general',
  ts        TEXT DEFAULT (datetime('now'))
);

-- ---- Metas ----
CREATE TABLE IF NOT EXISTS goals (
  id                  INTEGER PRIMARY KEY DEFAULT 1,
  tasks_monthly       INTEGER DEFAULT 10,
  revenue_monthly     REAL    DEFAULT 500,
  completion_rate     INTEGER DEFAULT 85,
  updated_at          TEXT DEFAULT (datetime('now'))
);

-- ---- Refresh tokens (para logout real) ----
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ---- Índices para performance ----
CREATE INDEX IF NOT EXISTS idx_tasks_assigned   ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status     ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due        ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_comments_task    ON comments(task_id);
CREATE INDEX IF NOT EXISTS idx_messages_to      ON messages(to_id);
CREATE INDEX IF NOT EXISTS idx_messages_from    ON messages(from_id);
CREATE INDEX IF NOT EXISTS idx_notif_user       ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_module     ON audit_log(module);
