// Безопасные тесты безопасности SmartFridge (запуск: npm run test:security).
// Работают ТОЛЬКО на локальном экземпляре сервера и временной базе в памяти — реальные данные не затрагиваются.
process.env.DB_FILE = ':memory:';
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const app = require('./server');
const db = require('./db');
const { SECRET } = require('./middleware/auth');

const tests = [];
const t = (id, group, name, fn) => tests.push({ id, group, name, fn });
const ok = (cond, msg) => { if (!cond) throw new Error(msg || 'проверка не выполнена'); };

let base = '';
async function call(method, url, { body, token, headers = {}, rawBody } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* не JSON */ }
  return { status: res.status, headers: res.headers, data, text };
}
const register = async (email, name = 'Test') =>
  (await call('POST', '/api/auth/register', { body: { name, email, password: 'password1' } })).data;
const today = () => new Date().toISOString().slice(0, 10);
const product = (extra = {}) => ({ name: 'Milk', quantity: 1, unit: 'l', expiry_date: today(), ...extra });

let A, B; // два тестовых пользователя

// ---------- подготовка ----------
t('SETUP', 'Подготовка', 'создаём двух тестовых пользователей', async () => {
  A = await register('alice@test.kz', 'Alice'); B = await register('bob@test.kz', 'Bob');
  ok(A?.token && B?.token, 'регистрация не удалась');
});

// ---------- 1. SQL-инъекции ----------
t('SQLi-1', 'SQL Injection', "вход с email `' OR '1'='1' --` не пускает", async () => {
  const r = await call('POST', '/api/auth/login', { body: { email: "' OR '1'='1' --", password: 'x' } });
  ok([400, 401].includes(r.status) && !r.data?.token, `статус ${r.status}`);
});
t('SQLi-2', 'SQL Injection', "пароль `' OR 1=1 --` для существующего аккаунта не пускает", async () => {
  const r = await call('POST', '/api/auth/login', { body: { email: 'alice@test.kz', password: "' OR 1=1 --" } });
  ok(r.status === 401 && !r.data?.token, `статус ${r.status}`);
});
t('SQLi-3', 'SQL Injection', 'регистрация с SQL-кодом вместо email отклоняется (400)', async () => {
  const r = await call('POST', '/api/auth/register', { body: { name: 'x', email: "a'; DROP TABLE users;--", password: 'password1' } });
  ok(r.status === 400, `статус ${r.status}`);
});
t('SQLi-4', 'SQL Injection', "поиск `'; DROP TABLE products; --` ничего не ломает", async () => {
  const r = await call('GET', '/api/products?search=' + encodeURIComponent("'; DROP TABLE products; --"), { token: A.token });
  ok(r.status === 200, `статус ${r.status}`);
  ok(db.prepare("SELECT name FROM sqlite_master WHERE name='products'").get(), 'таблица products исчезла!');
});
t('SQLi-5', 'SQL Injection', 'SQL-код в названии продукта сохраняется как обычный текст', async () => {
  const evil = "Robert'); DROP TABLE products;--";
  const r = await call('POST', '/api/products', { token: A.token, body: product({ name: evil }) });
  ok(r.status === 201 && r.data.name === evil, 'название исказилось');
  ok(db.prepare("SELECT name FROM sqlite_master WHERE name='products'").get(), 'таблица products исчезла!');
});
t('SQLi-6', 'SQL Injection', 'в адресе вместо id принимается только число (`1 OR 1=1` → 400)', async () => {
  const r = await call('GET', '/api/products/' + encodeURIComponent('1 OR 1=1'), { token: A.token });
  ok(r.status === 400, `статус ${r.status}`);
});
t('SQLi-7', 'SQL Injection', 'category_id неверного типа (объект) даёт 400, а не 500', async () => {
  const r = await call('POST', '/api/products', { token: A.token, body: product({ category_id: { $gt: 0 } }) });
  ok(r.status === 400, `статус ${r.status}`);
});

