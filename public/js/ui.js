// Small building blocks used by every page. Text from the database is only ever
// added as text (never as HTML), so names typed by users cannot run as code.

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.error || 'Something went wrong. Please try again.');
    this.status = status;
    this.data = data || {};
  }
}

export async function api(method, url, body) {
  const options = { method, headers: { 'X-Requested-With': 'autoparts-admin' } };
  if (body instanceof Blob) {
    options.headers['Content-Type'] = body.type || 'application/octet-stream';
    options.body = body;
  } else if (method !== 'GET' && method !== 'DELETE') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body || {});
  }
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new ApiError(0, { error: 'Cannot reach the app. Check your internet and try again.' });
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && url !== '/api/login') window.dispatchEvent(new Event('logged-out'));
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  let value;
  for (const [key, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (key === 'value') value = v;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), v);
    else if (key === 'class') el.className = v;
    else el.setAttribute(key, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  if (value !== undefined) el.value = value;
  return el;
}

let ids = 0;
export const newId = (prefix = 'f') => `${prefix}${++ids}`;

export const money = (n) => (n === null || n === undefined || n === '' ? '-' : `Rs. ${Number(n).toLocaleString('en-US')}`);
export const number = (n) => Number(n).toLocaleString('en-US');
export const when = (ms) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

export const title = (item) => {
  const extra = [item.side, item.position].filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1));
  return extra.length ? `${item.part} (${extra.join(', ')})` : item.part;
};

export function carText(item, limit = 1) {
  if (item.universal) return 'All cars';
  const one = (f) => `${f.company} ${f.model}${f.year_from ? ` ${f.year_from === f.year_to ? f.year_from : `${f.year_from} to ${f.year_to}`}` : ''}`;
  const shown = item.fitments.slice(0, limit).map(one).join(', ');
  return item.fitments.length > limit ? `${shown} +${item.fitments.length - limit} more` : shown;
}

export function stockBadge(item) {
  if (item.qty === 0) return h('span', { class: 'badge bad' }, 'Out of stock');
  if (item.min_qty > 0 && item.qty <= item.min_qty) return h('span', { class: 'badge warn' }, `${number(item.qty)} left`);
  return h('span', { class: 'badge good' }, `${number(item.qty)} in stock`);
}

export const unitText = { piece: 'Piece', pair: 'Pair', set: 'Set' };
export const reasonText = { opening: 'First stock', purchase: 'Received from supplier', return: 'Returned by customer', damage: 'Damaged or lost', correction: 'Count correction', sale: 'Sold' };

export function field(label, control, { required, hint, extraClass } = {}) {
  if (!control.id) control.id = newId();
  return h('div', { class: `field${extraClass ? ` ${extraClass}` : ''}` },
    h('label', { for: control.id }, label, required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    control,
    hint ? h('span', { class: 'hint' }, hint) : null);
}

/** A row of big buttons where exactly one is chosen. */
export function seg(label, options, value, onChange, hint) {
  const name = newId('s');
  const group = h('fieldset', { class: 'seg', 'aria-label': label },
    options.map(([v, text]) => h('label', null,
      h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onChange(v) }),
      h('span', null, text))));
  return h('div', { class: 'field' }, h('span', { class: 'label' }, label), group, hint ? h('span', { class: 'hint' }, hint) : null);
}

export function toast(message, kind) {
  const box = h('div', { class: `toast${kind ? ` ${kind}` : ''}` }, message);
  const holder = document.getElementById('toasts');
  while (holder.children.length >= 3) holder.firstElementChild.remove();
  holder.append(box);
  setTimeout(() => box.remove(), kind === 'bad' ? 6000 : 3500);
}

/** A question in a box. Resolves with the value of the button pressed, or null. */
export function ask({ heading, message, buttons }) {
  return new Promise((resolve) => {
    const dialog = h('dialog', null, h('div', { class: 'stack' },
      h('h2', null, heading),
      h('div', null, message),
      h('div', { class: 'actions' }, buttons.map((b) => h('button', { type: 'button', class: `btn ${b.kind || ''}`, onclick: () => done(b.value) }, b.label)))));
    const done = (value) => { dialog.close(); dialog.remove(); resolve(value); };
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(dialog);
    dialog.showModal();
  });
}

const ICONS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  add: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8v8M8 12h8',
  items: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',
  stock: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  missing: 'M4 6h9M4 12h6M4 18h6M15 15l5 5M20 15l-5 5',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  reports: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  shop: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6',
  lists: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
