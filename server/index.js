const express = require('express');
const { openDatabase, initializeDatabase } = require('./db/database');
const authentication = require('./auth');

function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));
  // Browser requests carrying cookies must originate from this application.
  app.use('/api/auth', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const origin = req.get('origin');
      const allowed = process.env.APP_ORIGIN || 'http://localhost:5173';
      if (origin && origin !== allowed) return res.status(403).json({ error: 'Forbidden origin' });
      if (!req.is('application/json')) return res.status(415).json({ error: 'Expected application/json' });
    }
    next();
  });
  const auth = authentication(db);
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', auth.router);
  // Reserve the admin API namespace; future endpoints inherit these checks.
  app.use('/api/admin', auth.authenticate, auth.requireRole('ADMIN'));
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
  createApp(db).listen(5000, () => console.log('Server listening on http://localhost:5000'));
}
module.exports = { createApp };
