// A box you can type in to find an entry, with "+ Add new" for your own ones.
import { h, newId, toast } from './ui.js';

/**
 * label     shown above the box
 * items     () => [{ id, name, note?, aliases?, hidden? }]
 * onAdd     async (name) => id of the new entry (leave out to not allow adding)
 * onChange  (id or null) => void
 */
export function combo({ label, required, items, value = null, placeholder = 'Type to search', onChange, onAdd, addHint }) {
  const id = newId('c');
  const listId = `${id}-list`;
  const input = h('input', { id, type: 'text', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': listId, 'aria-autocomplete': 'list', autocomplete: 'off', placeholder });
  const list = h('ul', { class: 'combo-list', id: listId, role: 'listbox', hidden: true });
  const note = h('p', { class: 'combo-note', hidden: true });
  const addInput = h('input', { type: 'text', maxlength: 60, 'aria-label': `New ${label.toLowerCase()} name`, placeholder: `New ${label.toLowerCase()} name` });
  const addRow = h('div', { class: 'add-row', hidden: true }, addInput,
    h('button', { type: 'button', class: 'btn small', onclick: () => create(addInput.value) }, 'Save'),
    h('button', { type: 'button', class: 'btn quiet small', onclick: () => { addRow.hidden = true; } }, 'Cancel'));
  const addButton = onAdd ? h('button', {
    type: 'button', class: 'btn outline', 'aria-label': `Add new ${label.toLowerCase()}`,
    onclick: () => { addRow.hidden = false; note.hidden = true; addInput.value = ''; addInput.focus(); },
  }, '+ Add new') : null;
  addInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); create(addInput.value); }
    if (e.key === 'Escape') addRow.hidden = true;
  });

  const root = h('div', { class: 'field' },
    h('label', { for: id }, label, required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    h('div', { class: 'combo-row' }, h('div', { class: 'combo' }, input, list), addButton),
    addRow, note, addHint ? h('span', { class: 'hint' }, addHint) : null);

  let selected = value;
  let options = []; // what is in the open list: entries, then maybe the "add" line
  let active = -1;
  let busy = false;

  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const nameOf = (entryId) => items().find((i) => i.id === entryId)?.name || '';

  function set(entryId, { silent } = {}) {
    const changed = entryId !== selected;
    selected = entryId;
    input.value = entryId ? nameOf(entryId) : '';
    note.hidden = true;
    root.classList.remove('invalid');
    if (changed && !silent) onChange?.(entryId);
  }

  function open(filter) {
    const q = filter.trim().toLowerCase();
    const visible = items().filter((i) => !i.hidden || i.id === selected);
    const matches = q ? visible.filter((i) => `${i.name} ${i.aliases || ''}`.toLowerCase().includes(q)) : visible;
    const shown = matches.slice(0, 150);
    const canAdd = onAdd && q && !visible.some((i) => same(i.name, q));
    options = [...shown.map((entry) => ({ entry })), ...(canAdd ? [{ add: filter.trim() }] : [])];
    active = q && options.length ? 0 : -1;
    list.replaceChildren(...options.map((option, index) => h('li', {
      role: 'option', id: `${listId}-${index}`, class: option.add ? 'create' : '', 'aria-selected': 'false',
      onmousedown: (e) => { e.preventDefault(); choose(index); },
    }, option.add ? `+ Add “${option.add}” as new` : [h('span', null, option.entry.name), option.entry.note ? h('span', null, option.entry.note) : null])));
    if (!options.length) list.append(h('li', { class: 'empty' }, onAdd ? 'Nothing here yet. Type a name to add it.' : 'Nothing here yet.'));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    mark();
  }

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function mark() {
    [...list.children].forEach((li, i) => li.classList.toggle('active', i === active));
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `${listId}-${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    }
  }

  function choose(index) {
    const option = options[index];
    if (!option) return;
    close();
    if (option.add) create(option.add);
    else set(option.entry.id);
  }

  async function create(text) {
    const name = text.trim();
    if (!name) { addInput.focus(); return; }
    if (busy) return;
    busy = true;
    try {
      const entryId = await onAdd(name);
      addRow.hidden = true;
      set(entryId);
      toast(`“${nameOf(entryId)}” added to ${label.toLowerCase()}.`);
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      busy = false;
    }
  }

  /** Called when the box is left: accept an exact name, otherwise offer to add it. */
  function commit() {
    close();
    const text = input.value.trim();
    if (!text) return set(null);
    const found = items().find((i) => same(i.name, text));
    if (found) return set(found.id);
    if (selected && same(nameOf(selected), text)) return;
    if (selected !== null) { selected = null; onChange?.(null); }
    note.replaceChildren(`“${text}” is not in this list yet.`,
      ...(onAdd ? [h('button', { type: 'button', class: 'btn outline small', onclick: () => create(text) }, 'Add it')] : []));
    note.hidden = false;
  }

  input.addEventListener('focus', () => { input.select(); open(''); });
  input.addEventListener('click', () => { if (list.hidden) open(''); });
  input.addEventListener('input', () => { note.hidden = true; open(input.value); });
  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) return open('');
      if (!options.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault(); // never saves the whole form
      if (!list.hidden && active >= 0) choose(active);
      else commit();
    } else if (e.key === 'Escape') {
      close();
      input.value = selected ? nameOf(selected) : '';
    }
  });

  if (selected) input.value = nameOf(selected);

  return {
    root,
    input,
    get: () => selected,
    set,
    refresh: () => { input.value = selected ? nameOf(selected) : ''; note.hidden = true; },
    markInvalid: () => root.classList.add('invalid'),
  };
}
