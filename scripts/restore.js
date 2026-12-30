// Puts a backup file (Settings → Download backup file) into a NEW, EMPTY database:
//   npm run restore -- auto-parts-backup-2026-12-30.json
// Needs DATABASE_URL (in .env). Afterwards run:  npm run reset-password
'use strict';

try { process.loadEnvFile(); } catch { /* no .env file */ }

const fs = require('node:fs');
const database = require('../lib/db');
const { fileStorage } = require('../lib/photos');
const { TABLES } = require('../lib/export');
const { refreshSearch } = require('../lib/search');

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Name the backup file: npm run restore -- backup.json');
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (backup.app !== 'autoparts-admin' || backup.format !== 1) throw new Error('This is not a backup file of this app.');
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Put it in the .env file.');

  const db = database.open(url);
  try {
    await db.ready();
    await db.tx(async (tx) => {
      for (const table of ['users', 'categories', 'items']) {
        if (await tx.get(`SELECT 1 FROM ${table} LIMIT 1`)) {
          throw new Error('This database is not empty. Restore only into a new, empty database.');
        }
      }
      await tx.run('DELETE FROM settings');
      for (const [table] of TABLES) {
        let rows = backup.tables[table] || [];
        // Nobody can log in until a new password is set.
        if (table === 'users') rows = rows.map((row) => ({ ...row, pass_hash: 'reset-needed' }));
        // Only photos kept in file storage still exist. Photos kept in the database are not in the file.
        if (table === 'photos') rows = fileStorage() ? rows.filter((row) => row.in_storage) : [];
        const known = new Set((await tx.all('SELECT column_name AS c FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ?', table)).map((x) => x.c));
        const columns = Object.keys(rows[0] || {}).filter((c) => known.has(c)).join(', ');
        for (let i = 0; i < rows.length; i += 500) {
          // Only the columns in the file: a backup made by an older version has fewer.
          await tx.run(`INSERT INTO ${table} (${columns}) SELECT ${columns} FROM json_populate_recordset(NULL::${table}, ?::json)`,
            JSON.stringify(rows.slice(i, i + 500)));
        }
        if (!['settings', 'fitments'].includes(table)) {
          await tx.run(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM ${table}`);
        }
      }
      await refreshSearch(tx, 'SELECT id FROM items');
    });
    const { n } = await db.get('SELECT COUNT(*) AS n FROM items');
    console.log(`\n  Restored ${n} items. Now run: npm run reset-password\n`);
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error(`\n  Not restored: ${err.message}\n`);
  process.exitCode = 1;
});
