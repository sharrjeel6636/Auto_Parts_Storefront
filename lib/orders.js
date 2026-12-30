// Website orders and counter bills. An order takes its pieces out of the stock when it is
// confirmed (a bill at once), and puts them back when it is cancelled.
'use strict';

const crypto = require('node:crypto');
const { HttpError, text, whole, choice } = require('./util');
const items = require('./items');

const code = (id) => `B-${String(id).padStart(5, '0')}`;
const MAX_LINES = 50;

// From each status, where an order may go next.
const NEXT = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['sent', 'delivered', 'cancelled'],
  sent: ['delivered', 'cancelled'],
  delivered: ['cancelled'],
  cancelled: [],
};

const word = (w) => (w ? w[0].toUpperCase() + w.slice(1) : '');
function describe(item) {
  const extra = [item.side, item.position].filter(Boolean).map(word);
  const cars = item.universal ? 'All cars'
    : item.fitments.slice(0, 3).map((f) => `${f.company} ${f.model}${f.year_from ? ` ${f.year_from === f.year_to ? f.year_from : `${f.year_from}-${f.year_to}`}` : ''}`).join(', ');
  return {
    title: extra.length ? `${item.part} (${extra.join(', ')})` : item.part,
    detail: [cars, item.brand, item.country, item.unit !== 'piece' && word(item.unit)].filter(Boolean).join(' · '),
  };
}

/** Pakistani mobile or landline, as digits starting with 92. */
function phone(value, required) {
  const typed = text(value, 'Phone number', { max: 25, required });
  if (!typed) return '';
  let digits = typed.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = `92${digits.slice(1)}`;
  else if (digits.length === 10 && digits.startsWith('3')) digits = `92${digits}`;
  if (!/^92\d{9,10}$/.test(digits)) throw new HttpError(400, 'Phone number: write it like 0300 1234567.');
  return digits;
}

/** The lines as sent: checked, the same item twice becomes one line. */
function readLines(list, { withPrice }) {
  if (!Array.isArray(list) || !list.length) throw new HttpError(400, 'Add at least one item.');
  if (list.length > MAX_LINES) throw new HttpError(400, `${MAX_LINES} different items at most.`);
  const lines = new Map();
  for (const line of list) {
    const id = whole(line?.item_id, 'Item', { min: 1, max: 2147483647, required: true });
    const qty = whole(line.qty, 'Quantity', { min: 1, max: 100000, required: true });
    const price = withPrice ? whole(line.price, 'Price') : null;
    const same = lines.get(id);
    if (same) same.qty += qty;
    else lines.set(id, { item_id: id, qty, price });
  }
  return [...lines.values()].sort((a, b) => a.item_id - b.item_id); // always the same order, so two orders never block each other
}

async function insert(tx, order, lines) {
  const now = Date.now();
  const row = { ...order, token: crypto.randomBytes(12).toString('hex'), created_at: now, updated_at: now };
  const keys = Object.keys(row);
  const made = await tx.get(`INSERT INTO orders (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')}) RETURNING *`, ...keys.map((k) => row[k]));
  await tx.run(
    `INSERT INTO order_lines (order_id, item_id, title, detail, price, qty)
     SELECT ?::int, * FROM unnest(?::int[], ?::text[], ?::text[], ?::int[], ?::int[])`,
    made.id, ...['item_id', 'title', 'detail', 'price', 'qty'].map((k) => lines.map((l) => l[k])));
  return made;
}

/** Fills in name, cars and price. The price comes from the database unless the shop changed it on a bill. */
async function fill(tx, lines) {
  const rows = await tx.all(`${items.SELECT} WHERE i.hidden = 0 AND i.id = ANY(?::int[])`, lines.map((l) => l.item_id));
  const cars = await items.carsFor(tx, rows.map((r) => r.id));
  const byId = new Map(rows.map((r) => [r.id, { ...r, fitments: cars.get(r.id) }]));
  return lines.map((line) => {
    const item = byId.get(line.item_id);
    if (!item) throw new HttpError(409, 'One of the items is no longer for sale. Remove it and try again.', { gone: line.item_id });
    return { ...line, ...describe(item), price: line.price ?? item.sell_price, stock: item.qty };
  });
}

