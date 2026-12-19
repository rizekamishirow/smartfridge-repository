// Интеграционный тест API: node test.js
process.env.DB_FILE = ':memory:';
const assert = require('assert');
const app = require('./server');

const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}/api`;
  let token = null;
  const call = async (method, url, body) => {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await r.text();
    return { status: r.status, data: text ? JSON.parse(text) : null };
  };
  try {
    // --- auth ---
    let r = await call('GET', '/products'); assert.equal(r.status, 401);
    r = await call('POST', '/auth/register', { name: 'A', email: 'bad', password: '12345678' }); assert.equal(r.status, 400);
    r = await call('POST', '/auth/register', { name: 'Anna', email: 'a@test.kz', password: 'short' }); assert.equal(r.status, 400);
    r = await call('POST', '/auth/register', { name: 'Anna', email: 'a@test.kz', password: 'password1' }); assert.equal(r.status, 201);
    r = await call('POST', '/auth/register', { name: 'Anna', email: 'a@test.kz', password: 'password1' }); assert.equal(r.status, 409);
    r = await call('POST', '/auth/login', { email: 'a@test.kz', password: 'wrong' }); assert.equal(r.status, 401);
    r = await call('POST', '/auth/login', { email: 'a@test.kz', password: 'password1' }); assert.equal(r.status, 200);
    token = r.data.token;
    r = await call('PUT', '/auth/me', { name: 'Anna K', email: 'hacker@test.kz' }); assert.equal(r.data.name, 'Anna K');
    assert.equal(r.data.email, 'a@test.kz'); // email изменить нельзя — это ключ аккаунта

    // --- categories ---
    r = await call('GET', '/categories'); assert.equal(r.data.length, 5);

    // --- products CRUD ---
    const today = new Date(); const iso = (o) => { const d = new Date(today); d.setDate(d.getDate() + o); return d.toISOString().slice(0, 10); };
    r = await call('POST', '/products', { name: 'Milk', quantity: 2, unit: 'l', expiry_date: iso(1), category_id: 1 });
    assert.equal(r.status, 201); assert.equal(r.data.category, 'Молочное');
    const id = r.data.id;
    r = await call('POST', '/products', { name: '', quantity: 1, expiry_date: iso(1) }); assert.equal(r.status, 400);
    r = await call('POST', '/products', { name: 'X', quantity: 0, expiry_date: iso(1) }); assert.equal(r.status, 400);
    r = await call('GET', '/products'); assert.equal(r.data.length, 1);
    r = await call('GET', '/products?search=MIL'); assert.equal(r.data.length, 1);
    r = await call('GET', `/products/${id}`); assert.equal(r.data.name, 'Milk');
    r = await call('PUT', `/products/${id}`, { name: 'Kefir', quantity: 3, unit: 'l', expiry_date: iso(4), category_id: 1 });
    assert.equal(r.data.name, 'Kefir'); assert.equal(r.data.quantity, 3);

    // --- stats ---
    r = await call('GET', '/stats'); assert.equal(r.data.total, 1); assert.equal(r.data.perDay.length, 7);

    // --- изоляция данных между пользователями ---
    const first = token;
    r = await call('POST', '/auth/register', { name: 'Bob', email: 'b@test.kz', password: 'password2' });
    token = r.data.token;
    r = await call('GET', '/products'); assert.equal(r.data.length, 0);
    r = await call('GET', `/products/${id}`); assert.equal(r.status, 404);
    r = await call('DELETE', `/products/${id}`); assert.equal(r.status, 404);
    token = first;

    r = await call('DELETE', `/products/${id}`); assert.equal(r.status, 204);
    r = await call('GET', `/products/${id}`); assert.equal(r.status, 404);

    // --- shopping CRUD ---
    r = await call('POST', '/shopping', { text: 'Bread' }); assert.equal(r.status, 201);
    const sid = r.data.id;
    r = await call('PUT', `/shopping/${sid}`, { done: true }); assert.equal(r.data.done, true);
    r = await call('GET', '/shopping'); assert.equal(r.data.length, 1);
    r = await call('DELETE', `/shopping/${sid}`); assert.equal(r.status, 204);

    r = await call('GET', '/nothing'); assert.equal(r.status, 404);
    console.log('ALL TESTS PASSED');
  } catch (e) { console.error('TEST FAILED:', e.stack); process.exitCode = 1; }
  server.close();
});
