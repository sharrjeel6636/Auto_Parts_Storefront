// Sales reports for any period.
import { h, api, field, money, number, title, carText } from '../ui.js';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
const shift = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const nice = (day, extra) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC', ...extra });

export async function reportsPage({ params }) {
  const now = today();
  const month = `${now.slice(0, 7)}-01`;
  const lastMonth = shift(month, -1);
  const PERIODS = [
    ['Today', now, now], ['Yesterday', shift(now, -1), shift(now, -1)], ['Last 7 days', shift(now, -6), now], ['Last 30 days', shift(now, -29), now],
    ['This month', month, now], ['Last month', `${lastMonth.slice(0, 7)}-01`, lastMonth],
  ];
  const from = h('input', { type: 'date', max: now, value: params.get('from') || shift(now, -29), onchange: () => load() });
  const to = h('input', { type: 'date', max: now, value: params.get('to') || now, onchange: () => load() });
  const chips = h('div', { class: 'tabs' }, PERIODS.map(([text, a, b]) => h('button', { type: 'button', class: 'tab', 'data-from': a, 'data-to': b, onclick: () => { from.value = a; to.value = b; load(); } }, text)));
  const out = h('div', { class: 'stack' });
  let latest = 0;

  const tile = (label, value, note) => h('div', { class: 'tile' }, h('span', null, label), h('strong', null, value), h('span', { class: 'small muted' }, note));

  /** One bar per day, or per week when there are many days. The table below holds the same numbers. */
  function chart(days) {
    const size = days.length > 62 ? 7 : 1;
    const bars = [];
    for (let i = 0; i < days.length; i += size) {
      const part = days.slice(i, i + size);
      bars.push({ day: part[0].day, last: part[part.length - 1].day, money: part.reduce((s, d) => s + d.money, 0), pieces: part.reduce((s, d) => s + d.pieces, 0) });
    }
    const top = Math.max(1, ...bars.map((b) => b.money));
    const says = (b) => `${nice(b.day)}${b.last !== b.day ? ` to ${nice(b.last)}` : ''}: ${money(b.money)}, ${number(b.pieces)} pieces`;
    const reading = h('p', { class: 'small muted', 'aria-live': 'polite' }, `Highest ${size > 1 ? 'week' : 'day'}: ${money(top)}. Touch a bar to see its numbers.`);
    const show = (b) => { reading.textContent = says(b); };
    return [
      h('div', { class: 'bars', role: 'img', 'aria-label': `Sales per ${size > 1 ? 'week' : 'day'}. The numbers are in the table.` },
        bars.map((b) => h('div', { class: 'bar', title: says(b), onmouseenter: () => show(b), onclick: () => show(b) }, h('i', { style: `height:${Math.max(0, (b.money / top) * 100)}%` })))),
      h('div', { class: 'bars-foot small muted' }, h('span', null, nice(bars[0].day)), h('span', null, nice(bars[bars.length - 1].last))),
      reading,
    ];
  }

  async function load() {
    const mine = ++latest;
    history.replaceState(null, '', `#/reports?from=${from.value}&to=${to.value}`);
    chips.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.from === from.value && b.dataset.to === to.value)));
    let r;
    try {
      r = await api('GET', `/api/reports?from=${from.value}&to=${to.value}`);
    } catch (err) {
      if (mine === latest) out.replaceChildren(h('p', { class: 'error-box' }, err.message));
      return;
    }
    if (mine !== latest) return;
    const sold = r.days.filter((d) => d.pieces || d.money);
    out.replaceChildren(
      h('div', { class: 'tiles' },
        tile('Sales', money(r.money), `${number(r.pieces)} pieces${r.bills.discount ? ` · after ${money(r.bills.discount)} discount` : ''}`),
        tile('Bills and orders', number(r.bills.counter + r.bills.website), `${number(r.bills.counter)} in the shop, ${number(r.bills.website)} website`),
        r.profit !== undefined ? tile('Profit', r.profit_pieces ? money(r.profit) : '-', r.profit_pieces >= r.pieces && r.pieces > 0 ? 'Sales minus buying price' : `Counted for ${number(Math.max(0, r.profit_pieces))} of ${number(r.pieces)} pieces: the others have no buying price`) : null,
        r.forecast.ready ? tile('Tomorrow, estimate', money(r.forecast.money), `About ${number(r.forecast.pieces)} pieces. Average of ${r.forecast.from}`)
          : tile('Tomorrow, estimate', '-', `Needs 7 days of sales. ${number(r.forecast.days)} so far`)),
      ...(sold.length ? [
        r.days.length > 1 ? h('section', { class: 'card' }, h('h2', null, r.days.length > 62 ? 'Sales per week' : 'Sales per day'), chart(r.days)) : '',
        h('div', { class: 'two' },
          h('section', { class: 'card' }, h('h2', null, 'Sold most'), h('div', { class: 'lines' }, r.parts.map((p) => h('a', { class: 'line', href: `#/item/${p.id}` },
            h('span', { class: 'grow' }, h('strong', null, title(p)), h('div', { class: 'small muted' }, [carText(p), p.brand, `${number(p.qty)} left`].filter(Boolean).join(' · '))),
            h('span', { class: 'end' }, h('strong', null, `${number(p.pieces)} sold`), h('div', { class: 'small muted' }, money(p.money))))))),
          h('div', { class: 'col' },
            h('section', { class: 'card' }, h('h2', null, 'By category'), h('table', null, h('thead', null, h('tr', null, h('th', null, 'Category'), h('th', { class: 'num' }, 'Pieces'), h('th', { class: 'num' }, 'Sales'))),
              h('tbody', null, r.categories.map((c) => h('tr', null, h('td', null, c.name), h('td', { class: 'num' }, number(c.pieces)), h('td', { class: 'num' }, money(c.money))))))),
            h('section', { class: 'card' }, h('h2', null, 'Day by day'), h('div', { class: 'list-body' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Day'), h('th', { class: 'num' }, 'Pieces'), h('th', { class: 'num' }, 'Sales'))),
              h('tbody', null, [...sold].reverse().map((d) => h('tr', null, h('td', null, nice(d.day, { weekday: 'short' })), h('td', { class: 'num' }, number(d.pieces)), h('td', { class: 'num' }, money(d.money)))))))))),
      ] : [h('p', { class: 'card muted' }, 'No sales in this period.')]),
      h('p', { class: 'small muted' }, 'Returned pieces are taken off. Delivery charges are not counted as sales.'));
  }
  await load();
  return { el: h('div', { class: 'stack' }, h('div', { class: 'head' }, h('h1', null, 'Reports')), h('section', { class: 'card' }, chips, h('div', { class: 'row' }, field('From', from), field('To', to))), out) };
}
