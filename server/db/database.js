const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const databasePath = path.join(__dirname, '..', 'data', 'home-automation.sqlite');

function openDatabase() {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new Database(databasePath);
  db.pragma('foreign_keys = ON');
  return db;
}

function initializeDatabase(db) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  // Rebuild the legacy users table without dropping its rows or dependent tables.
  const users = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (users && users.sql.includes("'USER'")) {
    db.pragma('foreign_keys = OFF');
    try {
      db.transaction(() => {
        db.exec(`CREATE TABLE users_migrated (
          id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE CHECK (length(trim(email)) > 0),
          password_hash TEXT NOT NULL CHECK (length(password_hash) > 0),
          name TEXT NOT NULL CHECK (length(trim(name)) > 0),
          role TEXT NOT NULL DEFAULT 'HOMEOWNER' CHECK (role IN ('HOMEOWNER', 'ADMIN')),
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        INSERT INTO users_migrated SELECT id, email, password_hash, name,
          CASE WHEN role = 'USER' THEN 'HOMEOWNER' ELSE role END, created_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_migrated RENAME TO users;`);
        if (db.pragma('foreign_key_check').length) throw new Error('Foreign key check failed during migration');
      })();
    } finally { db.pragma('foreign_keys = ON'); }
  }
  db.transaction(() => {
    db.exec(schema);
    const insert = db.prepare('INSERT INTO device_types (code) VALUES (?) ON CONFLICT(code) DO NOTHING');
    for (const code of ['LIGHT', 'THERMOSTAT', 'DOOR_LOCK', 'MOTION_SENSOR']) insert.run(code);
  })();
}

module.exports = { databasePath, openDatabase, initializeDatabase };