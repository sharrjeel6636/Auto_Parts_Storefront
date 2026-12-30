// All items: search, filter, and open one.
import { h, api, toast, money, number, title, carText, stockBadge } from '../ui.js';
import { lists, loadLists } from '../lists-store.js';

export async function itemsPage({ user, params }) {
  await loadLists();
  const filters = Object.fromEntries(params);
  const results = h('div', { class: 'stack' });
  const count = h('p', { class: 'muted' }, 'Loading…');
  let latest = 0;
  let timer;

  async function load() {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    history.replaceState(null, '', `#/items${query.size ? `?${query}` : ''}`);
    const mine = ++latest;
    try {
      const data = await api('GET', `/api/items?${query}`);
      if (mine !== latest) return;
      filters.page = data.page > 1 ? String(data.page) : '';
      const filtered = Object.entries(filters).some(([k, v]) => v && k !== 'page');
      count.textContent = `${number(data.total)} item${data.total === 1 ? '' : 's'}${filtered ? ' found' : ''}`;
      results.replaceChildren(data.items.length ? table(data.items) : empty(filtered), pager(data));
    } catch (err) {
      results.replaceChildren(h('p', { class: 'error-box' }, err.message));
    }
  }
  const set = (key, value) => { filters[key] = value; filters.page = ''; load(); };

  const empty = (filtered) => h('div', { class: 'card' },
    h('p', null, filtered ? 'No item matches. Try fewer words or clear the filters.' : 'No items yet. Add your first one.'),
    h('div', { class: 'actions' }, filtered
      ? h('button', { type: 'button', class: 'btn outline', onclick: clear }, 'Clear filters')
      : h('a', { class: 'btn', href: '#/add' }, '+ Add item')));

  async function toggle(item) {
    try {
      await api('POST', `/api/items/${item.id}/hidden`, { hidden: !item.hidden });
      toast(item.hidden ? 'Item is back in the list.' : 'Item hidden. Find it with “Show hidden items”.');
      load();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }

  const table = (items) => h('div', { class: 'card table-wrap' }, h('table', { class: 'cards' },
    h('thead', null, h('tr', null, ['Photo', 'Item', 'Car', 'Price', 'Stock', 'Shelf', ''].map((t) => h('th', null, t)))),
    h('tbody', null, items.map((i) => h('tr', null,
      h('td', { 'data-label': '' }, i.photo ? h('img', { class: 'thumb', src: `/photos/${i.photo}`, alt: '', loading: 'lazy' }) : h('span', { class: 'thumb', 'aria-hidden': 'true' })),
      h('td', { 'data-label': '' }, h('a', { href: `#/item/${i.id}` }, h('strong', null, title(i))),
        h('div', { class: 'small muted' }, [i.sku, i.category, i.brand, i.country].filter(Boolean).join(' · '))),
      h('td', { 'data-label': 'Car' }, carText(i)),
      h('td', { 'data-label': 'Price' }, money(i.sell_price)),
      h('td', { 'data-label': 'Stock' }, stockBadge(i)),
      h('td', { 'data-label': 'Shelf' }, i.shelf || '-'),
      h('td', { 'data-label': '' }, h('div', { class: 'cell-actions' },
        h('a', { class: 'btn outline small', href: `#/item/${i.id}` }, 'Edit'),
        h('a', { class: 'btn quiet small', href: `#/add?copy=${i.id}` }, 'Copy'),
        user.role === 'owner' ? h('button', { type: 'button', class: 'btn quiet small', onclick: () => toggle(i) }, i.hidden ? 'Show' : 'Hide') : null)))))));

  const pager = (d) => h('div', { class: 'pager' },
    h('p', { class: 'muted small' }, d.total ? `Showing ${number((d.page - 1) * d.per + 1)} to ${number((d.page - 1) * d.per + d.items.length)} of ${number(d.total)}` : ''),
    d.pages > 1 ? h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn quiet small', disabled: d.page <= 1, onclick: () => goPage(d.page - 1) }, 'Previous'),
      h('span', { class: 'small' }, `Page ${number(d.page)} of ${number(d.pages)}`),
      h('button', { type: 'button', class: 'btn quiet small', disabled: d.page >= d.pages, onclick: () => goPage(d.page + 1) }, 'Next')) : null);

  function goPage(page) {
    filters.page = String(page);
    load().then(() => window.scrollTo(0, 0));
  }

  // ---------- filter bar ----------
  const option = (value, text) => h('option', { value }, text);
  const select = (label, key, first, rows, onChange) => {
    const el = h('select', { 'aria-label': label, onchange: (e) => (onChange || ((v) => set(key, v)))(e.target.value) },
      option('', first), rows.map((r) => option(String(r.id), r.name)));
    el.value = filters[key] || '';
    return el;
  };
  const search = h('input', {
    type: 'search', 'aria-label': 'Search items', placeholder: 'Search: e.g. corolla headlight left 2015', value: filters.q || '',
    oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => set('q', e.target.value.trim()), 250); },
  });
  const modelRows = () => lists.models.filter((m) => !filters.company || String(m.company_id) === filters.company);
  const modelSlot = h('div', { class: 'field' });
  const drawModels = () => modelSlot.replaceChildren(select('Model', 'model', 'All models', modelRows()));
  const stock = h('select', { 'aria-label': 'Stock', onchange: (e) => set('stock', e.target.value) },
    option('', 'Any stock'), option('in', 'In stock'), option('low', 'Low stock'), option('out', 'Out of stock'));
  stock.value = filters.stock || '';
  const hidden = h('input', { type: 'checkbox', checked: filters.hidden === '1', onchange: (e) => set('hidden', e.target.checked ? '1' : '') });
  const bar = h('div', { class: 'card' }, search,
    h('div', { class: 'row' },
      h('div', { class: 'field' }, select('Category', 'category', 'All categories', lists.categories)),
      h('div', { class: 'field' }, select('Car company', 'company', 'All car companies', lists.companies, (v) => { filters.model = ''; filters.company = v; drawModels(); set('company', v); })),
      modelSlot,
      h('div', { class: 'field' }, stock),
      h('label', { class: 'check' }, hidden, 'Show hidden items')));
  drawModels();

  function clear() {
    for (const key of Object.keys(filters)) delete filters[key];
    search.value = '';
    stock.value = '';
    hidden.checked = false;
    bar.querySelectorAll('select').forEach((s) => { s.value = ''; });
    drawModels();
    load();
  }

  load();
  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'All items'), count),
        h('div', { class: 'actions' },
          user.role === 'owner' ? h('a', { class: 'btn outline', href: '/api/export/items.csv' }, 'Download for Excel') : null,
          h('a', { class: 'btn outline', href: '#/import' }, 'Add from Excel'),
          h('a', { class: 'btn', href: '#/add' }, '+ Add item'))),
      bar, results),
  };
}
