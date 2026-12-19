// Демо-данные: пользователь demo@smartfridge.kz / demo12345 и продукты из прошлой лабы
const bcrypt = require('bcryptjs');
const db = require('./db');

const date = (offset) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function seedDemo() {
  if (db.prepare("SELECT 1 FROM users WHERE email = 'demo@smartfridge.kz'").get()) return;
  const u = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run('Сергей Кондрашов', 'demo@smartfridge.kz', bcrypt.hashSync('demo12345', 10));
  const cat = (n) => db.prepare('SELECT id FROM categories WHERE name = ?').get(n).id;
  const ins = db.prepare(
    'INSERT INTO products (user_id, category_id, name, quantity, unit, expiry_date) VALUES (?, ?, ?, ?, ?, ?)'
  );
  [
    ['Tomatoes', 'Овощи', 4, 'pcs', 1], ['Yogurt', 'Молочное', 2, 'cups', 1],
    ['Milk', 'Молочное', 1, 'l', 2], ['Eggs', 'Другое', 6, 'pcs', 5],
    ['Bread', 'Другое', 1, 'loaf', 3], ['Cheese', 'Молочное', 200, 'g', 9],
    ['Onions', 'Овощи', 3, 'pcs', 20], ['Rice', 'Крупы', 1, 'kg', 60],
  ].forEach(([n, c, q, unit, off]) => ins.run(u.lastInsertRowid, cat(c), n, q, unit, date(off)));
  const shop = db.prepare('INSERT INTO shopping_items (user_id, text) VALUES (?, ?)');
  ['Свежая зелень', 'Сливочное масло', 'Молоко', 'Мука'].forEach((t) => shop.run(u.lastInsertRowid, t));
}

module.exports = seedDemo;
if (require.main === module) { seedDemo(); console.log('Demo data ready'); }
