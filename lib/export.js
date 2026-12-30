// Downloads for the owner: the Excel (CSV) list and a backup file.
'use strict';

const items = require('./items');

const day = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); // 2026-12-30

/** Writes a piece of a download, waiting when the reader is slower than the database. */
function write(res, chunk) {
  return new Promise((resolve) => {
    if (res.write(chunk) || res.destroyed) { resolve(); return; }
    const done = () => { res.off('drain', done); res.off('close', done); resolve(); };
    res.on('drain', done);
    res.on('close', done);
  });
}

/** One CSV cell. A leading = + - @ would be run as a formula by Excel, so it is disarmed. */
function cell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const HEADINGS = ['Code', 'Category', 'Part name', 'Cars', 'Side', 'Front/Rear', 'Sold as', 'Brand', 'Made in', 'Quality',
  'Part number', 'Colour', 'Buying price', 'Selling price', 'Wholesale price', 'Quantity', 'Warn me below', 'Shelf', 'Notes', 'Hidden'];

function carText(item) {
  if (item.universal) return 'All cars';
  return item.fitments.map((f) => `${f.company} ${f.model}${f.year_from ? ` ${f.year_from}-${f.year_to}` : ''}`).join('; ');
}

async function writeCsv(db, res, user) {
  await write(res, '\uFEFF' + HEADINGS.map(cell).join(',') + '\r\n'); // the first mark makes Excel read Urdu and symbols correctly
  let after = 0;
  for (;;) {
    const rows = await db.all(`${items.SELECT} WHERE i.id > ? ORDER BY i.id LIMIT 500`, after);
    if (!rows.length) break;
    after = rows[rows.length - 1].id;
    const list = await items.views(db, rows, user);
    await write(res, list.map((i) => [
      i.sku, i.category, i.part, carText(i), i.side, i.position, i.unit, i.brand, i.country, i.quality,
      i.part_number, i.colour, i.buy_price, i.sell_price, i.wholesale_price, i.qty, i.min_qty, i.shelf, i.notes, i.hidden ? 'yes' : '',
    ].map(cell).join(',') + '\r\n').join(''));
  }
  res.end();
}

// Parents come first, so putting the rows back in this order always works.
const TABLES = [
  ['settings', 'key'], ['users', 'id'], ['categories', 'id'], ['part_names', 'id'], ['companies', 'id'], ['models', 'id'],
  ['brands', 'id'], ['countries', 'id'], ['items', 'id'], ['fitments', 'item_id, model_id, year_from'],
  ['orders', 'id'], ['order_lines', 'id'], ['stock_moves', 'id'], ['photos', 'id'],
];
// Password hashes and the photos themselves are left out of the file.
const COLUMNS = {
  users: 'id, username, name, role, active, created_at',
  photos: 'id, item_id, file, size, created_at, data IS NULL AS in_storage',
};

/** Every row as one JSON file, all taken at the same moment. The caller ends the response. */
async function writeBackup(db, res) {
  await db.tx(async (tx) => {
    await tx.run('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await write(res, `{"app":"autoparts-admin","format":1,"made":${JSON.stringify(new Date().toISOString())},"tables":{`);
    let comma = '';
    for (const [table, order] of TABLES) {
      await write(res, `${comma}"${table}":[`);
      comma = ',';
      for (let offset = 0; ; offset += 1000) {
        const rows = await tx.all(`SELECT ${COLUMNS[table] || '*'} FROM ${table} ORDER BY ${order} LIMIT 1000 OFFSET ?`, offset);
        if (!rows.length) break;
        await write(res, (offset ? ',' : '') + rows.map((r) => JSON.stringify(r)).join(','));
      }
      await write(res, ']');
    }
    await write(res, '}}');
  });
}

module.exports = { writeCsv, writeBackup, day, TABLES };
