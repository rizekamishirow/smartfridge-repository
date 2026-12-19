const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { loginLimiter, registerLimiter } = require('../middleware/security');
const router = express.Router();

const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
// Заглушка-хеш: при несуществующем email всё равно выполняем сравнение, чтобы время ответа не выдавало, есть ли такой аккаунт
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

// POST /api/auth/register — создать аккаунт
router.post('/register', registerLimiter, (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || name.length > 100) return res.status(400).json({ error: 'Имя: от 1 до 100 символов' });
  if (!validEmail(email) || email.length > 254) return res.status(400).json({ error: 'Проверьте формат email' });
  // пароль: 8–72 символа (72 — предел bcrypt), обязательно буквы и цифры
  if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'Пароль: от 8 до 72 символов' });
  if (!/[A-Za-zА-Яа-яЁё]/.test(password) || !/\d/.test(password)) {
    return res.status(400).json({ error: 'Пароль должен содержать буквы и цифры' });
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'Аккаунт с таким email уже существует' });
  }
  const hash = bcrypt.hashSync(password, 10); // пароль в базе хранится только в виде хеша
  const r = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, hash);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/login — войти
router.post('/login', loginLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const passwordOk = bcrypt.compareSync(password.slice(0, 72), user ? user.password_hash : DUMMY_HASH);
  if (!user || !passwordOk) {
    console.warn(`[security] неудачный вход: ${email.slice(0, 60)} (ip ${req.ip})`);
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// GET /api/auth/me — текущий пользователь
router.get('/me', requireAuth, (req, res) => {
  res.json(publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)));
});

// PUT /api/auth/me — изменить имя (страница «Профиль»).
// Email — уникальный ключ аккаунта (по нему входят), поэтому изменить его нельзя.
router.put('/me', requireAuth, (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Введите имя' });
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.userId);
  res.json(publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)));
});

module.exports = router;
