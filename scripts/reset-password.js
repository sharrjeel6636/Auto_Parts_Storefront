// For a forgotten owner password:  npm run reset-password
// Needs DATABASE_URL (in .env) pointing to the database you want to change.
'use strict';

try { process.loadEnvFile(); } catch { /* no .env file */ }

const readline = require('node:readline/promises');
const database = require('../lib/db');
const auth = require('../lib/auth');

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Put it in the .env file.');
  const db = database.open(url);
  try {
    await db.ready();
    const owner = await db.get("SELECT id, username FROM users WHERE role = 'owner' ORDER BY id LIMIT 1");
    if (!owner) { console.log('\n  There is no owner account yet. Open the app and create one.\n'); return; }
    console.log(`\n  Owner user name: ${owner.username}`);
    const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
    const next = await ask.question('  Type the new password (at least 8 letters or numbers), then press Enter: ');
    ask.close();
    const hash = await auth.hashPassword(auth.newPassword(next));
    await db.run('UPDATE users SET pass_hash = ?, active = 1 WHERE id = ?', hash, owner.id);
    await db.run('DELETE FROM sessions WHERE user_id = ?', owner.id);
    await db.run('DELETE FROM login_tries');
    console.log('\n  Done. You can log in with the new password.\n');
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error(`\n  Not changed: ${err.message}\n`);
  process.exitCode = 1;
});
