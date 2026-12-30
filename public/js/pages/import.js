// Add many items at once from an Excel or CSV list: check first, then save.
import { h, api, toast, number } from '../ui.js';
import { readSheet } from '../spreadsheet.js';

const BATCH = 50;
// Heading in the file -> field. Capital letters, spaces and signs do not matter.
const HEADINGS = {
  category: ['category'], part: ['partname', 'part', 'item', 'itemname', 'name'], cars: ['cars', 'car', 'vehicle', 'model', 'carmodel'], side: ['side'],
  position: ['frontrear', 'position'], unit: ['soldas', 'unit'], brand: ['brand', 'company'], country: ['madein', 'country', 'origin'], quality: ['quality'],
  part_number: ['partnumber', 'partno', 'number'], colour: ['colour', 'color'], buy_price: ['buyingprice', 'cost', 'costprice', 'purchaseprice'],
  sell_price: ['sellingprice', 'price', 'saleprice', 'rate', 'retailprice'], wholesale_price: ['wholesaleprice', 'wholesale'], qty: ['quantity', 'qty', 'stock'],
  min_qty: ['warnmebelow', 'minqty', 'minimum'], shelf: ['shelf', 'shelfnumber', 'rack'], notes: ['notes', 'note', 'remarks'],
};
const NAMES = { categories: 'categories', partNames: 'part names', companies: 'car companies', models: 'models', brands: 'brands', countries: 'countries' };
const EXAMPLE = [['Category', 'Part name', 'Cars', 'Side', 'Brand', 'Made in', 'Selling price', 'Quantity'],
  ['Body', 'Backlight', 'Toyota Corolla 2014-2017', 'Left', 'Depo', 'Taiwan', '6500', '4'], ['Engine', 'Oil filter', 'Honda Civic; Honda City', '', '', 'Japan', '1150', '20'], ['Wiper', 'Wiper blade', 'All cars', '', '', 'China', '800', '35']];

