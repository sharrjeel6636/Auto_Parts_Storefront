// Adding many items from an Excel or CSV list. The browser reads the file and sends the rows
// in small groups, first as a trial that saves nothing, then for real.
'use strict';

const { HttpError, text } = require('./util');
const lists = require('./lists');
const items = require('./items');

const MAX_ROWS = 50;
const clean = (value) => (value === null || value === undefined ? '' : String(value)).replace(/\s+/g, ' ').trim();

const WORDS = {
  side: { '': '', none: '', '-': '', no: '', 'no side': '', left: 'left', l: 'left', lh: 'left', right: 'right', r: 'right', rh: 'right', center: 'center', centre: 'center', middle: 'center', c: 'center' },
  position: { '': '', none: '', '-': '', front: 'front', f: 'front', rear: 'rear', back: 'rear', r: 'rear' },
  unit: { '': 'piece', piece: 'piece', pc: 'piece', pcs: 'piece', single: 'piece', pair: 'pair', set: 'set' },
  quality: { '': 'replacement', genuine: 'genuine', original: 'genuine', replacement: 'replacement', copy: 'replacement', used: 'used', kabli: 'used' },
};
const LABEL = { side: 'Side', position: 'Front/Rear', unit: 'Sold as', quality: 'Quality' };
function pick(kind, value) {
  const found = WORDS[kind][clean(value).toLowerCase()];
  if (found === undefined) throw new HttpError(400, `${LABEL[kind]}: “${clean(value)}” is not known.`);
  return found;
}

/** "Rs. 6,500/-" and "6500.00" are both 6500. */
function amount(value) {
  const plain = clean(value).replace(/^(rs|pkr)\.?\s*/i, '').replace(/\/-$/, '').replace(/,/g, '').replace(/\.0+$/, '');
  return plain;
}

/** "Toyota Corolla 2014-2017; Honda Civic": company, model and years. */
function readCar(value, companies) {
  const years = /^(.*?)[\s(]+((?:19|20)\d{2})(?:\s*(?:-|–|to)\s*((?:19|20)\d{2}))?\)?$/i.exec(value);
  const car = clean(years ? years[1] : value);
  const lower = car.toLowerCase();
  const known = companies.filter((c) => lower === c.toLowerCase() || lower.startsWith(`${c.toLowerCase()} `)).sort((a, b) => b.length - a.length)[0];
  const company = known ? car.slice(0, known.length) : car.split(' ')[0];
  const model = car.slice(company.length).trim();
  if (!company || !model) throw new HttpError(400, `Cars: write company and model, like “Toyota Corolla 2014-2017” (found “${value}”).`);
  return { company, model, year_from: years?.[2] || '', year_to: years?.[3] || years?.[2] || '' };
}

async function readRow(tx, row, fresh) {
  const entry = async (key, value, extra = {}) => {
    const { entry: found, existed } = await lists.add(tx, key, { name: value, ...extra });
    if (!existed) fresh.push({ list: key, name: found.name });
    return found.id;
  };
  const need = (key, label) => { const v = clean(row[key]); if (!v) throw new HttpError(400, `${label} is empty.`); return v; };
  const category = need('category', 'Category');
  const part = need('part', 'Part name');
  const carsText = need('cars', 'Cars');
  const body = {
    side: pick('side', row.side), position: pick('position', row.position), unit: pick('unit', row.unit), quality: pick('quality', row.quality),
    part_number: clean(row.part_number), colour: clean(row.colour), shelf: clean(row.shelf), notes: text(clean(row.notes), 'Notes', { max: 1000 }),
    buy_price: amount(row.buy_price), sell_price: amount(row.sell_price), wholesale_price: amount(row.wholesale_price),
    qty: amount(row.qty) || '0', min_qty: amount(row.min_qty),
    universal: /^(all|all cars|universal|any)$/i.test(carsText), fitments: [],
  };
  if (!body.universal) {
    const companies = (await tx.all('SELECT name::text AS name FROM companies')).map((c) => c.name);
    for (const value of carsText.split(/[;\n]/).map(clean).filter(Boolean)) {
      const car = readCar(value, companies);
      const companyId = await entry('companies', car.company);
      body.fitments.push({ model_id: await entry('models', car.model, { parent_id: companyId }), year_from: car.year_from, year_to: car.year_to });
    }
  }
  const categoryId = await entry('categories', category);
  body.part_id = await entry('partNames', part, { parent_id: categoryId });
  if (clean(row.brand)) body.brand_id = await entry('brands', clean(row.brand));
  if (clean(row.country)) body.country_id = await entry('countries', clean(row.country));
  return body;
}

/** Returns one answer per row: added, double or error. With trial, nothing is saved. */
async function run(db, body, user) {
  const { rows, trial } = body;
  if (!Array.isArray(rows) || !rows.length) throw new HttpError(400, 'The list is empty.');
  if (rows.length > MAX_ROWS) throw new HttpError(400, `Send ${MAX_ROWS} rows at a time.`);
  const results = [];
  const names = [];
  const stop = new Error('trial over');
  try {
    await db.tx(async (tx) => {
      await tx.run('SELECT pg_advisory_xact_lock(3, 0)'); // one list at a time
      for (const row of rows) {
        const fresh = [];
        try {
          await tx.tx(async (part) => {
            const data = await readRow(part, row && typeof row === 'object' ? row : {}, fresh);
            if (trial) {
              // Checked like a real one, but not written: writing would use up item numbers.
              const { data: ready, cars } = await items.clean(part, data, { isNew: true, user });
              const double = (await items.sameCarItems(part, ready, cars)).find((r) => r.same);
              if (double) throw new HttpError(409, 'double', { duplicate: { id: double.id } });
            } else await items.create(part, data, user);
          });
          names.push(...fresh);
          results.push({ status: 'added' });
        } catch (err) {
          if (!(err instanceof HttpError)) throw err;
          results.push(err.extra.duplicate ? { status: 'double', item_id: err.extra.duplicate.id } : { status: 'error', error: err.message });
        }
      }
      if (trial) throw stop;
    });
  } catch (err) {
    if (err !== stop) throw err;
  }
  return { results, names };
}

module.exports = { run, MAX_ROWS };
