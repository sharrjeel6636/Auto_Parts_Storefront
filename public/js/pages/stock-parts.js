// The "add or remove stock" form and the history table, used on two pages.
import { h, api, toast, seg, field, when, number, title, carText, reasonText } from '../ui.js';

// What the button says for each choice, so a wrong choice is noticed before saving.
const BUTTON = { sale: 'Save sale', purchase: 'Add to stock', return: 'Save return', damage: 'Remove from stock', correction: 'Save count' };

export function stockForm(itemId, onSaved) {
  let reason = 'sale';
  const amount = h('input', { type: 'number', min: 0, step: 1, inputmode: 'numeric', onwheel: (e) => e.target.blur() });
  const amountField = field('Quantity', amount, { required: true });
  const note = h('input', { type: 'text', maxlength: 200, placeholder: 'Optional' });
  const error = h('div', { class: 'error-box', role: 'alert', hidden: true });
  const button = h('button', { type: 'submit', class: 'btn' }, BUTTON[reason]);

  const form = h('form', { class: 'stack', novalidate: true },
    seg('What happened?', [['sale', '− Sold'], ['purchase', '+ Received'], ['return', '+ Returned'], ['damage', '− Damaged'], ['correction', 'Counted again']], reason, (v) => {
      reason = v;
      button.textContent = BUTTON[v];
      amountField.querySelector('label').firstChild.textContent = v === 'correction' ? 'Number you counted' : 'Quantity';
    }),
    amountField, field('Note', note), error, button);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    button.disabled = true;
    try {
      const body = { reason, note: note.value };
      body[reason === 'correction' ? 'counted' : 'quantity'] = amount.value;
      const { qty } = await api('POST', `/api/items/${itemId}/stock`, body);
      toast(`Stock saved. Now ${number(qty)} in stock.`);
      amount.value = '';
      note.value = '';
      await onSaved(qty);
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
  return form;
}

const signed = (n) => (n > 0 ? `+${number(n)}` : number(n));
const changeBadge = (m) => h('span', { class: `badge ${m.change > 0 ? 'good' : 'bad'}` }, signed(m.change));

/** A short history for one item (fits a narrow column and a phone). */
export function moveList(moves) {
  if (!moves.length) return h('p', { class: 'muted' }, 'No stock changes yet.');
  return h('div', { class: 'lines' }, moves.map((m) => h('div', { class: 'line' },
    h('span', { class: 'grow' }, reasonText[m.reason] || m.reason, h('div', { class: 'small muted' }, [when(m.created_at), m.user_name, m.note].filter(Boolean).join(' · '))),
    h('span', { class: 'end' }, changeBadge(m), h('div', { class: 'small muted' }, `now ${number(m.qty_after)}`)))));
}

export function moveTable(moves, { showItem } = {}) {
  if (!moves.length) return h('p', { class: 'muted' }, 'No stock changes yet.');
  const heads = ['Date', ...(showItem ? ['Item'] : []), 'Change', 'Now', 'What happened', 'By'];
  return h('div', { class: 'table-wrap' }, h('table', { class: showItem ? 'cards' : '' },
    h('thead', null, h('tr', null, heads.map((t) => h('th', null, t)))),
    h('tbody', null, moves.map((m) => h('tr', null,
      h('td', { 'data-label': 'Date' }, when(m.created_at)),
      showItem ? h('td', { 'data-label': '' }, h('a', { href: `#/item/${m.item_id}` }, title(m)), h('div', { class: 'small muted' }, `${m.sku} · ${m.fitments.length ? carText(m) : 'All cars'}`)) : null,
      h('td', { 'data-label': 'Change' }, changeBadge(m)),
      h('td', { 'data-label': 'Now' }, number(m.qty_after)),
      h('td', { 'data-label': 'What happened' }, reasonText[m.reason] || m.reason, m.note ? h('div', { class: 'small muted' }, m.note) : null),
      h('td', { 'data-label': 'By' }, m.user_name || '-'))))));
}
