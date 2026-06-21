const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'chaparro.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');

// ============================================
// ESQUEMA DE BASE DE DATOS
// ============================================

db.exec(`
CREATE TABLE IF NOT EXISTS usuarios (
  telegram_id      TEXT PRIMARY KEY,
  username         TEXT,
  nombre           TEXT,
  bellotas         INTEGER NOT NULL DEFAULT 0,
  bellotas_totales INTEGER NOT NULL DEFAULT 0,
  bellotas_por_clic INTEGER NOT NULL DEFAULT 1,
  multiplicador    REAL NOT NULL DEFAULT 1.0,
  wallet_tron      TEXT,
  creado_en        TEXT NOT NULL DEFAULT (datetime('now')),
  ultimo_clic_en   TEXT,
  baneado          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS clics_log (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_id   TEXT NOT NULL,
  cantidad      INTEGER NOT NULL,
  creado_en     TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (telegram_id) REFERENCES usuarios(telegram_id)
);

CREATE TABLE IF NOT EXISTS misiones (
  id              TEXT PRIMARY KEY,
  titulo          TEXT NOT NULL,
  descripcion     TEXT NOT NULL,
  tipo            TEXT NOT NULL,      -- 'clics_totales', 'clics_diarios', 'racha_dias', 'invitar_amigos', 'comprar_kit'
  objetivo        INTEGER NOT NULL,
  recompensa      INTEGER NOT NULL,
  activa          INTEGER NOT NULL DEFAULT 1,
  orden           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS progreso_misiones (
  telegram_id     TEXT NOT NULL,
  mision_id       TEXT NOT NULL,
  progreso        INTEGER NOT NULL DEFAULT 0,
  completada      INTEGER NOT NULL DEFAULT 0,
  reclamada       INTEGER NOT NULL DEFAULT 0,
  completada_en   TEXT,
  PRIMARY KEY (telegram_id, mision_id),
  FOREIGN KEY (telegram_id) REFERENCES usuarios(telegram_id),
  FOREIGN KEY (mision_id) REFERENCES misiones(id)
);

CREATE TABLE IF NOT EXISTS kits (
  id              TEXT PRIMARY KEY,
  nombre          TEXT NOT NULL,
  descripcion     TEXT NOT NULL,
  tipo_efecto     TEXT NOT NULL,   -- 'multiplicador' | 'bellotas_por_clic' | 'bellotas_instantaneas'
  valor_efecto    REAL NOT NULL,
  duracion_horas  INTEGER,         -- NULL = permanente
  precio_stars    INTEGER,         -- precio en Telegram Stars (si aplica)
  precio_tron     REAL,            -- precio en TRON (si aplica)
  activo          INTEGER NOT NULL DEFAULT 1,
  orden           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS compras (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_id     TEXT NOT NULL,
  kit_id          TEXT NOT NULL,
  metodo_pago     TEXT NOT NULL,   -- 'stars' | 'tron'
  monto           REAL NOT NULL,
  expira_en       TEXT,
  creado_en       TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (telegram_id) REFERENCES usuarios(telegram_id),
  FOREIGN KEY (kit_id) REFERENCES kits(id)
);

CREATE TABLE IF NOT EXISTS canjes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_id     TEXT NOT NULL,
  wallet_destino  TEXT NOT NULL,
  bellotas_usadas INTEGER NOT NULL,
  monto_tron      REAL NOT NULL,
  estado          TEXT NOT NULL DEFAULT 'pendiente', -- pendiente | procesando | completado | fallido
  tx_hash         TEXT,
  error_mensaje   TEXT,
  creado_en       TEXT NOT NULL DEFAULT (datetime('now')),
  resuelto_en     TEXT,
  FOREIGN KEY (telegram_id) REFERENCES usuarios(telegram_id)
);

CREATE INDEX IF NOT EXISTS idx_clics_log_telegram_id ON clics_log(telegram_id);
CREATE INDEX IF NOT EXISTS idx_clics_log_creado_en ON clics_log(creado_en);
CREATE INDEX IF NOT EXISTS idx_canjes_telegram_id ON canjes(telegram_id);
`);

module.exports = db;
