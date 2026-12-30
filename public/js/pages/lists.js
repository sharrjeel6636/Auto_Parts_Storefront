// Your own categories, part names, cars, brands and countries.
import { h, api, toast, ask, number } from '../ui.js';

export async function listsPage({ user }) {
  let data = await api('GET', '/api/lists?counts=1');
  const picked = { partNames: null, models: null };
  const searches = {};
  const grid = h('div', { class: 'lists-grid' });

  async function refresh() {
    data = await api('GET', '/api/lists?counts=1');
    draw();
  }

  async function run(action, done) {
    try {
      await action();
      if (done) toast(done);
      await refresh();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }

  function row(type, entry) {
    const el = h('div', { class: `list-row${entry.hidden ? ' off' : ''}` });
    // Staff can add names; only the owner can change or hide them.
    const buttons = () => (user.role !== 'owner' ? [] : [
      h('button', { type: 'button', class: 'btn quiet small', onclick: edit }, 'Edit'),
      h('button', { type: 'button', class: 'btn quiet small', onclick: () => run(() => api('PATCH', `/api/lists/${type}/${entry.id}`, { hidden: !entry.hidden })) }, entry.hidden ? 'Show' : 'Hide'),
    ]);
    const view = () => el.replaceChildren(
      h('span', { class: 'grow' }, h('strong', null, entry.name),
        h('div', { class: 'small muted' }, [`${number(entry.used)} item${entry.used === 1 ? '' : 's'}`, entry.aliases, entry.hidden ? 'Hidden' : ''].filter(Boolean).join(' · '))),
      ...buttons());
    function edit() {
      const name = h('input', { type: 'text', maxlength: 60, value: entry.name, 'aria-label': 'Name' });
      const aliases = type === 'partNames' ? h('input', { type: 'text', maxlength: 200, value: entry.aliases, placeholder: 'Other names (for search)', 'aria-label': 'Other names' }) : null;
      el.replaceChildren(h('form', {
        class: 'add-row grow',
        onsubmit: (e) => { e.preventDefault(); run(() => api('PATCH', `/api/lists/${type}/${entry.id}`, { name: name.value, ...(aliases ? { aliases: aliases.value } : {}) }), 'Saved.'); },
      }, name, aliases,
      h('button', { type: 'submit', class: 'btn small' }, 'Save'),
      h('button', { type: 'button', class: 'btn quiet small', onclick: view }, 'Cancel'),
      // Only an entry that no item uses can be deleted.
      !entry.used && user.role === 'owner' ? h('button', { type: 'button', class: 'btn danger small', onclick: remove }, 'Delete') : null));
      name.focus();
    }
    async function remove() {
      const yes = await ask({ heading: `Delete “${entry.name}”?`, message: 'No item uses it.', buttons: [{ label: 'Delete', value: true, kind: 'danger' }, { label: 'Keep it', value: false, kind: 'quiet' }] });
      if (yes) run(() => api('DELETE', `/api/lists/${type}/${entry.id}`), 'Deleted.');
    }
    view();
    return el;
  }

  /** One card. parent = { type, key, label } for lists that sit under another list. */
  function card(type, heading, newName, parent) {
    let parentSelect = null;
    let entries = data[type];
    if (parent) {
      const parents = data[parent.type];
      if (!parents.some((p) => p.id === picked[type])) picked[type] = parents[0]?.id ?? null;
      parentSelect = h('select', { 'aria-label': parent.label, onchange: (e) => { picked[type] = Number(e.target.value); draw(); } },
        parents.map((p) => h('option', { value: p.id }, `${parent.label}: ${p.name}`)));
      if (picked[type]) parentSelect.value = picked[type];
      entries = entries.filter((e) => e[parent.key] === picked[type]);
    }

    const body = h('div', { class: 'list-body' });
    const fill = () => {
      const q = (searches[type] || '').toLowerCase();
      const shown = entries.filter((e) => `${e.name} ${e.aliases || ''}`.toLowerCase().includes(q));
      body.replaceChildren(...(shown.length ? shown.map((e) => row(type, e)) : [h('p', { class: 'muted' }, 'Nothing here yet.')]));
    };
    fill();
    const filter = entries.length > 8 ? h('input', { type: 'search', 'aria-label': `Search ${heading.toLowerCase()}`, placeholder: 'Search this list', value: searches[type] || '', oninput: (e) => { searches[type] = e.target.value; fill(); } }) : null;

    const name = h('input', { type: 'text', maxlength: 60, placeholder: newName, 'aria-label': newName });
    const aliases = type === 'partNames' ? h('input', { type: 'text', maxlength: 200, placeholder: 'Other names (optional)', 'aria-label': 'Other names' }) : null;
    const add = h('form', {
      class: 'add-row',
      onsubmit: (e) => {
        e.preventDefault();
        if (!name.value.trim()) { name.focus(); return; }
        if (parent && !picked[type]) { toast(`Add a ${parent.label.toLowerCase()} first.`, 'bad'); return; }
        searches[type] = '';
        run(async () => {
          const { existed } = await api('POST', `/api/lists/${type}`, { name: name.value, ...(parent ? { parent_id: picked[type] } : {}), ...(aliases ? { aliases: aliases.value } : {}) });
          toast(existed ? 'That name was already in the list.' : `“${name.value.trim()}” added.`);
        });
      },
    }, name, aliases, h('button', { type: 'submit', class: 'btn small' }, 'Add'));

    return h('section', { class: 'card', 'data-list': type }, h('h2', null, heading), parentSelect, filter, body, add);
  }

  function draw() {
    grid.replaceChildren(
      card('categories', 'Categories', 'New category name'),
      card('partNames', 'Part names', 'New part name', { type: 'categories', key: 'category_id', label: 'Category' }),
      card('companies', 'Car companies', 'New car company'),
      card('models', 'Models', 'New model name', { type: 'companies', key: 'company_id', label: 'Company' }),
      card('brands', 'Brands', 'New brand name'),
      card('countries', 'Made in', 'New country name'));
  }
  draw();

  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'Lists'), h('p', { class: 'muted' }, 'Add your own categories, part names, cars, brands and countries at any time'))),
      grid),
  };
}
