const { test } = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { initializeDatabase } = require('../db/database');
const { createApp } = require('../index');

test('authentication, authorization and session lifecycle', async () => {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON'); initializeDatabase(db);
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  async function call(path, body, cookie) {
    const response = await fetch(url + path, { method: body === undefined ? 'GET' : 'POST', headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { response, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  try {
    assert.equal((await call('/api/auth/me')).response.status, 401);
    assert.equal((await call('/api/admin/users')).response.status, 401);
    assert.equal((await call('/api/auth/register', { name: '', email: 'bad', password: 'short' })).response.status, 400);
    const registered = await call('/api/auth/register', { name: 'Test', email: 'TEST@example.com', password: 'password123', role: 'ADMIN' });
    assert.equal(registered.response.status, 201); assert.equal(registered.data.user.role, 'HOMEOWNER');
    assert.equal(registered.data.user.password_hash, undefined);
    const stored = db.prepare('SELECT * FROM users').get(); assert.notEqual(stored.password_hash, 'password123'); assert.ok(await bcrypt.compare('password123', stored.password_hash));
    assert.equal((await call('/api/auth/register', { name: 'Other', email: 'test@example.com', password: 'password123' })).response.status, 409);
    assert.equal((await call('/api/admin/users', undefined, registered.cookie)).response.status, 403);
    assert.equal((await call('/api/admin/activity-logs', undefined, registered.cookie)).response.status, 403);
    db.prepare("UPDATE users SET role = 'ADMIN' WHERE id = ?").run(stored.id);
    db.prepare("INSERT INTO activity_logs (user_id, action, details_json) VALUES (?, 'AUTOMATION_SUCCESS', ?)").run(stored.id, JSON.stringify({ secret: 'never-return' }));
    const users = await call('/api/admin/users', undefined, registered.cookie);
    assert.equal(users.response.status, 200);
    assert.deepEqual(Object.keys(users.data[0]).sort(), ['createdAt', 'deviceCount', 'email', 'id', 'name', 'role']);
    const logs = await call('/api/admin/activity-logs', undefined, registered.cookie);
    assert.equal(logs.response.status, 200); assert.equal(logs.data[0].user, 'Test'); assert.equal(logs.data[0].result, 'SUCCESS');
    assert.equal(JSON.stringify(logs.data).includes('never-return'), false);
    db.prepare("UPDATE users SET role = 'HOMEOWNER' WHERE id = ?").run(stored.id);
    assert.equal((await call('/api/auth/me', undefined, registered.cookie)).data.user.email, 'test@example.com');
    assert.equal((await call('/api/auth/logout', {}, registered.cookie)).response.status, 200);
    assert.equal((await call('/api/auth/me', undefined, registered.cookie)).response.status, 401);
    assert.equal((await call('/api/auth/login', { email: 'test@example.com', password: 'wrong' })).response.status, 401);
    const login = await call('/api/auth/login', { email: 'test@example.com', password: 'password123' });
    assert.equal(login.response.status, 200); assert.equal((await call('/api/auth/me', undefined, login.cookie)).response.status, 200);
    assert.equal((await call('/api/health')).data.status, 'ok');
  } finally { await new Promise(resolve => server.close(resolve)); db.close(); }
});

test('legacy USER migration preserves users and dependent rows', () => {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON');
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'USER' CHECK(role IN ('USER','ADMIN')), created_at TEXT NOT NULL);
    INSERT INTO users VALUES (1,'a@example.com','hash','A','USER','2026-01-01');
    CREATE TABLE devices (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), device_type_id INTEGER); INSERT INTO devices VALUES (1,1,1);`);
  initializeDatabase(db);
  assert.equal(db.prepare('SELECT role FROM users').get().role, 'HOMEOWNER');
  assert.equal(db.prepare('SELECT user_id FROM devices').get().user_id, 1);
  assert.deepEqual(db.pragma('foreign_key_check'), []); db.close();
});

async function withApp(run) {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON'); initializeDatabase(db);
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(db, base); } finally { await new Promise(resolve => server.close(resolve)); db.close(); }
}
const account = { name: 'Test', email: 'test@example.com', password: 'password123' };
async function post(base, path, body, headers = {}) {
  return fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
}

test('session token is hashed in storage and expires', () => withApp(async (db, base) => {
  const registration = await post(base, '/api/auth/register', account);
  const cookie = registration.headers.get('set-cookie').split(';')[0];
  const token = cookie.split('=')[1]; const session = db.prepare('SELECT * FROM auth_sessions').get();
  assert.match(token, /^[a-f0-9]{64}$/); assert.notEqual(session.token_hash, token);
  assert.ok(session.expires_at > Date.now());
  db.prepare('UPDATE auth_sessions SET expires_at = ?').run(Date.now() - 1);
  assert.equal((await fetch(base + '/api/auth/me', { headers: { Cookie: cookie } })).status, 401);
}));

test('development cookie is HTTP-only and SameSite strict', () => withApp(async (_db, base) => {
  const response = await post(base, '/api/auth/register', account);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i); assert.match(cookie, /SameSite=Strict/i); assert.doesNotMatch(cookie, /; Secure/i);
}));

test('production cookie requires secure transport', async () => {
  const old = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
  try { await withApp(async (_db, base) => {
    const response = await post(base, '/api/auth/register', account);
    assert.match(response.headers.get('set-cookie'), /; Secure/i);
  }); } finally { if (old === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = old; }
});

test('cross-origin and non-JSON state changes are rejected', () => withApp(async (_db, base) => {
  assert.equal((await post(base, '/api/auth/register', account, { Origin: 'https://attacker.example' })).status, 403);
  assert.equal((await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' })).status, 415);
  assert.equal((await post(base, '/api/auth/register', account, { Origin: 'http://localhost:5173' })).status, 201);
}));

test('database initialization can be repeated without losing users or sessions', () => {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON');
  try {
    initializeDatabase(db);
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('repeat@example.com', 'hash', 'Repeat')").run();
    db.prepare("INSERT INTO auth_sessions VALUES ('token-hash', 1, 9999999999999)").run();
    initializeDatabase(db); initializeDatabase(db);
    assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 1);
    assert.deepEqual(db.pragma('foreign_key_check'), []);
  } finally { db.close(); }
});
