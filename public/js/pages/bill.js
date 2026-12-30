// A bill for a customer in the shop: choose items, save, print. Stock goes down by itself.
import { h, api, toast, field, money, number, title, carText, stockBadge } from '../ui.js';

export async function billPage({ go }) {
  const lines = []; // { item, qty, price }
  const results = h('div', { class: 'lines' });
  const table = h('div', { class: 'lines' });
  const total = h('p', { class: 'price' });
  const error = h('div', { class: 'error-box', role: 'alert', hidden: true });
  let latest = 0;
  let timer;
  let saving = false;
  const quantity = (extra) => ({ type: 'number', inputmode: 'numeric', step: 1, onwheel: (e) => e.target.blur(), ...extra });

  const search = h('input', {
    type: 'search', 'aria-label': 'Find the item', placeholder: 'Find item: name, car, code or shelf',
    oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => find(e.target.value.trim()), 250); },
  });
  async function find(q) {
    const mine = ++latest;
    if (!q) { results.replaceChildren(); return; }
    try {
      const data = await api('GET', `/api/items?per=8&q=${encodeURIComponent(q)}`);
      if (mine !== latest) return;
      results.replaceChildren(...(data.items.length ? data.items.map((i) => h('div', { class: 'line' },
        h('span', { class: 'grow' }, h('strong', null, title(i)), h('div', { class: 'small muted' }, [carText(i), i.brand, money(i.sell_price)].filter(Boolean).join(' · '))),
        stockBadge(i),
        h('button', { type: 'button', class: 'btn outline small', disabled: !i.qty, onclick: () => add(i) }, 'Add'))) : [h('p', { class: 'muted' }, 'No item matches.')]));
    } catch (err) {
      toast(err.message, 'bad');
    }
  }
  function add(item) {
    const same = lines.find((l) => l.item.id === item.id);
    if (same) same.qty = Math.min(item.qty, Number(same.qty || 0) + 1);
    else lines.push({ item, qty: 1, price: item.sell_price });
    results.replaceChildren();
    search.value = '';
    search.focus();
    draw();
  }

  const discount = h('input', quantity({ min: 0, placeholder: 'Optional', oninput: () => sum() }));
  const customer = h('input', { type: 'text', maxlength: 60, placeholder: 'Optional' });
  const phone = h('input', { type: 'tel', maxlength: 25, placeholder: 'Optional' });
  const note = h('input', { type: 'text', maxlength: 300, placeholder: 'Optional' });
  const buttons = [['Save and print', '', true], ['Save', 'outline', false]].map(([text, kind, print]) => h('button', { type: 'button', class: `btn ${kind}`, onclick: () => save(print) }, text));

  function sum() {
    const all = lines.reduce((s, l) => s + Number(l.price || 0) * Number(l.qty || 0), 0) - Number(discount.value || 0);
    total.textContent = `Total: ${money(all)}`;
    buttons.forEach((b) => { b.disabled = !lines.length || saving; });
  }
  function draw() {
    table.replaceChildren(...(lines.length ? lines.map((line) => h('div', { class: 'line bill-line' },
      h('span', { class: 'grow' }, h('strong', null, title(line.item)), h('div', { class: 'small muted' }, `${carText(line.item)} · ${number(line.item.qty)} in stock`)),
      h('label', { class: 'small' }, 'Qty', h('input', quantity({ min: 1, max: line.item.qty, value: line.qty, oninput: (e) => { line.qty = e.target.value; sum(); } }))),
      h('label', { class: 'small' }, 'Price', h('input', quantity({ min: 0, value: line.price, oninput: (e) => { line.price = e.target.value; sum(); } }))),
      h('button', { type: 'button', class: 'btn quiet small', onclick: () => { lines.splice(lines.indexOf(line), 1); draw(); } }, 'Remove')))
      : [h('p', { class: 'muted' }, 'Find an item above and press “Add”.')]));
    sum();
  }

  async function save(print) {
    if (saving) return;
    saving = true;
    sum();
    error.hidden = true;
    try {
      const { order } = await api('POST', '/api/orders', {
        lines: lines.map((l) => ({ item_id: l.item.id, qty: l.qty, price: l.price })),
        discount: discount.value, customer: customer.value, phone: phone.value, note: note.value,
      });
      lines.length = 0;
      toast(`Bill ${order.code} saved. Stock is updated.`);
      go(`order/${order.id}${print ? '?print=1' : ''}`);
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      saving = false;
      sum();
    }
  }
  draw();
  return {
    dirty: () => lines.length > 0,
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'New bill'), h('p', { class: 'muted' }, 'Stock goes down by itself. Do not enter the sale again in “Stock in and out”.'))),
      h('section', { class: 'card' }, h('h2', null, 'Items'), search, results, table),
      h('section', { class: 'card' }, h('h2', null, 'Customer and payment'),
        h('div', { class: 'row' }, field('Customer name', customer), field('Phone', phone), field('Discount (Rs.)', discount), field('Note', note)),
        total, error, h('div', { class: 'actions' }, buttons))),
  };
}
