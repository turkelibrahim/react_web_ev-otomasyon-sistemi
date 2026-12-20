const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const express = require('express');
const COOKIE = 'home_session';
const LIFETIME = 7 * 24 * 60 * 60 * 1000;
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
const publicUser = row => ({ id: row.id, email: row.email, name: row.name, role: row.role, createdAt: row.created_at });

function authentication(db) {
  function authenticate(req, res, next) {
    const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(COOKIE + '='));
    const token = cookie && cookie.slice(COOKIE.length + 1);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return res.status(401).json({ error: 'Authentication required' });
    const user = db.prepare('SELECT users.* FROM auth_sessions JOIN users ON users.id = auth_sessions.user_id WHERE token_hash = ? AND expires_at > ?').get(hashToken(token), Date.now());
    if (!user) return res.status(401).json({ error: 'Authentication required' });
    req.user = publicUser(user); req.sessionHash = hashToken(token); next();
  }
  const requireRole = role => (req, res, next) => req.user && req.user.role === role ? next() : res.status(403).json({ error: 'Forbidden' });
  function startSession(res, user) {
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(Date.now());
    db.prepare('INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), user.id, Date.now() + LIFETIME);
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: LIFETIME });
  }
  const router = express.Router();
  router.post('/register', async (req, res, next) => {
    try {
      const { name, email, password } = req.body || {};
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ error: 'Enter a name, valid email and password of at least 8 characters (maximum 72 bytes)' });
      const normalizedEmail = email.trim().toLowerCase();
      if (db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(normalizedEmail)) return res.status(409).json({ error: 'Account already exists' });
      const passwordHash = await bcrypt.hash(password, 12);
      let result;
      try { result = db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'HOMEOWNER')").run(name.trim(), normalizedEmail, passwordHash); }
      catch (err) { if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'Account already exists' }); throw err; }
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      startSession(res, user); res.status(201).json({ user: publicUser(user) });
    } catch (err) { next(err); }
  });
  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || Buffer.byteLength(password) > 72 || !email.trim() || !password) return res.status(400).json({ error: 'Enter a valid email and password' });
      const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(email.trim().toLowerCase());
      if (!user || !await bcrypt.compare(password, user.password_hash)) return res.status(401).json({ error: 'Invalid email or password' });
      startSession(res, user); res.json({ user: publicUser(user) });
    } catch (err) { next(err); }
  });
  router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));
  router.post('/logout', authenticate, (req, res) => {
    db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(req.sessionHash);
    res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' });
    res.json({ message: 'Logged out' });
  });
  return { router, authenticate, requireRole };
}
module.exports = authentication;
