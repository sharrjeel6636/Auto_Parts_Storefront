// Items and their stock.
'use strict';

const { HttpError, text, whole, choice } = require('./util');
const { sku, refreshSearch, patterns } = require('./search');

const SELECT = `SELECT i.*, p.name AS part, p.category_id, c.name AS category, b.name AS brand, co.name AS country,
  (SELECT file FROM photos ph WHERE ph.item_id = i.id ORDER BY ph.id LIMIT 1) AS photo
  FROM items i JOIN part_names p ON p.id = i.part_id JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = i.brand_id LEFT JOIN countries co ON co.id = i.country_id`;

async function carsFor(db, ids) {
  const map = new Map(ids.map((id) => [id, []]));
  if (!ids.length) return map;
  const rows = await db.all(
    `SELECT f.item_id, f.model_id, f.year_from, f.year_to, m.name AS model, mk.id AS company_id, mk.name AS company
     FROM fitments f JOIN models m ON m.id = f.model_id JOIN companies mk ON mk.id = m.company_id
     WHERE f.item_id = ANY(?::int[]) ORDER BY mk.name, m.name, f.year_from`, ids);
  for (const { item_id: itemId, ...car } of rows) map.get(itemId).push(car);
  return map;
}

/** What a user is allowed to see. Staff never see the buying price. */
function view(row, cars, user) {
  const { search_text: _s, public_text: _p, buy_price: buy, created_by: _c, ...item } = row;
  item.sku = sku(row.id);
  item.universal = !!row.universal;
  item.hidden = !!row.hidden;
  item.fitments = cars;
  if (user.role === 'owner') item.buy_price = buy;
  return item;
}

async function views(db, rows, user) {
  const cars = await carsFor(db, rows.map((r) => r.id));
  return rows.map((row) => view(row, cars.get(row.id), user));
}

async function get(db, id, user) {
  const row = await db.get(`${SELECT} WHERE i.id = ?`, id);
  if (!row) throw new HttpError(404, 'That item was not found.');
  const item = view(row, (await carsFor(db, [row.id])).get(row.id), user);
  item.photos = await db.all('SELECT id, file FROM photos WHERE item_id = ? ORDER BY id', id);
  return item;
}

function filters(params) {
  const where = [params.get('hidden') === '1' ? 'i.hidden = 1' : 'i.hidden = 0'];
  const args = [];
  const id = (key) => whole(params.get(key), key, { min: 1 });
  for (const like of patterns(params.get('q'))) {
    where.push("i.search_text LIKE ? ESCAPE '\\'");
    args.push(like);
  }
  if (id('category')) { where.push('p.category_id = ?'); args.push(id('category')); }
  if (id('brand')) { where.push('i.brand_id = ?'); args.push(id('brand')); }
  if (id('model')) {
    where.push('(i.universal = 1 OR i.id IN (SELECT item_id FROM fitments WHERE model_id = ?))');
    args.push(id('model'));
  } else if (id('company')) {
    where.push('(i.universal = 1 OR i.id IN (SELECT f.item_id FROM fitments f JOIN models m ON m.id = f.model_id WHERE m.company_id = ?))');
    args.push(id('company'));
  }
  const stock = params.get('stock');
  if (stock === 'in') where.push('i.qty > 0');
  if (stock === 'out') where.push('i.qty = 0');
  if (stock === 'low') where.push('i.min_qty > 0 AND i.qty <= i.min_qty');
  return { where: where.join(' AND '), args };
}

async function list(db, params, user) {
  const { where, args } = filters(params);
  const per = whole(params.get('per'), 'per', { min: 1, max: 100 }) || 50;
  const { n: total } = await db.get(`SELECT COUNT(*) AS n FROM items i JOIN part_names p ON p.id = i.part_id WHERE ${where}`, ...args);
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, whole(params.get('page'), 'page', { min: 1 }) || 1);
  const rows = await db.all(`${SELECT} WHERE ${where} ORDER BY i.id DESC LIMIT ? OFFSET ?`, ...args, per, (page - 1) * per);
  return { items: await views(db, rows, user), total, page, pages, per };
}

const SIDES = ['', 'left', 'right', 'center'];
const POSITIONS = ['', 'front', 'rear'];
const UNITS = ['piece', 'pair', 'set'];
const QUALITIES = ['genuine', 'replacement', 'used'];

