const express = require('express');
const db = require('../db');
const router = express.Router();

// Общий SELECT: продукт + название категории (JOIN)
const SELECT = `
  SELECT p.id, p.name, p.quantity, p.unit, p.expiry_date, p.category_id, c.name AS category
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

const UNITS = ['pcs', 'g', 'kg', 'l', 'pack', 'cups', 'loaf']; // разрешённые единицы измерения

// Реальная дата ГГГГ-ММ-ДД (отсекает 2026-02-31 и т.п.)
function isRealDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Проверка тела запроса: типы, длины, диапазоны. Возвращает текст ошибки или null
function validate(b) {
  if (typeof b.name !== 'string' || !b.name.trim() || b.name.trim().length > 100) return 'Название: от 1 до 100 символов';
  if (!Number.isInteger(b.quantity) || b.quantity < 1 || b.quantity > 100000) return 'Количество должно быть целым числом от 1 до 100000';
  if (b.unit !== undefined && !UNITS.includes(b.unit)) return 'Недопустимая единица измерения';
  if (!isRealDate(b.expiry_date)) return 'Укажите существующую дату в формате ГГГГ-ММ-ДД';
  if (b.category_id != null) {
    if (!Number.isInteger(b.category_id)) return 'category_id должен быть числом';
    if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(b.category_id)) return 'Такой категории не существует';
  }
  return null;
}

// id в адресе — только положительное целое число
router.param('id', (req, res, next, id) =>
  /^\d{1,15}$/.test(id) ? next() : res.status(400).json({ error: 'Некорректный id' }));

// READ (список) — GET /api/products?search=мол
router.get('/', (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase().slice(0, 100);
  const rows = db.prepare(`${SELECT} WHERE p.user_id = ? ORDER BY p.expiry_date, p.id`).all(req.userId);
  // фильтр по названию делаем в JS: SQLite LIKE не понимает регистр кириллицы
  res.json(search ? rows.filter((p) => p.name.toLowerCase().includes(search)) : rows);
});

// READ (один) — GET /api/products/5
router.get('/:id', (req, res) => {
  const row = db.prepare(`${SELECT} WHERE p.id = ? AND p.user_id = ?`).get(req.params.id, req.userId);
  if (!row) return res.status(404).json({ error: 'Продукт не найден' });
  res.json(row);
});

// CREATE — POST /api/products
router.post('/', (req, res) => {
  const err = validate(req.body);
  if (err) return res.status(400).json({ error: err });
  const { name, quantity, unit = 'pcs', expiry_date, category_id = null } = req.body;
  const r = db.prepare(
    'INSERT INTO products (user_id, category_id, name, quantity, unit, expiry_date) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.userId, category_id, name.trim(), quantity, unit, expiry_date);
  res.status(201).json(db.prepare(`${SELECT} WHERE p.id = ?`).get(r.lastInsertRowid));
});

// UPDATE — PUT /api/products/5
router.put('/:id', (req, res) => {
  const err = validate(req.body);
  if (err) return res.status(400).json({ error: err });
  const { name, quantity, unit = 'pcs', expiry_date, category_id = null } = req.body;
  const r = db.prepare(
    'UPDATE products SET name = ?, quantity = ?, unit = ?, expiry_date = ?, category_id = ? WHERE id = ? AND user_id = ?'
  ).run(name.trim(), quantity, unit, expiry_date, category_id, req.params.id, req.userId);
  if (!r.changes) return res.status(404).json({ error: 'Продукт не найден' });
  res.json(db.prepare(`${SELECT} WHERE p.id = ?`).get(req.params.id));
});

// DELETE — DELETE /api/products/5
router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM products WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  if (!r.changes) return res.status(404).json({ error: 'Продукт не найден' });
  res.status(204).end();
});

module.exports = router;