const add = (lines) => lines.reduce((sum, l) => sum + l.price * l.qty, 0);

/** A customer's order from the website. Stock is only taken when the shop confirms it. */
async function fromWebsite(db, body, { delivery }) {
  const customer = text(body.name, 'Your name', { max: 60, required: true });
  const number = phone(body.phone, true);
  const city = text(body.city, 'City', { max: 60, required: true });
  const address = text(body.address, 'Address', { max: 300, required: true });
  const note = text(body.note, 'Note', { max: 300 });
  const wanted = readLines(body.lines, { withPrice: false });
  return db.tx(async (tx) => {
    const lines = await fill(tx, wanted);
    const short = lines.find((l) => l.qty > l.stock);
    if (short) {
      throw new HttpError(409, short.stock ? `Only ${short.stock} of “${short.title}” left.` : `“${short.title}” is out of stock now.`, { short: short.item_id, left: short.stock });
    }
    const subtotal = add(lines);
    if (body.expected !== undefined && Number(body.expected) !== subtotal) {
      throw new HttpError(409, 'A price has changed. Check your cart and send the order again.', { changed: true });
    }
    return insert(tx, { kind: 'website', status: 'new', customer, phone: number, city, address, note, subtotal, delivery, total: subtotal + delivery }, lines);
  });
}

async function takeStock(tx, order, lines, user) {
  for (const line of lines) {
    const item = await tx.get('SELECT qty, buy_price FROM items WHERE id = ? FOR UPDATE', line.item_id);
    if (item.qty < line.qty) throw new HttpError(409, `Only ${item.qty} of “${line.title}” in stock.`);
    const after = item.qty - line.qty;
    await tx.run('UPDATE items SET qty = ?, updated_at = ? WHERE id = ?', after, Date.now(), line.item_id);
    await items.addMove(tx, line.item_id, -line.qty, after, 'sale', code(order.id), user.id, { orderId: order.id, price: line.price, cost: item.buy_price });
  }
}

async function giveBack(tx, order, lines, user) {
  for (const line of lines) {
    const { qty } = await tx.get('SELECT qty FROM items WHERE id = ? FOR UPDATE', line.item_id);
    const sold = await tx.get("SELECT cost FROM stock_moves WHERE order_id = ? AND item_id = ? AND reason = 'sale' ORDER BY id DESC LIMIT 1", order.id, line.item_id);
    await tx.run('UPDATE items SET qty = ?, updated_at = ? WHERE id = ?', qty + line.qty, Date.now(), line.item_id);
    await items.addMove(tx, line.item_id, line.qty, qty + line.qty, 'return', `${code(order.id)} cancelled`, user.id, { orderId: order.id, price: line.price, cost: sold?.cost ?? null });
  }
}

const linesOf = (db, id) => db.all('SELECT * FROM order_lines WHERE order_id = ? ORDER BY item_id', id);

/** A bill made in the shop: sold and paid at once. */
async function bill(db, body, user) {
  const wanted = readLines(body.lines, { withPrice: true });
  const row = {
    kind: 'counter', status: 'delivered', customer: text(body.customer, 'Customer name', { max: 60 }), phone: phone(body.phone, false),
    note: text(body.note, 'Note', { max: 300 }), discount: whole(body.discount, 'Discount') || 0, created_by: user.id,
  };
  const id = await db.tx(async (tx) => {
    const lines = await fill(tx, wanted);
    row.subtotal = add(lines);
    if (row.discount > row.subtotal) throw new HttpError(400, 'The discount is more than the bill.');
    row.total = row.subtotal - row.discount;
    const order = await insert(tx, { ...row, stock_taken: 1, taken_at: Date.now() }, lines);
    await takeStock(tx, order, lines, user);
    return order.id;
  });
  return get(db, id);
}

