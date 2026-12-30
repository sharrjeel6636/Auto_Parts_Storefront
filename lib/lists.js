// Categories, part names, car companies, models, brands and countries.
// The owner can add, rename, hide and delete all of them.
'use strict';

const { HttpError, name: cleanName, text, whole } = require('./util');
const { refreshSearch } = require('./search');

const TYPES = {
  categories: { table: 'categories', label: 'Category' },
  partNames: { table: 'part_names', label: 'Part name', parent: 'category_id', parentKey: 'categories' },
  companies: { table: 'companies', label: 'Car company' },
  models: { table: 'models', label: 'Model', parent: 'company_id', parentKey: 'companies' },
  brands: { table: 'brands', label: 'Brand' },
  countries: { table: 'countries', label: 'Country' },
};

const USED = {
  categories: 'SELECT p.category_id AS id, COUNT(*) AS n FROM items i JOIN part_names p ON p.id = i.part_id GROUP BY p.category_id',
  partNames: 'SELECT part_id AS id, COUNT(*) AS n FROM items GROUP BY part_id',
  companies: 'SELECT m.company_id AS id, COUNT(DISTINCT f.item_id) AS n FROM fitments f JOIN models m ON m.id = f.model_id GROUP BY m.company_id',
  models: 'SELECT model_id AS id, COUNT(DISTINCT item_id) AS n FROM fitments GROUP BY model_id',
  brands: 'SELECT brand_id AS id, COUNT(*) AS n FROM items GROUP BY brand_id',
  countries: 'SELECT country_id AS id, COUNT(*) AS n FROM items GROUP BY country_id',
};

const AFFECTED = {
  categories: 'SELECT i.id FROM items i JOIN part_names p ON p.id = i.part_id WHERE p.category_id = ?',
  partNames: 'SELECT id FROM items WHERE part_id = ?',
  companies: 'SELECT f.item_id AS id FROM fitments f JOIN models m ON m.id = f.model_id WHERE m.company_id = ?',
  models: 'SELECT item_id AS id FROM fitments WHERE model_id = ?',
  brands: 'SELECT id FROM items WHERE brand_id = ?',
  countries: 'SELECT id FROM items WHERE country_id = ?',
};

function type(key) {
  if (!Object.hasOwn(TYPES, key)) throw new HttpError(404, 'That list does not exist.');
  return TYPES[key];
}

// Two people changing one list at the same moment take turns.
const lockList = (db, table) => db.run('SELECT pg_advisory_xact_lock(hashtext(?::text))', `list:${table}`);

async function all(db, { counts = false } = {}) {
  const entries = await Promise.all(Object.entries(TYPES).map(async ([key, t]) => {
    const rows = await db.all(`SELECT * FROM ${t.table} ORDER BY name`);
    if (counts) {
      const used = new Map((await db.all(USED[key])).map((r) => [r.id, r.n]));
      for (const row of rows) row.used = used.get(row.id) || 0;
    }
    return [key, rows];
  }));
  return Object.fromEntries(entries);
}

async function add(db, key, body) {
  const t = type(key);
  const value = cleanName(body.name, t.label);
  const where = ['name = ?'];
  const args = [value];
  const columns = ['name'];
  const values = [value];
  if (t.parent) {
    const parent = TYPES[t.parentKey];
    const parentId = whole(body.parent_id, parent.label, { min: 1, required: true });
    if (!(await db.get(`SELECT 1 FROM ${parent.table} WHERE id = ?`, parentId))) {
      throw new HttpError(400, `Choose the ${parent.label.toLowerCase()} first.`);
    }
    where.push(`${t.parent} = ?`);
    args.push(parentId);
    columns.push(t.parent);
    values.push(parentId);
  }
  if (key === 'partNames') {
    columns.push('aliases');
    values.push(text(body.aliases, 'Other names', { max: 200 }));
  }
  return db.tx(async (tx) => {
    await lockList(tx, t.table);
    const found = await tx.get(`SELECT * FROM ${t.table} WHERE ${where.join(' AND ')}`, ...args);
    if (found) {
      // The same name again: reuse it, and bring it back if it was hidden.
      if (found.hidden) await tx.run(`UPDATE ${t.table} SET hidden = 0 WHERE id = ?`, found.id);
      return { entry: { ...found, hidden: 0 }, existed: true };
    }
    const entry = await tx.get(
      `INSERT INTO ${t.table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) RETURNING *`, ...values);
    return { entry, existed: false };
  });
}