/** The cars of an item as sent by the form: checked, years filled in, no repeats. */
function readCars(list) {
  const cars = [];
  const seen = new Set();
  for (const f of list) {
    const modelId = whole(f?.model_id, 'Car model', { min: 1, required: true });
    let from = whole(f.year_from, 'From year', { min: 1950, max: 2100 }) || 0;
    let to = whole(f.year_to, 'To year', { min: 1950, max: 2100 }) || 0;
    if (from && !to) to = from;
    if (to && !from) from = to;
    if (from > to) throw new HttpError(400, 'Years: “From” must not be after “To”.');
    const key = `${modelId}:${from}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cars.push({ model_id: modelId, year_from: from, year_to: to });
  }
  return cars;
}

async function clean(db, body, { isNew, user }) {
  const exists = async (table, id) => !!(await db.get(`SELECT 1 FROM ${table} WHERE id = ?`, id));
  const partId = whole(body.part_id, 'Part name', { min: 1, required: true });
  if (!(await exists('part_names', partId))) throw new HttpError(400, 'Choose the part name.');
  const optional = async (value, table, label) => {
    const id = whole(value, label, { min: 1 });
    if (id && !(await exists(table, id))) throw new HttpError(400, `Choose the ${label.toLowerCase()} again.`);
    return id;
  };
  const data = {
    part_id: partId,
    brand_id: await optional(body.brand_id, 'brands', 'Brand'),
    country_id: await optional(body.country_id, 'countries', 'Country'),
    side: choice(body.side, 'Side', SIDES, ''),
    position: choice(body.position, 'Position', POSITIONS, ''),
    unit: choice(body.unit, 'Sold as', UNITS, 'piece'),
    quality: choice(body.quality, 'Quality', QUALITIES, 'replacement'),
    part_number: text(body.part_number, 'Part number', { max: 60 }),
    colour: text(body.colour, 'Colour', { max: 40 }),
    sell_price: whole(body.sell_price, 'Selling price', { required: true }),
    wholesale_price: whole(body.wholesale_price, 'Wholesale price'),
    min_qty: whole(body.min_qty, 'Warn me below', { max: 1000000 }) || 0,
    shelf: text(body.shelf, 'Shelf number', { max: 40 }),
    notes: text(body.notes, 'Notes', { max: 1000 }),
    universal: body.universal ? 1 : 0,
  };
  if (user.role === 'owner') data.buy_price = whole(body.buy_price, 'Buying price');
  if (isNew) data.qty = whole(body.qty, 'Quantity', { max: 1000000, required: true });

  let cars = [];
  if (!data.universal) {
    if (!Array.isArray(body.fitments) || !body.fitments.length) throw new HttpError(400, 'Choose the car, or tick “Universal part”.');
    if (body.fitments.length > 60) throw new HttpError(400, 'Too many cars on one item.');
    cars = readCars(body.fitments);
    const wanted = [...new Set(cars.map((c) => c.model_id))];
    const { n } = await db.get('SELECT COUNT(*) AS n FROM models WHERE id = ANY(?::int[])', wanted);
    if (n !== wanted.length) throw new HttpError(400, 'Choose the car model again.');
  }
  return { data, cars };
}

/**
 * Items with the same part name for an overlapping car. `same` marks the ones that look
 * like this very item typed twice: same side, sold-as and quality, and nothing filled in
 * on both (front or rear, brand, made in, colour, part number) that differs.
 */
async function sameCarItems(db, data, cars, except = 0) {
  if (!data.universal && !cars.length) return [];
  const same = `i.side = ? AND i.unit = ? AND i.quality = ?
    AND (?::text = '' OR i.position = '' OR i.position = ?)
    AND (?::int IS NULL OR i.brand_id IS NULL OR i.brand_id = ?::int)
    AND (?::int IS NULL OR i.country_id IS NULL OR i.country_id = ?::int)
    AND (?::text = '' OR i.colour = '' OR lower(i.colour) = lower(?::text))
    AND (?::text = '' OR i.part_number = '' OR lower(i.part_number) = lower(?::text))`;
  const twice = (value) => [value, value];
  const fits = data.universal ? 'i.universal = 1' : `EXISTS (
    SELECT 1 FROM fitments f JOIN unnest(?::int[], ?::int[], ?::int[]) AS c(model_id, year_from, year_to) ON c.model_id = f.model_id
    WHERE f.item_id = i.id AND (f.year_from = 0 OR c.year_from = 0 OR (f.year_from <= c.year_to AND f.year_to >= c.year_from)))`;
  return db.all(
    `SELECT i.id, (${same}) AS same FROM items i
     WHERE i.hidden = 0 AND i.part_id = ? AND i.id <> ? AND ${fits}
     ORDER BY same DESC, i.side, i.id LIMIT 30`,
    data.side, data.unit, data.quality,
    ...twice(data.position), ...twice(data.brand_id), ...twice(data.country_id), ...twice(data.colour), ...twice(data.part_number),
    data.part_id, except,
    ...(data.universal ? [] : [cars.map((c) => c.model_id), cars.map((c) => c.year_from), cars.map((c) => c.year_to)]));
}

/** For the "already added" box of the form, while it is being filled. */
async function similar(db, params, user) {
  const data = {
    part_id: whole(params.get('part_id'), 'Part name', { min: 1, required: true }),
    brand_id: whole(params.get('brand_id'), 'Brand', { min: 1 }),
    country_id: whole(params.get('country_id'), 'Made in', { min: 1 }),
    side: choice(params.get('side') || '', 'Side', SIDES, ''),
    position: choice(params.get('position') || '', 'Position', POSITIONS, ''),
    unit: choice(params.get('unit') || 'piece', 'Sold as', UNITS),
    quality: choice(params.get('quality') || 'replacement', 'Quality', QUALITIES),
    part_number: text(params.get('part_number'), 'Part number', { max: 60 }),
    colour: text(params.get('colour'), 'Colour', { max: 40 }),
    universal: params.get('universal') === '1',
  };
  const cars = readCars(params.getAll('car').slice(0, 60).map((value) => {
    const [model_id, year_from, year_to] = value.split(':');
    return { model_id, year_from: Number(year_from) || '', year_to: Number(year_to) || '' }; // 0 means not given
  }));
  const found = await sameCarItems(db, data, cars, whole(params.get('except'), 'except', { min: 1 }) || 0);
  if (!found.length) return [];
  const rows = await db.all(`${SELECT} WHERE i.id = ANY(?::int[])`, found.map((f) => f.id));
  const byId = new Map((await views(db, rows, user)).map((item) => [item.id, item]));
  return found.map((f) => ({ ...byId.get(f.id), same: f.same }));
}

/** The answer that makes the form ask "open that item, or save anyway?". */
async function doubleError(db, id, user) {
  const { sku: code, part, side, position, qty, sell_price: price } = await get(db, id, user);
  return new HttpError(409, 'This item is already in your list.', { duplicate: { id, sku: code, part, side, position, qty, sell_price: price } });
}

async function writeCars(db, itemId, cars) {
  await db.run('DELETE FROM fitments WHERE item_id = ?', itemId);
  if (!cars.length) return;
  await db.run(
    `INSERT INTO fitments (item_id, model_id, year_from, year_to)
     SELECT ?::int, * FROM unnest(?::int[], ?::int[], ?::int[])`,
    itemId, cars.map((c) => c.model_id), cars.map((c) => c.year_from), cars.map((c) => c.year_to));
}

async function addMove(db, itemId, change, after, reason, note, userId, { orderId = null, price = null, cost = null } = {}) {
  await db.run('INSERT INTO stock_moves (item_id, change, qty_after, reason, note, user_id, created_at, order_id, price, cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    itemId, change, after, reason, note, userId, Date.now(), orderId, price, cost);
}

async function create(db, body, user) {
  const { data, cars } = await clean(db, body, { isNew: true, user });
  return db.tx(async (tx) => {
    // Two people saving the same new part at the same moment must not both get through.
    await tx.run('SELECT pg_advisory_xact_lock(1, ?::int)', data.part_id);
    if (!body.force) {
      const double = (await sameCarItems(tx, data, cars)).find((row) => row.same);
      if (double) throw await doubleError(tx, double.id, user);
    }
    const now = Date.now();
    const row = { ...data, buy_price: data.buy_price ?? null, created_by: user.id, created_at: now, updated_at: now };
    const keys = Object.keys(row);
    const { id } = await tx.get(
      `INSERT INTO items (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')}) RETURNING id`,
      ...keys.map((k) => row[k]));
    await writeCars(tx, id, cars);
    if (data.qty > 0) await addMove(tx, id, data.qty, data.qty, 'opening', '', user.id);
    await refreshSearch(tx, '?', id);
    return id;
  });
}