async function setStatus(db, id, body, user) {
  await db.tx(async (tx) => {
    const order = await tx.get('SELECT * FROM orders WHERE id = ? FOR UPDATE', id);
    if (!order) throw new HttpError(404, 'That order was not found.');
    const status = choice(body.status, 'Status', Object.keys(NEXT));
    if (!NEXT[order.status].includes(status)) throw new HttpError(409, `This order is already ${order.status}. Reload the page.`);
    const lines = await linesOf(tx, id);
    let { stock_taken: taken, taken_at: takenAt } = order;
    if (status === 'cancelled') {
      if (taken) await giveBack(tx, order, lines, user);
      taken = 0;
    } else if (!taken) {
      await takeStock(tx, order, lines, user);
      taken = 1;
      takenAt = Date.now();
    }
    await tx.run('UPDATE orders SET status = ?, stock_taken = ?, taken_at = ?, updated_at = ? WHERE id = ?', status, taken, takenAt, Date.now(), id);
  });
  return get(db, id);
}

const view = ({ token: _t, stock_taken: _s, taken_at: _a, created_by: _c, ...order }) => ({ ...order, code: code(order.id) });

async function get(db, id) {
  const order = await db.get('SELECT o.*, u.name AS made_by FROM orders o LEFT JOIN users u ON u.id = o.created_by WHERE o.id = ?', id);
  if (!order) throw new HttpError(404, 'That order was not found.');
  const lines = (await linesOf(db, id)).map(({ order_id: _o, ...line }) => line);
  return { ...view(order), next: NEXT[order.status], lines };
}

async function list(db, params) {
  const where = ['TRUE'];
  const args = [];
  const status = params.get('status');
  if (status) { where.push('o.status = ?'); args.push(choice(status, 'Status', Object.keys(NEXT))); }
  const kind = params.get('kind');
  if (kind) { where.push('o.kind = ?'); args.push(choice(kind, 'Kind', ['website', 'counter'])); }
  const q = String(params.get('q') || '').trim().slice(0, 60);
  if (q) {
    const like = (value) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;
    const digits = q.replace(/\D/g, '').replace(/^0+/, '');
    where.push("(o.customer ILIKE ? ESCAPE '\\' OR o.city ILIKE ? ESCAPE '\\' OR (?::text <> '' AND (o.phone LIKE ? OR o.id::text = ?)))");
    args.push(like(q), like(q), digits, `%${digits}%`, digits);
  }
  const per = 30;
  const { n: total } = await db.get(`SELECT COUNT(*) AS n FROM orders o WHERE ${where.join(' AND ')}`, ...args);
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, whole(params.get('page'), 'page', { min: 1 }) || 1);
  const rows = await db.all(
    `SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_lines l WHERE l.order_id = o.id) AS pieces
     FROM orders o WHERE ${where.join(' AND ')} ORDER BY o.id DESC LIMIT ? OFFSET ?`, ...args, per, (page - 1) * per);
  return { orders: rows.map(view), total, page, pages, per, waiting: await waiting(db) };
}

const waiting = async (db) => (await db.get("SELECT COUNT(*) AS n FROM orders WHERE status = 'new'")).n;

/** What the customer sees with his own link: no address or phone. */
async function forCustomer(db, token) {
  const order = await db.get('SELECT * FROM orders WHERE token = ?', token);
  if (!order) throw new HttpError(404, 'That order was not found.');
  const { status, subtotal, discount, delivery, total, created_at } = order;
  return {
    code: code(order.id), status, subtotal, discount, delivery, total, created_at,
    lines: (await linesOf(db, order.id)).map(({ title, detail, price, qty }) => ({ title, detail, price, qty })),
  };
}

module.exports = { fromWebsite, bill, setStatus, get, list, waiting, forCustomer, phone, code };
