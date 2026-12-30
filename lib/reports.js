// Sales reports, and which parts are still missing for a car.
// "Sold" is always sales minus returns. Days follow the clock in Pakistan.
'use strict';

const { HttpError, whole } = require('./util');
const { carsFor } = require('./items');

const DAY = 86400000;
const ZONE = "'Asia/Karachi'";
const dayOf = (column) => `to_char(to_timestamp(${column} / 1000.0) AT TIME ZONE ${ZONE}, 'YYYY-MM-DD')`;
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
const startOf = (day) => Date.parse(`${day}T00:00:00+05:00`);
const shift = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

const SOLD = `FROM stock_moves m JOIN items i ON i.id = m.item_id
  WHERE m.reason IN ('sale', 'return') AND m.created_at >= ? AND m.created_at < ?`;
const PRICE = 'COALESCE(m.price, i.sell_price)'; // older entries have no price of their own
const COST = 'COALESCE(m.cost, i.buy_price)';
const PIECES = 'COALESCE(SUM(-m.change), 0)';
const MONEY = `COALESCE(SUM(-m.change::bigint * ${PRICE}), 0)`;

function readDay(value, label) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '') || Number.isNaN(startOf(value))) throw new HttpError(400, `${label}: choose a date.`);
  return value;
}

/** Sales per day: pieces and money, discounts taken off. Days without sales are filled in. */
async function perDay(db, from, to) {
  const range = [startOf(from), startOf(shift(to, 1))];
  const rows = await db.all(`SELECT ${dayOf('m.created_at')} AS day, ${PIECES} AS pieces, ${MONEY} AS money ${SOLD} GROUP BY 1`, ...range);
  const discounts = await db.all(`SELECT ${dayOf('taken_at')} AS day, SUM(discount) AS discount FROM orders
    WHERE stock_taken = 1 AND discount > 0 AND taken_at >= ? AND taken_at < ? GROUP BY 1`, ...range);
  const sold = new Map(rows.map((r) => [r.day, r]));
  const off = new Map(discounts.map((r) => [r.day, r.discount]));
  const days = [];
  for (let day = from; day <= to; day = shift(day, 1)) {
    days.push({ day, pieces: sold.get(day)?.pieces || 0, money: (sold.get(day)?.money || 0) - (off.get(day) || 0) });
  }
  return days;
}

/** Tomorrow, from past sales: the same weekday of the last 4 weeks, or the average day when there is less. */
async function forecast(db) {
  const now = today();
  const first = await db.get("SELECT MIN(created_at) AS at FROM stock_moves WHERE reason = 'sale'");
  if (!first.at) return { ready: false, days: 0 };
  const past = (await perDay(db, shift(now, -28), shift(now, -1))).filter((d) => startOf(d.day) + DAY > first.at);
  if (past.length < 7) return { ready: false, days: past.length };
  const weekday = new Date(`${shift(now, 1)}T00:00:00Z`).getUTCDay();
  const used = past.length === 28 ? past.filter((d) => new Date(`${d.day}T00:00:00Z`).getUTCDay() === weekday) : past;
  const average = (key) => Math.max(0, Math.round(used.reduce((sum, d) => sum + d[key], 0) / used.length));
  return { ready: true, pieces: average('pieces'), money: average('money'), from: past.length === 28 ? 'the same weekday in the last 4 weeks' : `the last ${past.length} days` };
}

