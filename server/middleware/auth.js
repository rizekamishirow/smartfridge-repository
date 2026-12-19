const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const db = require('../db');

// Секрет подписи токенов: из переменной окружения или из файла server/jwt.secret.
// Если файла нет, при первом запуске создаётся случайный секрет (48 байт). Известного «пароля по умолчанию» в коде нет.
function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.join(__dirname, '..', 'jwt.secret');
  try { return fs.readFileSync(file, 'utf8').trim(); } catch { /* файла ещё нет */ }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}
const SECRET = loadSecret();

// Создаёт токен, в котором зашит id пользователя (живёт 7 дней)
function signToken(user) {
  return jwt.sign({ id: user.id }, SECRET, { algorithm: 'HS256', expiresIn: '7d' });
}

// Middleware: пускает дальше только с валидным заголовком "Authorization: Bearer <token>"
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Требуется вход в аккаунт' });
  try {
    const { id } = jwt.verify(token, SECRET, { algorithms: ['HS256'] }) /* только HS256: токены с alg=none отклоняются */;
    if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(id)) throw new Error('no user');
    req.userId = id; // дальше все запросы работают только с данными этого пользователя
    next();
  } catch {
    res.status(401).json({ error: 'Сессия истекла, войдите снова' });
  }
}

module.exports = { signToken, requireAuth, SECRET };
