// Все механизмы защиты в одном месте: заголовки, CORS, ограничение частоты запросов
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// --- 1. Защитные HTTP-заголовки (helmet) + политика CSP ---
// CSP говорит браузеру, откуда можно грузить скрипты/стили/шрифты. Чужой скрипт, внедрённый через XSS, не выполнится.
// Единственный inline-скрипт в index.html (выбор темы) разрешён по SHA-256 хешу, а не через 'unsafe-inline'.
function inlineScriptHashes(distDir) {
  try {
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
      .map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  } catch { return []; }
}

function securityHeaders(distDir) {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...inlineScriptHashes(distDir)],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],       // без <object>/<embed>
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],  // сайт нельзя встроить в чужой <iframe> (clickjacking)
      },
    },
    crossOriginEmbedderPolicy: false,
  });
}

// --- 2. CORS: только разрешённые сайты ---
// Чужой сайт не сможет прочитать ответы API из браузера пользователя.
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((s) => s.trim());
const corsPolicy = cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)) });

// --- 3. Ограничение частоты запросов (защита от перебора паролей и перегрузки) ---
const tooMany = (text) => (req, res) => res.status(429).json({ error: text });

// Общий лимит на все /api: сдерживает флуд с одного IP (против распределённой DDoS одного приложения мало — нужен CDN/WAF)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany('Слишком много запросов. Подождите минуту.'),
});

// Вход: 5 неудачных попыток на пару «IP + email» за 15 минут (успешные не считаются)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').toLowerCase()}`,
  handler: tooMany('Слишком много неудачных попыток входа. Повторите через 15 минут.'),
});

// Регистрация: не больше 20 аккаунтов в час с одного IP (против массового создания аккаунтов)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany('Слишком много регистраций с вашего адреса. Попробуйте позже.'),
});

module.exports = { securityHeaders, corsPolicy, apiLimiter, loginLimiter, registerLimiter };