async function sales(db, params, user) {
  const from = readDay(params.get('from'), 'From');
  const to = readDay(params.get('to'), 'To');
  if (from > to) throw new HttpError(400, '“From” must not be after “To”.');
  if (startOf(to) - startOf(from) > 370 * DAY) throw new HttpError(400, 'Choose one year at most.');
  const range = [startOf(from), startOf(shift(to, 1))];
  const [days, bills, cost, parts, categories, next] = await Promise.all([
    perDay(db, from, to),
    db.get("SELECT COUNT(*) FILTER (WHERE kind = 'counter') AS counter, COUNT(*) FILTER (WHERE kind = 'website') AS website, COALESCE(SUM(discount), 0) AS discount FROM orders WHERE stock_taken = 1 AND taken_at >= ? AND taken_at < ?", ...range),
    db.get(`SELECT COALESCE(SUM(-m.change::bigint * (${PRICE} - ${COST})) FILTER (WHERE ${COST} IS NOT NULL), 0) AS profit,
              COALESCE(SUM(-m.change) FILTER (WHERE ${COST} IS NOT NULL), 0) AS known ${SOLD}`, ...range),
    db.all(`SELECT s.*, p.name AS part, i.side, i.position, i.universal, i.qty, b.name AS brand FROM (
              SELECT m.item_id AS id, ${PIECES} AS pieces, ${MONEY} AS money ${SOLD} GROUP BY m.item_id
            ) s JOIN items i ON i.id = s.id JOIN part_names p ON p.id = i.part_id LEFT JOIN brands b ON b.id = i.brand_id
            WHERE s.pieces > 0 ORDER BY s.pieces DESC, s.money DESC, s.id LIMIT 15`, ...range),
    db.all(`SELECT c.name, ${PIECES} AS pieces, ${MONEY} AS money
            FROM stock_moves m JOIN items i ON i.id = m.item_id JOIN part_names p ON p.id = i.part_id JOIN categories c ON c.id = p.category_id
            WHERE m.reason IN ('sale', 'return') AND m.created_at >= ? AND m.created_at < ?
            GROUP BY c.name HAVING SUM(-m.change) <> 0 ORDER BY money DESC`, ...range),
    forecast(db),
  ]);
  const cars = await carsFor(db, parts.map((p) => p.id));
  const total = (key) => days.reduce((sum, d) => sum + d[key], 0);
  const out = {
    from, to, days, pieces: total('pieces'), money: total('money'), bills, categories, forecast: next,
    parts: parts.map((p) => ({ ...p, universal: !!p.universal, fitments: cars.get(p.id) })),
  };
  // Only the owner sees anything that comes from buying prices.
  if (user.role === 'owner') Object.assign(out, { profit: cost.profit - bills.discount, profit_pieces: cost.known });
  return out;
}

/** Without a model: how far each car is. With one: every part name and which sides are there. */
async function missing(db, params) {
  const modelId = whole(params.get('model'), 'Model', { min: 1, max: 2147483647 });
  const { n: total } = await db.get('SELECT COUNT(*) AS n FROM part_names p JOIN categories c ON c.id = p.category_id WHERE p.hidden = 0 AND c.hidden = 0');
  if (!modelId) {
    const cars = await db.all(
      `SELECT m.id, m.name AS model, mk.name AS company,
         (SELECT COUNT(DISTINCT i.part_id) FROM items i JOIN part_names p ON p.id = i.part_id JOIN categories c ON c.id = p.category_id
            WHERE i.hidden = 0 AND p.hidden = 0 AND c.hidden = 0
              AND (i.universal = 1 OR EXISTS (SELECT 1 FROM fitments f WHERE f.item_id = i.id AND f.model_id = m.id))) AS added
       FROM models m JOIN companies mk ON mk.id = m.company_id WHERE m.hidden = 0 AND mk.hidden = 0 ORDER BY mk.name, m.name`);
    return { total, cars };
  }
  const car = await db.get('SELECT m.id, m.name AS model, m.company_id, mk.name AS company FROM models m JOIN companies mk ON mk.id = m.company_id WHERE m.id = ?', modelId);
  if (!car) throw new HttpError(404, 'That car was not found.');
  const year = whole(params.get('year'), 'Year', { min: 1950, max: 2100 }) || 0;
  const parts = await db.all(
    `SELECT p.id, p.name, p.category_id, c.name AS category FROM part_names p JOIN categories c ON c.id = p.category_id
     WHERE p.hidden = 0 AND c.hidden = 0 ORDER BY c.name, p.name`);
  const have = await db.all(
    `SELECT i.part_id, i.side, COUNT(*) AS items, SUM(i.qty) AS qty FROM items i
     WHERE i.hidden = 0 AND (i.universal = 1 OR EXISTS (SELECT 1 FROM fitments f WHERE f.item_id = i.id AND f.model_id = ?
       AND (?::int = 0 OR f.year_from = 0 OR (f.year_from <= ?::int AND f.year_to >= ?::int))))
     GROUP BY i.part_id, i.side ORDER BY i.side`, modelId, year, year, year);
  const byPart = new Map();
  for (const { part_id: id, ...row } of have) byPart.set(id, [...(byPart.get(id) || []), row]);
  return {
    total, car, year,
    parts: parts.map((p) => {
      const sides = byPart.get(p.id) || [];
      const has = (side) => sides.some((s) => s.side === side);
      // A left without a right (or the other way round) is nearly always one that was forgotten.
      const lacks = has('left') && !has('right') ? 'right' : has('right') && !has('left') ? 'left' : null;
      return { ...p, sides, lacks };
    }),
  };
}

module.exports = { sales, forecast, missing, perDay, today };