async function update(db, key, id, body) {
  const t = type(key);
  return db.tx(async (tx) => {
    await lockList(tx, t.table);
    const row = await tx.get(`SELECT * FROM ${t.table} WHERE id = ?`, id);
    if (!row) throw new HttpError(404, 'That entry was not found.');
    const next = { name: row.name, hidden: row.hidden };
    if (body.name !== undefined) next.name = cleanName(body.name, t.label);
    if (body.hidden !== undefined) next.hidden = body.hidden ? 1 : 0;
    const clash = await tx.get(
      `SELECT 1 FROM ${t.table} WHERE name = ? AND id <> ?${t.parent ? ` AND ${t.parent} = ?` : ''}`,
      ...[next.name, id, ...(t.parent ? [row[t.parent]] : [])]);
    if (clash) throw new HttpError(409, `“${next.name}” is already in this list.`);
    await tx.run(`UPDATE ${t.table} SET name = ?, hidden = ? WHERE id = ?`, next.name, next.hidden, id);
    let aliasesChanged = false;
    if (key === 'partNames' && body.aliases !== undefined) {
      const aliases = text(body.aliases, 'Other names', { max: 200 });
      aliasesChanged = aliases !== row.aliases;
      await tx.run('UPDATE part_names SET aliases = ? WHERE id = ?', aliases, id);
    }
    if (next.name !== row.name || aliasesChanged) await refreshSearch(tx, AFFECTED[key], id);
    return tx.get(`SELECT * FROM ${t.table} WHERE id = ?`, id);
  });
}

/** Only unused entries can be deleted. Used ones can be hidden. */
async function remove(db, key, id) {
  const t = type(key);
  await db.tx(async (tx) => {
    await lockList(tx, t.table);
    if (!(await tx.get(`SELECT 1 FROM ${t.table} WHERE id = ?`, id))) throw new HttpError(404, 'That entry was not found.');
    if (await tx.get(`${AFFECTED[key]} LIMIT 1`, id)) {
      throw new HttpError(409, 'Items are using this, so it cannot be deleted. You can hide it instead.');
    }
    if (key === 'categories') await tx.run('DELETE FROM part_names WHERE category_id = ?', id);
    if (key === 'companies') await tx.run('DELETE FROM models WHERE company_id = ?', id);
    await tx.run(`DELETE FROM ${t.table} WHERE id = ?`, id);
  });
}

// What a new shop starts with. All of it can be changed in the panel.
const STARTER = {
  categories: {
    Body: [['Backlight', 'tail light tail lamp back light'], ['Headlight', 'head light head lamp'], ['Bumper', ''], ['Fender', 'mudguard'], ['Side mirror', 'mirror'], ['Grille', 'grill']],
    Engine: [['Radiator', ''], ['Air filter', ''], ['Oil filter', ''], ['Timing belt', ''], ['Engine mount', 'engine mounting']],
    Electric: [['Alternator', 'dynamo'], ['Starter motor', 'self'], ['Spark plug', 'plug'], ['Battery', ''], ['Horn', '']],
    Suspension: [['Shock absorber', 'shock'], ['Ball joint', ''], ['Tie rod end', ''], ['Bush', 'bushing']],
    Brake: [['Brake pads', 'disc pad'], ['Brake shoe', ''], ['Brake disc', 'rotor']],
    Wiper: [['Wiper blade', 'wiper'], ['Wiper motor', '']],
  },
  companies: {
    Toyota: ['Corolla', 'Yaris', 'Hilux', 'Vitz'],
    Suzuki: ['Alto', 'Cultus', 'Mehran', 'Swift', 'WagonR'],
    Honda: ['Civic', 'City'],
    Daihatsu: ['Cuore', 'Mira'],
    Kia: ['Sportage', 'Picanto'],
  },
  brands: ['FPI', 'Depo', 'TYC', 'Local'],
  countries: ['Pakistan', 'China', 'Taiwan', 'Japan', 'Thailand', 'Korea'],
};

/** Call inside a transaction. */
async function addStarterLists(db) {
  const insert = async (sql, ...args) => (await db.get(`${sql} RETURNING id`, ...args)).id;
  for (const [category, parts] of Object.entries(STARTER.categories)) {
    const id = await insert('INSERT INTO categories (name) VALUES (?)', category);
    for (const [part, aliases] of parts) await insert('INSERT INTO part_names (category_id, name, aliases) VALUES (?, ?, ?)', id, part, aliases);
  }
  for (const [company, models] of Object.entries(STARTER.companies)) {
    const id = await insert('INSERT INTO companies (name) VALUES (?)', company);
    for (const model of models) await insert('INSERT INTO models (company_id, name) VALUES (?, ?)', id, model);
  }
  for (const brand of STARTER.brands) await insert('INSERT INTO brands (name) VALUES (?)', brand);
  for (const country of STARTER.countries) await insert('INSERT INTO countries (name) VALUES (?)', country);
}

module.exports = { all, add, update, remove, addStarterLists };