/** Changes everything except the quantity, which only changes through stock entries. */
async function update(db, id, body, user) {
  const { data, cars } = await clean(db, body, { isNew: false, user });
  await db.tx(async (tx) => {
    await tx.run('SELECT pg_advisory_xact_lock(1, ?::int)', data.part_id);
    const old = await tx.get('SELECT * FROM items WHERE id = ? FOR UPDATE', id);
    if (!old) throw new HttpError(404, 'That item was not found.');
    if (!body.force && !old.hidden) {
      // Ask only when this change makes a new double, not about one already saved on purpose.
      const oldCars = await tx.all('SELECT model_id, year_from, year_to FROM fitments WHERE item_id = ?', id);
      const before = new Set((await sameCarItems(tx, old, oldCars, id)).filter((row) => row.same).map((row) => row.id));
      const double = (await sameCarItems(tx, data, cars, id)).find((row) => row.same && !before.has(row.id));
      if (double) throw await doubleError(tx, double.id, user);
    }
    const row = { ...data, updated_at: Date.now() };
    const keys = Object.keys(row);
    await tx.run(`UPDATE items SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...keys.map((k) => row[k]), id);
    await writeCars(tx, id, cars);
    await refreshSearch(tx, '?', id);
  });
}

async function setHidden(db, id, hidden) {
  const { changes } = await db.run('UPDATE items SET hidden = ?, updated_at = ? WHERE id = ?', hidden ? 1 : 0, Date.now(), id);
  if (!changes) throw new HttpError(404, 'That item was not found.');
}

// ---------- stock ----------
async function moveStock(db, id, body, user) {
  const reason = choice(body.reason, 'What happened', ['sale', 'purchase', 'return', 'damage', 'correction']);
  const note = text(body.note, 'Note', { max: 200 });
  return db.tx(async (tx) => {
    // FOR UPDATE: two sales of one item at the same moment are counted one after the other.
    const item = await tx.get('SELECT qty, sell_price, buy_price FROM items WHERE id = ? FOR UPDATE', id);
    if (!item) throw new HttpError(404, 'That item was not found.');
    let change;
    if (reason === 'correction') {
      change = whole(body.counted, 'Number you counted', { max: 1000000, required: true }) - item.qty;
      if (!change) throw new HttpError(400, 'The count is the same as before, so nothing changed.');
    } else {
      const quantity = whole(body.quantity, 'Quantity', { min: 1, max: 1000000, required: true });
      change = reason === 'sale' || reason === 'damage' ? -quantity : quantity;
    }
    const after = item.qty + change;
    if (after < 0) throw new HttpError(400, `Only ${item.qty} in stock, so you cannot remove more than that.`);
    await tx.run('UPDATE items SET qty = ?, updated_at = ? WHERE id = ?', after, Date.now(), id);
    const money = reason === 'sale' || reason === 'return' ? { price: item.sell_price, cost: item.buy_price } : {};
    await addMove(tx, id, change, after, reason, note, user.id, money);
    return after;
  });
}

async function moves(db, itemId, limit = 50) {
  const rows = await db.all(
    `SELECT m.id, m.item_id, m.order_id, m.change, m.qty_after, m.reason, m.note, m.created_at, u.name AS user_name,
            p.name AS part, i.side, i.position
     FROM stock_moves m JOIN items i ON i.id = m.item_id JOIN part_names p ON p.id = i.part_id
     LEFT JOIN users u ON u.id = m.user_id
     ${itemId ? 'WHERE m.item_id = ?' : ''} ORDER BY m.id DESC LIMIT ?`,
    ...(itemId ? [itemId, limit] : [limit]));
  const cars = await carsFor(db, [...new Set(rows.map((r) => r.item_id))]);
  return rows.map((r) => ({ ...r, sku: sku(r.item_id), fitments: cars.get(r.item_id) }));
}

// ---------- dashboard ----------
async function dashboard(db, since, user) {
  const day = 86400000;
  const [totals, sold, low, recent] = await Promise.all([
    db.get(
      `SELECT COUNT(*) AS items, COALESCE(SUM(qty), 0) AS pieces, COALESCE(SUM(qty::bigint * sell_price), 0) AS value,
              COUNT(*) FILTER (WHERE min_qty > 0 AND qty <= min_qty) AS low, COUNT(*) FILTER (WHERE qty = 0) AS out,
              COUNT(*) FILTER (WHERE created_at >= ?) AS added_today
       FROM items WHERE hidden = 0`, since),
    db.get(
      `SELECT COALESCE(SUM(CASE WHEN m.created_at >= ? THEN -m.change ELSE 0 END), 0) AS sold_today,
              COALESCE(SUM(CASE WHEN m.created_at < ? THEN -m.change ELSE 0 END), 0) AS sold_yesterday
       FROM stock_moves m WHERE m.reason IN ('sale', 'return') AND m.created_at >= ?`, since, since, since - day),
    db.all(`${SELECT} WHERE i.hidden = 0 AND i.min_qty > 0 AND i.qty <= i.min_qty ORDER BY i.qty, i.id DESC LIMIT 8`),
    db.all(`${SELECT} WHERE i.hidden = 0 ORDER BY i.id DESC LIMIT 8`),
  ]);
  return { ...totals, ...sold, low_list: await views(db, low, user), recent: await views(db, recent, user) };
}

module.exports = {
  list, get, similar, create, update, setHidden, moveStock, moves, dashboard,
  SELECT, views, carsFor, readCars, clean, sameCarItems, addMove,
};