// ---------- 2. XSS ----------
t('XSS-1', 'XSS', '<script> в названии хранится как текст; ответ — JSON с nosniff', async () => {
  const payload = "<script>alert('xss')</script>";
  const r = await call('POST', '/api/products', { token: A.token, body: product({ name: payload }) });
  ok(r.status === 201 && r.data.name === payload, 'название искажено');
  ok(r.headers.get('content-type').includes('application/json'), 'не JSON');
  ok(r.headers.get('x-content-type-options') === 'nosniff', 'нет nosniff');
});
t('XSS-2', 'XSS', 'заголовок CSP запрещает чужие и inline-скрипты', async () => {
  const csp = (await call('GET', '/api/categories', { token: A.token })).headers.get('content-security-policy') || '';
  const script = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src')) || '';
  ok(script.includes("'self'") && !script.includes("'unsafe-inline'") && !script.includes('*'), `script-src: ${script}`);
  ok(csp.includes("object-src 'none'") && csp.includes("frame-ancestors 'none'"), 'нет object-src/frame-ancestors');
});
t('XSS-3', 'XSS', 'защита от clickjacking и подмены типа файла (X-Frame-Options, nosniff)', async () => {
  const h = (await call('GET', '/api/categories', { token: A.token })).headers;
  ok(h.get('x-frame-options'), 'нет X-Frame-Options'); ok(h.get('x-content-type-options') === 'nosniff', 'нет nosniff');
  ok(h.get('referrer-policy'), 'нет Referrer-Policy');
});
t('XSS-4', 'XSS', 'в коде фронтенда нет dangerouslySetInnerHTML / innerHTML / eval', async () => {
  const dir = path.join(__dirname, '..', 'client', 'src');
  if (!fs.existsSync(dir)) return 'пропущено (нет папки client)';
  const bad = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (/\.(jsx?|tsx?)$/.test(f.name) && /dangerouslySetInnerHTML|\.innerHTML|\beval\(|new Function\(/.test(fs.readFileSync(p, 'utf8'))) bad.push(p);
    }
  })(dir);
  ok(bad.length === 0, 'найдено: ' + bad.join(', '));
});

// ---------- 3. CSRF и CORS ----------
t('CSRF-1', 'CSRF', 'токен в cookie не принимается: аутентификация только по заголовку Authorization', async () => {
  const r = await call('GET', '/api/products', { headers: { Cookie: `token=${A.token}; sf_token=${A.token}` } });
  ok(r.status === 401, `статус ${r.status}`);
});
t('CSRF-2', 'CSRF', 'запрос с чужого сайта (Origin: evil) не получает CORS-разрешение', async () => {
  const r = await call('GET', '/api/categories', { token: A.token, headers: { Origin: 'https://evil.example' } });
  ok(!r.headers.get('access-control-allow-origin'), 'ACAO выдан чужому сайту');
  const p = await call('OPTIONS', '/api/products', { headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'DELETE' } });
  ok(!p.headers.get('access-control-allow-origin'), 'preflight разрешён чужому сайту');
});
t('CSRF-3', 'CSRF', 'разрешённый сайт (localhost:5173) CORS получает', async () => {
  const r = await call('GET', '/api/categories', { token: A.token, headers: { Origin: 'http://localhost:5173' } });
  ok(r.headers.get('access-control-allow-origin') === 'http://localhost:5173', 'нет ACAO для своего сайта');
});

// ---------- 4. Перебор паролей ----------
t('BRUTE-1', 'Brute force', '6-я попытка входа подряд блокируется (429), даже с верным паролем', async () => {
  for (let i = 0; i < 5; i++) {
    const r = await call('POST', '/api/auth/login', { body: { email: 'bob@test.kz', password: 'wrong' + i } });
    ok(r.status === 401, `попытка ${i + 1}: статус ${r.status}`);
  }
  const blocked = await call('POST', '/api/auth/login', { body: { email: 'bob@test.kz', password: 'password1' } });
  ok(blocked.status === 429, `статус ${blocked.status}`);
  ok(blocked.headers.get('retry-after') || blocked.headers.get('ratelimit'), 'нет заголовков лимита');
});
t('BRUTE-2', 'Brute force', 'блокировка не задевает других пользователей', async () => {
  const r = await call('POST', '/api/auth/login', { body: { email: 'alice@test.kz', password: 'password1' } });
  ok(r.status === 200, `статус ${r.status}`);
});
t('BRUTE-3', 'Brute force', 'пароли хранятся как bcrypt-хеш, а не открытым текстом', async () => {
  const row = db.prepare("SELECT password_hash FROM users WHERE email='alice@test.kz'").get();
  ok(row.password_hash.startsWith('$2') && row.password_hash !== 'password1' && row.password_hash.length >= 59, 'хеш выглядит неверно');
});
t('BRUTE-4', 'Brute force', 'слабые пароли отклоняются (короткий, без цифр, длиннее 72)', async () => {
  for (const password of ['abc12', 'onlyletters', '12345678', 'a1'.repeat(40)]) {
    const r = await call('POST', '/api/auth/register', { body: { name: 'x', email: `w${password.length}@test.kz`, password } });
    ok(r.status === 400, `пароль «${password.slice(0, 12)}…»: статус ${r.status}`);
  }
});
t('BRUTE-5', 'Brute force', 'ответ на вход одинаков для чужого email и неверного пароля (нет утечки, кто зарегистрирован)', async () => {
  const a = await call('POST', '/api/auth/login', { body: { email: 'nobody@test.kz', password: 'password1' } });
  const b = await call('POST', '/api/auth/login', { body: { email: 'alice@test.kz', password: 'badpass1' } });
  ok(a.status === b.status && a.data.error === b.data.error, 'ответы различаются');
});

