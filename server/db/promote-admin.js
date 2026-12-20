const { openDatabase, initializeDatabase } = require('./database');

const email = process.argv[2]?.trim().toLowerCase();
if (!email || process.argv.length !== 3) {
  console.error('Usage: npm run admin:promote -- <existing-user-email>');
  process.exitCode = 1;
} else {
  const db = openDatabase();
  try {
    initializeDatabase(db);
    const result = db.prepare("UPDATE users SET role = 'ADMIN' WHERE lower(email) = ?").run(email);
    if (!result.changes) { console.error('User not found. Register the account first.'); process.exitCode = 1; }
    else console.log('Administrator role assigned.');
  } finally { db.close(); }
}
