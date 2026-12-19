// Подключение к SQLite и создание таблиц
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(process.env.DB_FILE || path.join(__dirname, 'smartfridge.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON'); // проверка внешних ключей

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,   -- ключ аккаунта: уникален, по нему входят, не меняется
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name        TEXT    NOT NULL,
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    unit        TEXT    NOT NULL DEFAULT 'pcs',
    expiry_date TEXT    NOT NULL,               -- формат YYYY-MM-DD
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shopping_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text       TEXT    NOT NULL,
    done       INTEGER NOT NULL DEFAULT 0,      -- 0 / 1
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

// Категории (те же, что в форме добавления на фронтенде)
if (db.prepare('SELECT COUNT(*) AS c FROM categories').get().c === 0) {
  const ins = db.prepare('INSERT INTO categories (name) VALUES (?)');
  ['Молочное', 'Овощи', 'Мясо и рыба', 'Крупы', 'Другое'].forEach((n) => ins.run(n));
}

module.exports = db;
