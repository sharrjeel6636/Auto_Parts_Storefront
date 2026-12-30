// The public website: what a visitor without a login may see. Every field that leaves
// here is named one by one, so prices of purchase, shelf and notes cannot slip out.
'use strict';

const { HttpError, text, whole, choice } = require('./util');
const { sku, patterns } = require('./search');
const { phone } = require('./orders');
const items = require('./items');

const KEYS = ['shop_open', 'shop_cod', 'shop_whatsapp', 'shop_phone', 'shop_address', 'shop_hours', 'shop_delivery'];
const FEW = 5; // from here down the visitor sees how many are left

async function settings(db) {
  const rows = await db.all('SELECT key, value FROM settings WHERE key = ANY(?::text[])', [...KEYS, 'shop_name']);
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    shop_name: s.shop_name || 'Auto Parts',
    open: s.shop_open === '1',
    cod: s.shop_cod !== '0',
    whatsapp: s.shop_whatsapp || '',
    phone: s.shop_phone || '',
    address: s.shop_address || '',
    hours: s.shop_hours || '',
    delivery: s.shop_delivery ? Number(s.shop_delivery) : null, // null: told on the phone
  };
}

/** From the settings page. */
function readSettings(body) {
  const delivery = whole(body.delivery, 'Delivery charges', { max: 100000 });
  const values = {
    shop_open: body.open ? '1' : '0',
    shop_cod: body.cod ? '1' : '0',
    shop_whatsapp: phone(body.whatsapp, false),
    shop_phone: text(body.phone, 'Phone', { max: 40 }),
    shop_address: text(body.address, 'Shop address', { max: 200 }),
    shop_hours: text(body.hours, 'Opening hours', { max: 100 }),
    shop_delivery: delivery === null ? '' : String(delivery),
  };
  if (body.open && !values.shop_whatsapp && !values.shop_cod) throw new HttpError(400, 'Give a WhatsApp number or allow orders.');
  if (body.open && !values.shop_whatsapp) throw new HttpError(400, 'Enter the WhatsApp number before opening the website.');
  return values;
}

function view(row, cars) {
  return {
    id: row.id, code: sku(row.id), part: row.part, part_id: row.part_id, category: row.category, category_id: row.category_id,
    brand: row.brand, country: row.country, side: row.side, position: row.position, unit: row.unit, quality: row.quality,
    part_number: row.part_number, colour: row.colour, price: row.sell_price, universal: !!row.universal,
    fitments: cars.map(({ company, model, model_id, year_from, year_to }) => ({ company, model, model_id, year_from, year_to })),
    photo: row.photo, in_stock: row.qty > 0, left: row.qty > 0 && row.qty <= FEW ? row.qty : null,
  };
}
async function views(db, rows) {
  const cars = await items.carsFor(db, rows.map((r) => r.id));
  return rows.map((row) => view(row, cars.get(row.id)));
}

/** Names for the menus. Only those that have something for sale. */
async function menus(db) {
  const [categories, models, universal] = await Promise.all([
    db.all(`SELECT c.id, c.name, COUNT(*) AS n,
              (SELECT string_agg(name, ', ') FROM (SELECT DISTINCT p2.name::text AS name FROM items i2 JOIN part_names p2 ON p2.id = i2.part_id
                 WHERE i2.hidden = 0 AND p2.category_id = c.id ORDER BY 1 LIMIT 3) s) AS examples
            FROM items i JOIN part_names p ON p.id = i.part_id JOIN categories c ON c.id = p.category_id
            WHERE i.hidden = 0 GROUP BY c.id, c.name ORDER BY n DESC, c.name`),
    db.all(`SELECT m.id, m.name, m.company_id, mk.name AS company, MIN(NULLIF(f.year_from, 0)) AS year_from, MAX(NULLIF(f.year_to, 0)) AS year_to
            FROM fitments f JOIN items i ON i.id = f.item_id JOIN models m ON m.id = f.model_id JOIN companies mk ON mk.id = m.company_id
            WHERE i.hidden = 0 GROUP BY m.id, m.name, m.company_id, mk.name ORDER BY mk.name, m.name`),
    db.get('SELECT COUNT(*) AS n FROM items WHERE hidden = 0 AND universal = 1'),
  ]);
  return { categories, models, universal: universal.n };
}

