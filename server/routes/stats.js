const express = require('express');
const db = require('../db');
const router = express.Router();

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Сколько дней осталось до даты (отрицательное — уже просрочено)
function daysUntil(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

// GET /api/stats — данные для страницы «Аналитика»
router.get('/', (req, res) => {
  const products = db.prepare(
    'SELECT id, name, quantity, unit, expiry_date FROM products WHERE user_id = ? ORDER BY expiry_date'
  ).all(req.userId);
  const withDays = products.map((p) => ({ ...p, days: daysUntil(p.expiry_date) }));

  // сколько продуктов истекает в каждый из ближайших 7 дней
  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    perDay.push({ date: ymd(d), count: withDays.filter((p) => p.days === i).length });
  }

  res.json({
    total: withDays.length,
    expiringWeek: withDays.filter((p) => p.days >= 0 && p.days <= 7).length,
    expired: withDays.filter((p) => p.days < 0).length,
    attention: withDays.filter((p) => p.days <= 2).slice(0, 8), // требуют внимания
    perDay,
  });
});

module.exports = router;
