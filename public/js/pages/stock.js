// Stock in and out: find an item, say what happened.
import { h, api, money, number, title, carText, stockBadge } from '../ui.js';
import { stockForm, moveTable } from './stock-parts.js';

export async function stockPage() {
  const results = h('div', { class: 'lines' });
  const chosen = h('div', { class: 'stack' });
  const history = h('div');
  let latest = 0;
  let timer;

  async function loadHistory() {
    const { moves } = await api('GET', '/api/moves');
    history.replaceChildren(moveTable(moves, { showItem: true }));
  }

  async function search(q) {
    const mine = ++latest;
    if (!q) { results.replaceChildren(); return; }
    const data = await api('GET', `/api/items?per=8&q=${encodeURIComponent(q)}`);
    if (mine !== latest) return;
    results.replaceChildren(...(data.items.length ? data.items.map((i) => h('div', { class: 'line' },
      h('span', { class: 'grow' }, h('strong', null, title(i)), h('div', { class: 'small muted' }, [carText(i), i.brand, i.shelf && `Shelf ${i.shelf}`, money(i.sell_price)].filter(Boolean).join(' · '))),
      stockBadge(i),
      h('button', { type: 'button', class: 'btn outline small', onclick: () => pick(i) }, 'Choose')))
      : [h('p', { class: 'muted' }, 'No item matches.')]));
  }

  function pick(item) {
    results.replaceChildren();
    input.value = '';
    const badge = h('span', null, stockBadge(item));
    chosen.replaceChildren(
      h('div', { class: 'notice' }, h('strong', null, title(item)), ` · ${carText(item)} · ${item.sku} `, badge),
      stockForm(item.id, async (qty) => {
        item.qty = qty;
        badge.replaceChildren(stockBadge(item));
        await loadHistory();
      }));
  }

  const input = h('input', {
    type: 'search', 'aria-label': 'Find the item', placeholder: 'Find item: name, car or shelf',
    oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value.trim()), 250); },
  });

  await loadHistory();
  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'Stock in and out'), h('p', { class: 'muted' }, 'Every change is saved with date and name'))),
      h('section', { class: 'card' }, h('h2', null, 'Add or remove stock'), input, results, chosen),
      h('section', { class: 'card' }, h('h2', null, 'Recent changes'), history)),
  };
}