async function list(db, params) {
  const where = ['i.hidden = 0'];
  const args = [];
  const id = (key) => whole(params.get(key), key, { min: 1, max: 2147483647 });
  const add = (sql, ...values) => { where.push(sql); args.push(...values); };
  for (const like of patterns(params.get('q'))) add("i.public_text LIKE ? ESCAPE '\\'", like);
  if (id('category')) add('p.category_id = ?', id('category'));
  if (id('brand')) add('i.brand_id = ?', id('brand'));
  const year = whole(params.get('year'), 'Year', { min: 1950, max: 2100 }) || 0;
  if (id('model')) {
    add(`(i.universal = 1 OR EXISTS (SELECT 1 FROM fitments f WHERE f.item_id = i.id AND f.model_id = ?
         AND (?::int = 0 OR f.year_from = 0 OR (f.year_from <= ?::int AND f.year_to >= ?::int))))`, id('model'), year, year, year);
  } else if (id('company')) {
    add('(i.universal = 1 OR EXISTS (SELECT 1 FROM fitments f JOIN models m ON m.id = f.model_id WHERE f.item_id = i.id AND m.company_id = ?))', id('company'));
  }
  const side = params.get('side');
  if (side) add('i.side = ?', choice(side, 'Side', ['left', 'right', 'center']));
  const quality = params.get('quality');
  if (quality) add('i.quality = ?', choice(quality, 'Quality', ['genuine', 'replacement', 'used']));
  if (params.get('stock') === 'in') add('i.qty > 0');
  const sort = { low: 'i.sell_price, i.id DESC', high: 'i.sell_price DESC, i.id DESC' }[params.get('sort')] || '(i.qty > 0) DESC, i.id DESC';

  const from = `FROM items i JOIN part_names p ON p.id = i.part_id WHERE ${where.join(' AND ')}`;
  const per = 24;
  const [{ n: total }, brands] = await Promise.all([
    db.get(`SELECT COUNT(*) AS n ${from}`, ...args),
    db.all(`SELECT b.id, b.name FROM brands b WHERE b.id IN (SELECT i.brand_id ${from}) ORDER BY b.name`, ...args),
  ]);
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, whole(params.get('page'), 'page', { min: 1 }) || 1);
  const rows = await db.all(`${items.SELECT} WHERE ${where.join(' AND ')} ORDER BY ${sort} LIMIT ? OFFSET ?`, ...args, per, (page - 1) * per);
  return { items: await views(db, rows), total, page, pages, per, brands };
}

async function one(db, id) {
  const row = await db.get(`${items.SELECT} WHERE i.id = ? AND i.hidden = 0`, id);
  if (!row) throw new HttpError(404, 'That part is not for sale any more.');
  const [item] = await views(db, [row]);
  item.photos = (await db.all('SELECT file FROM photos WHERE item_id = ? ORDER BY id', id)).map((p) => p.file);
  // The same part for the same car: the other side, or another brand.
  const cars = item.fitments;
  const near = await items.sameCarItems(db, row, cars, id);
  const rows = near.length ? await db.all(`${items.SELECT} WHERE i.id = ANY(?::int[])`, near.map((n) => n.id)) : [];
  item.also = (await views(db, rows)).slice(0, 8);
  return item;
}

/** For the cart: today's price and stock of these items. */
async function some(db, params) {
  const ids = String(params.get('ids') || '').split(',').filter((v) => /^\d{1,9}$/.test(v)).slice(0, 50).map(Number);
  const rows = ids.length ? await db.all(`${items.SELECT} WHERE i.hidden = 0 AND i.id = ANY(?::int[])`, ids) : [];
  return views(db, rows);
}

/** A photo may be shown to anyone only while its item is for sale. */
const photoIsPublic = async (db, file) => !!(await db.get('SELECT 1 FROM photos ph JOIN items i ON i.id = ph.item_id WHERE ph.file = ? AND i.hidden = 0', file));

module.exports = { settings, readSettings, menus, list, one, some, photoIsPublic };
