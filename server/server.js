const express = require('express');
const path = require('path');
const fs = require('fs');

const { requireAuth } = require('./middleware/auth');
const { securityHeaders, corsPolicy, apiLimiter } = require('./middleware/security');
const seedDemo = require('./seed');

const app = express();
const dist = path.join(__dirname, '..', 'client', 'dist');

app.set('trust proxy', 'loopback'); // доверяем X-Forwarded-For только от прокси на этом же компьютере (cloudflared) — чтобы настоящий IP нельзя было подделать
app.use(securityHeaders(dist));     // CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy и др.
app.use(corsPolicy);                // CORS только для разрешённых сайтов
app.use(express.json({ limit: '10kb' })); // JSON из тела в req.body; слишком большое тело → 413

// --- API ---
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }); // личные данные не кешируются
app.use('/api', apiLimiter);                                            // общий лимит запросов на IP
app.use('/api/auth', require('./routes/auth'));                         // регистрация / вход — без токена
app.use('/api/categories', requireAuth, require('./routes/categories'));
app.use('/api/products', requireAuth, require('./routes/products'));
app.use('/api/shopping', requireAuth, require('./routes/shopping'));
app.use('/api/stats', requireAuth, require('./routes/stats'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

// --- Фронтенд (собранный React из client/dist) ---
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  // любой другой GET отдаёт index.html — так работает React Router при обновлении страницы
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// --- Обработчик ошибок ---
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Слишком большой запрос' });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'Некорректный JSON' });
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  seedDemo();
  app.listen(PORT, () => console.log(`SmartFridge: http://localhost:${PORT}`));
}
module.exports = app;
