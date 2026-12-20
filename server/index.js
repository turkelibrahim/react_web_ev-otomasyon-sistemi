const express = require('express');
const { openDatabase, initializeDatabase } = require('./db/database');
const authentication = require('./auth');
const { createEngine } = require('./automation/engine');
const { createAutomationApi, mapDevice } = require('./automation/api');

function createApp(db, engine = createEngine(db)) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));
  // Browser requests carrying cookies must originate from this application.
  app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const origin = req.get('origin');
      const allowed = process.env.APP_ORIGIN || 'http://localhost:5173';
      if (origin && origin !== allowed) return res.status(403).json({ error: 'Forbidden origin' });
      if ((req.get('content-type') || '').split(';')[0].trim().toLowerCase() !== 'application/json') return res.status(415).json({ error: 'Expected application/json' });
    }
    next();
  });
  const auth = authentication(db);
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', auth.router);
  app.use('/api', auth.authenticate, createAutomationApi(db, engine));
  app.use('/api/admin', auth.authenticate, auth.requireRole('ADMIN'));
  app.get('/api/admin/users', (_req, res) => res.json(db.prepare(`SELECT u.id, u.name, u.email, u.role, u.created_at AS createdAt,
    COUNT(d.id) AS deviceCount FROM users u LEFT JOIN devices d ON d.user_id = u.id GROUP BY u.id ORDER BY u.id`).all()));
  app.get('/api/admin/users/:id/devices', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1 || !db.prepare('SELECT 1 FROM users WHERE id = ?').get(id)) return res.status(404).json({ error: 'User not found' });
    const rows = db.prepare('SELECT d.id, d.name, d.state_json, t.code AS type FROM devices d JOIN device_types t ON t.id = d.device_type_id WHERE d.user_id = ? ORDER BY d.id').all(id);
    res.json(rows.map(mapDevice));
  });
  app.get('/api/admin/activity-logs', (_req, res) => res.json(db.prepare(`SELECT l.id, l.created_at AS createdAt, u.name AS user, d.name AS device, l.action,
    CASE WHEN l.action = 'AUTOMATION_SUCCESS' THEN 'SUCCESS' WHEN l.action = 'AUTOMATION_FAILURE' THEN 'FAILURE' ELSE NULL END AS result
    FROM activity_logs l LEFT JOIN users u ON u.id = l.user_id LEFT JOIN devices d ON d.id = l.device_id ORDER BY l.id DESC`).all()));
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err, _req, res, _next) => {
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
  });
  return app;
}
if (require.main === module) {
  const db = openDatabase();
  initializeDatabase(db);
  const engine = createEngine(db);
  engine.tick();
  const timer = setInterval(() => engine.tick(), 5000);
  const server = createApp(db, engine).listen(5000, () => console.log('Server listening on http://localhost:5000'));
  const shutdown = () => { clearInterval(timer); server.close(() => { db.close(); process.exit(0); }); };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
module.exports = { createApp };