export async function importPage({ user }) {
  const out = h('div', { class: 'stack' });
  let busy = false;
  let rows = [];

  const input = h('input', { type: 'file', accept: '.xlsx,.csv,.xls', hidden: true, onchange: async (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) await check(file); } });

  async function send(trial, list, heading) {
    const bar = h('progress', { max: list.length, value: 0 });
    const text = h('p', null, `${heading} 0 of ${number(list.length)}`);
    out.replaceChildren(h('section', { class: 'card' }, text, bar, h('p', { class: 'small muted' }, 'Keep this page open.')));
    const results = [];
    const names = new Map();
    for (let i = 0; i < list.length; i += BATCH) {
      const part = list.slice(i, i + BATCH);
      const answer = await api('POST', '/api/import', { trial, rows: part.map((r) => r.data) });
      answer.results.forEach((r, n) => results.push({ ...r, row: part[n] }));
      for (const n of answer.names) names.set(`${n.list}:${n.name.toLowerCase()}`, n);
      bar.value = i + part.length;
      text.textContent = `${heading} ${number(i + part.length)} of ${number(list.length)}`;
    }
    return { results, names: [...names.values()] };
  }

  const count = (results, status) => results.filter((r) => r.status === status).length;
  const problemTable = (results) => {
    const bad = results.filter((r) => r.status !== 'added');
    if (!bad.length) return '';
    return h('section', { class: 'card' }, h('h2', null, 'Rows that will not be added'),
      h('div', { class: 'list-body' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Row'), h('th', null, 'Part'), h('th', null, 'Why'))),
        h('tbody', null, bad.slice(0, 200).map((r) => h('tr', null, h('td', null, number(r.row.line)), h('td', null, [r.row.data.part, r.row.data.cars, r.row.data.side].filter(Boolean).join(', ')),
          h('td', null, r.status === 'double' ? ['Already in your list. ', h('a', { href: `#/item/${r.item_id}`, target: '_blank' }, 'Open')] : r.error)))))),
      bad.length > 200 ? h('p', { class: 'small muted' }, `and ${number(bad.length - 200)} more`) : null);
  };
  const failed = (err) => out.replaceChildren(h('p', { class: 'error-box' }, err.message));

  async function check(file) {
    if (busy) return;
    busy = true;
    try {
      const sheet = await readSheet(file);
      const plain = (v) => String(v).toLowerCase().replace(/[^a-z]/g, '');
      const at = sheet.findIndex((r) => r.some((v) => HEADINGS.part.includes(plain(v))) && r.some((v) => HEADINGS.sell_price.includes(plain(v))));
      if (at < 0) throw new Error('The headings were not found. The first row needs at least: Category, Part name, Cars, Selling price.');
      const columns = {};
      sheet[at].forEach((v, i) => { for (const [key, words] of Object.entries(HEADINGS)) if (words.includes(plain(v)) && columns[key] === undefined) columns[key] = i; });
      const lost = [['category', 'Category'], ['cars', 'Cars']].filter(([key]) => columns[key] === undefined).map(([, text]) => text);
      if (lost.length) throw new Error(`These columns are missing: ${lost.join(', ')}.`);
      rows = sheet.slice(at + 1).map((r, i) => ({ line: at + 2 + i, data: Object.fromEntries(Object.entries(columns).map(([key, c]) => [key, String(r[c] ?? '').replace(/^'(?=[=+\-@])/, '')])) }));
      if (!rows.length) throw new Error('There are no rows under the headings.');
      if (rows.length > 10000) throw new Error('10,000 rows at most in one file. Split the list and add the parts one by one.');
      const { results, names } = await send(true, rows, 'Checking');
      const good = results.filter((r) => r.status === 'added').map((r) => r.row);
      const groups = Object.entries(NAMES).map(([key, text]) => [text, names.filter((n) => n.list === key).map((n) => n.name)]).filter(([, list]) => list.length);
      out.replaceChildren(
        h('section', { class: 'card' }, h('h2', null, `Checked: ${file.name}`),
          h('p', null, h('span', { class: 'badge good' }, `${number(good.length)} ready to add`), ' ', h('span', { class: 'badge warn' }, `${number(count(results, 'double'))} already in your list`), ' ', h('span', { class: 'badge bad' }, `${number(count(results, 'error'))} with a mistake`)),
          groups.length ? h('div', { class: 'notice' }, h('strong', null, 'New names that will be added to your lists. Check the spelling:'), groups.map(([text, list]) => h('p', { class: 'small' }, `${text}: ${list.slice(0, 40).join(', ')}${list.length > 40 ? ` and ${number(list.length - 40)} more` : ''}`))) : null,
          user.role !== 'owner' && columns.buy_price !== undefined ? h('p', { class: 'small muted' }, 'Buying prices in the file are not saved, because only the owner can enter them.') : null,
          h('div', { class: 'actions' }, good.length ? h('button', { type: 'button', class: 'btn', onclick: () => save(good) }, `Add ${number(good.length)} items`) : null, h('button', { type: 'button', class: 'btn quiet', onclick: () => input.click() }, 'Choose another file'))),
        problemTable(results));
    } catch (err) {
      failed(err);
    } finally {
      busy = false;
    }
  }

  async function save(good) {
    if (busy) return;
    busy = true;
    try {
      const { results } = await send(false, good, 'Adding');
      toast(`${number(count(results, 'added'))} items added.`);
      out.replaceChildren(h('section', { class: 'card' }, h('h2', null, `${number(count(results, 'added'))} items added`),
        h('p', null, 'Now add their photos: open an item and press “Take photo”.'), h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/items' }, 'See all items'))), problemTable(results));
    } catch (err) {
      failed(new Error(`${err.message} Some items may be saved already. Choose the same file again: saved items are skipped.`));
    } finally {
      busy = false;
    }
  }

  return {
    dirty: () => busy,
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'Add from Excel'), h('p', { class: 'muted' }, 'For a list you already have. Nothing is saved until you have seen the check.'))),
      h('section', { class: 'card' },
        h('p', null, 'The first row must have headings like these. Other columns are optional.'),
        h('div', { class: 'table-wrap' }, h('table', { class: 'small' }, h('thead', null, h('tr', null, EXAMPLE[0].map((t) => h('th', null, t)))), h('tbody', null, EXAMPLE.slice(1).map((r) => h('tr', null, r.map((t) => h('td', null, t))))))),
        h('p', { class: 'small muted' }, 'Several cars: put “;” between them. A part for every car: write “All cars”. Left and right are two rows.'),
        input, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => input.click() }, 'Choose Excel or CSV file'), h('a', { class: 'btn outline', href: '/items-template.csv', download: 'items-template.csv' }, 'Download empty list'))),
      out),
  };
}
