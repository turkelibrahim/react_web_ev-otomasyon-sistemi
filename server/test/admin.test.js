const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { initializeDatabase } = require('../db/database');
const { createApp } = require('../index');

test('admin users, owned devices and logs are private and accurately associated', async () => {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON'); initializeDatabase(db);
  const addUser = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  for (const [name, role] of [['Admin', 'ADMIN'], ['First', 'HOMEOWNER'], ['Second', 'HOMEOWNER'], ['Empty', 'HOMEOWNER']]) addUser.run(name, `${name.toLowerCase()}@example.test`, 'fixture-only', role);
  const addDevice = db.prepare('INSERT INTO devices (user_id, device_type_id, name, state_json) VALUES (?, (SELECT id FROM device_types WHERE code = ?), ?, ?)');
  addDevice.run(2, 'LIGHT', 'First light', JSON.stringify({ room: 'Kitchen', settings: { on: true } }));
  addDevice.run(3, 'DOOR_LOCK', 'Second lock', JSON.stringify({ room: 'Hall', settings: { locked: true } }));
  db.prepare("INSERT INTO activity_logs (user_id, device_id, action) VALUES (2, 1, 'AUTOMATION_SUCCESS')").run();
  const cookie = id => { const token = crypto.randomBytes(32).toString('hex'); db.prepare('INSERT INTO auth_sessions VALUES (?, ?, ?)').run(crypto.createHash('sha256').update(token).digest('hex'), id, Date.now() + 60000); return `home_session=${token}`; };
  const admin = cookie(1), homeowner = cookie(2);
  const server = createApp(db).listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function get(path, session) { const response = await fetch(base + path, { headers: session ? { Cookie: session } : {} }); return { status: response.status, body: await response.json() }; }
  try {
    for (const path of ['/api/admin/users', '/api/admin/users/2/devices', '/api/admin/activity-logs']) {
      assert.equal((await get(path)).status, 401);
      assert.equal((await get(path, homeowner)).status, 403);
    }
    const users = await get('/api/admin/users', admin);
    assert.equal(users.status, 200); assert.deepEqual(users.body.map(u => u.deviceCount), [0, 1, 1, 0]);
    assert.deepEqual(Object.keys(users.body[0]).sort(), ['createdAt', 'deviceCount', 'email', 'id', 'name', 'role']);
    const first = await get('/api/admin/users/2/devices', admin);
    const second = await get('/api/admin/users/3/devices', admin);
    assert.deepEqual(first.body.map(d => d.name), ['First light']); assert.equal(first.body[0].status, 'ON'); assert.equal(first.body[0].room, 'Kitchen');
    assert.deepEqual(second.body.map(d => d.name), ['Second lock']); assert.equal(second.body[0].settings.locked, true);
    assert.deepEqual((await get('/api/admin/users/4/devices', admin)).body, []);
    assert.equal((await get('/api/admin/users/999/devices', admin)).status, 404);
    const logs = await get('/api/admin/activity-logs', admin);
    assert.equal(logs.body[0].user, 'First'); assert.equal(logs.body[0].device, 'First light'); assert.equal(logs.body[0].result, 'SUCCESS');
  } finally { await new Promise(resolve => server.close(resolve)); db.close(); }
});
