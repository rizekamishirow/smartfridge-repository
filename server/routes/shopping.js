const express = require('express');
const db = require('../db');
const router = express.Router();

router.param('id', (req, res, next, id) =>
  /^\d{1,15}$/.test(id) ? next() : res.status(400).json({ error: 'Некорректный id' }));

// В базе done хранится как 0/1, в API отдаём true/false
const toApi = (r) => ({ id: r.id, text: r.text, done: !!r.done });

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM shopping_items WHERE user_id = ? ORDER BY id').all(req.userId);
  res.json(rows.map(toApi));
});

router.post('/', (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text || text.length > 200) return res.status(400).json({ error: 'Название позиции: от 1 до 200 символов' });
  const r = db.prepare('INSERT INTO shopping_items (user_id, text) VALUES (?, ?)').run(req.userId, text);
  res.status(201).json(toApi(db.prepare('SELECT * FROM shopping_items WHERE id = ?').get(r.lastInsertRowid)));
});

// Частичное обновление: можно прислать только { done: true } или только { text: "..." }
router.put('/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM shopping_items WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!item) return res.status(404).json({ error: 'Позиция не найдена' });
  const text = req.body.text !== undefined ? String(req.body.text).trim() : item.text;
  if (!text || text.length > 200) return res.status(400).json({ error: 'Название позиции: от 1 до 200 символов' });
  const done = req.body.done !== undefined ? (req.body.done ? 1 : 0) : item.done;
  db.prepare('UPDATE shopping_items SET text = ?, done = ? WHERE id = ?').run(text, done, item.id);
  res.json(toApi(db.prepare('SELECT * FROM shopping_items WHERE id = ?').get(item.id)));
});

router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM shopping_items WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  if (!r.changes) return res.status(404).json({ error: 'Позиция не найдена' });
  res.status(204).end();
});

module.exports = router;