// ---------- 5. Нарушенная аутентификация ----------
t('AUTH-1', 'Аутентификация', 'без токена — 401', async () => { ok((await call('GET', '/api/products')).status === 401); });
t('AUTH-2', 'Аутентификация', 'мусорный токен — 401', async () => { ok((await call('GET', '/api/products', { token: 'abc.def.ghi' })).status === 401); });
t('AUTH-3', 'Аутентификация', 'токен, подписанный чужим секретом, — 401', async () => {
  ok((await call('GET', '/api/products', { token: jwt.sign({ id: 1 }, 'attacker-secret') })).status === 401);
});
t('AUTH-4', 'Аутентификация', 'подделанный токен с alg=none — 401', async () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const forged = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ id: 1 })}.`;
  ok((await call('GET', '/api/products', { token: forged })).status === 401);
});
t('AUTH-5', 'Аутентификация', 'просроченный токен — 401', async () => {
  ok((await call('GET', '/api/products', { token: jwt.sign({ id: 1 }, SECRET, { expiresIn: -10 }) })).status === 401);
});
t('AUTH-6', 'Аутентификация', 'токен со старым известным секретом (dev-secret-change-me) — 401', async () => {
  ok((await call('GET', '/api/products', { token: jwt.sign({ id: 1 }, 'dev-secret-change-me') })).status === 401);
});
t('AUTH-7', 'Аутентификация', 'токен удалённого пользователя перестаёт работать', async () => {
  const c = await register('carol@test.kz', 'Carol');
  ok((await call('GET', '/api/products', { token: c.token })).status === 200);
  db.prepare("DELETE FROM users WHERE email='carol@test.kz'").run();
  ok((await call('GET', '/api/products', { token: c.token })).status === 401);
});

// ---------- 6. Контроль доступа ----------
t('ACCESS-1', 'Контроль доступа', 'чужой продукт нельзя прочитать, изменить или удалить (IDOR → 404)', async () => {
  const mine = (await call('POST', '/api/products', { token: A.token, body: product({ name: 'Secret' }) })).data;
  ok((await call('GET', `/api/products/${mine.id}`, { token: B.token })).status === 404, 'GET');
  ok((await call('PUT', `/api/products/${mine.id}`, { token: B.token, body: product({ name: 'Hacked' }) })).status === 404, 'PUT');
  ok((await call('DELETE', `/api/products/${mine.id}`, { token: B.token })).status === 404, 'DELETE');
  const still = await call('GET', `/api/products/${mine.id}`, { token: A.token });
  ok(still.status === 200 && still.data.name === 'Secret', 'продукт владельца изменился');
});
t('ACCESS-2', 'Контроль доступа', 'список продуктов показывает только свои данные', async () => {
  const list = (await call('GET', '/api/products', { token: B.token })).data;
  ok(Array.isArray(list) && list.length === 0, `Bob видит ${list.length} чужих продуктов`);
});
t('ACCESS-3', 'Контроль доступа', 'чужую позицию списка покупок нельзя изменить или удалить', async () => {
  const item = (await call('POST', '/api/shopping', { token: A.token, body: { text: 'Bread' } })).data;
  ok((await call('PUT', `/api/shopping/${item.id}`, { token: B.token, body: { done: true } })).status === 404, 'PUT');
  ok((await call('DELETE', `/api/shopping/${item.id}`, { token: B.token })).status === 404, 'DELETE');
});
t('ACCESS-4', 'Контроль доступа', 'подмена user_id в теле запроса игнорируется (mass assignment)', async () => {
  const aliceId = db.prepare("SELECT id FROM users WHERE email='alice@test.kz'").get().id;
  const r = await call('POST', '/api/products', { token: B.token, body: product({ name: 'Mine', user_id: aliceId }) });
  const owner = db.prepare('SELECT u.email FROM products p JOIN users u ON u.id = p.user_id WHERE p.id = ?').get(r.data.id);
  ok(owner.email === 'bob@test.kz', 'владелец: ' + owner.email);
});
t('ACCESS-5', 'Контроль доступа', 'email (ключ аккаунта) нельзя изменить через профиль', async () => {
  const r = await call('PUT', '/api/auth/me', { token: A.token, body: { name: 'Alice 2', email: 'hacker@test.kz' } });
  ok(r.status === 200 && r.data.email === 'alice@test.kz', 'email изменился');
});

// ---------- 7. Проверка входных данных ----------
t('INPUT-1', 'Валидация', 'слишком длинное название (101 символ) — 400', async () => {
  ok((await call('POST', '/api/products', { token: A.token, body: product({ name: 'a'.repeat(101) }) })).status === 400);
});
t('INPUT-2', 'Валидация', 'неверное количество (-5, 1e9, строка, дробь) — 400', async () => {
  for (const quantity of [-5, 1e9, '5', 1.5, null]) {
    const r = await call('POST', '/api/products', { token: A.token, body: product({ quantity }) });
    ok(r.status === 400, `quantity=${JSON.stringify(quantity)}: статус ${r.status}`);
  }
});
t('INPUT-3', 'Валидация', 'несуществующая дата (2026-02-31) и неверная единица — 400', async () => {
  ok((await call('POST', '/api/products', { token: A.token, body: product({ expiry_date: '2026-02-31' }) })).status === 400, 'дата');
  ok((await call('POST', '/api/products', { token: A.token, body: product({ unit: '<b>x</b>' }) })).status === 400, 'единица');
});
t('INPUT-4', 'Валидация', 'огромное тело запроса (20 КБ) отклоняется (413)', async () => {
  ok((await call('POST', '/api/products', { token: A.token, body: product({ name: 'a'.repeat(20000) }) })).status === 413);
});
t('INPUT-5', 'Валидация', 'сломанный JSON — 400 без технических деталей', async () => {
  const r = await call('POST', '/api/products', { token: A.token, rawBody: '{"name": ' });
  ok(r.status === 400 && !/at |node_modules|Error:/.test(r.text), r.text);
});

// ---------- 8. Утечки информации ----------
t('LEAK-1', 'Утечки', 'нет заголовка X-Powered-By, ответ API не кешируется', async () => {
  const h = (await call('GET', '/api/categories', { token: A.token })).headers;
  ok(!h.get('x-powered-by'), 'X-Powered-By выдаёт Express'); ok(/no-store/.test(h.get('cache-control') || ''), 'нет no-store');
});
t('LEAK-2', 'Утечки', 'несуществующий маршрут — аккуратный JSON без стека', async () => {
  const r = await call('GET', '/api/does-not-exist');
  ok(r.status === 404 && !/node_modules|\.js:\d+/.test(r.text), r.text);
});
t('LEAK-3', 'Утечки', 'ответы API не содержат хеш пароля', async () => {
  const me = await call('GET', '/api/auth/me', { token: A.token });
  ok(!/password|\$2[aby]\$/.test(me.text), me.text);
});

// ---------- 9. DDoS / флуд (в конце: после него IP временно заблокирован лимитом) ----------
t('DDOS-1', 'DDoS / флуд', '600 запросов за секунды: после лимита сервер отвечает 429 и остаётся живым', async () => {
  const codes = {};
  for (let batch = 0; batch < 6; batch++) {
    const rs = await Promise.all(Array.from({ length: 100 }, () => call('GET', '/api/categories', { token: A.token })));
    rs.forEach((r) => { codes[r.status] = (codes[r.status] || 0) + 1; });
  }
  ok(codes[429] > 0, 'лимит не сработал: ' + JSON.stringify(codes));
  ok(codes[200] > 0, 'до лимита запросы должны проходить');
  return `коды ответов: ${JSON.stringify(codes)}`;
});

// ---------- запуск ----------
const server = app.listen(0, async () => {
  base = `http://localhost:${server.address().port}`;
  let pass = 0, fail = 0, group = '';
  const originalWarn = console.warn; console.warn = () => {}; // не засоряем вывод логами неудачных входов
  console.log('\nSmartFridge — тесты безопасности (локальный сервер, база в памяти)\n');
  for (const x of tests) {
    if (x.group !== group) { group = x.group; console.log(`\n== ${group} ==`); }
    try { const note = await x.fn(); pass++; console.log(`  PASS  ${x.id.padEnd(9)} ${x.name}${note ? '  → ' + note : ''}`); }
    catch (e) { fail++; console.log(`  FAIL  ${x.id.padEnd(9)} ${x.name}\n        ${e.message}`); }
  }
  console.warn = originalWarn;
  console.log(`\nИтого: ${pass} из ${tests.length} пройдено${fail ? `, ПРОВАЛЕНО: ${fail}` : ''}\n`);
  server.close(); process.exit(fail ? 1 : 0);
});
