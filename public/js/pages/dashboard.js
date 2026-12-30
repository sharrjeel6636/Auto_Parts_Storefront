// The first page after login.
import { h, api, money, number, title, carText, stockBadge } from '../ui.js';

export async function dashboard({ user }) {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const d = await api('GET', `/api/dashboard?since=${midnight.getTime()}`);

  const tile = (label, value, note, href) => h(href ? 'a' : 'div', { class: 'tile', href },
    h('span', null, label), h('strong', null, value), h('span', { class: 'small muted' }, note));
  const row = (i) => h('a', { class: 'line', href: `#/item/${i.id}` },
    h('span', { class: 'grow' }, h('strong', null, title(i)), h('div', { class: 'small muted' }, carText(i))),
    stockBadge(i));
  const box = (heading, rows, empty, more) => h('section', { class: 'card' }, h('h2', null, heading),
    rows.length ? h('div', { class: 'lines' }, rows.map(row)) : h('p', { class: 'muted' }, empty), more);

  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('div', null, h('h1', null, 'Dashboard'), h('p', { class: 'muted' }, `Welcome, ${user.name}`)),
        h('div', { class: 'actions' }, h('a', { class: 'btn outline', href: '#/bill' }, '+ New bill'), h('a', { class: 'btn', href: '#/add' }, '+ Add item'))),
      d.waiting ? h('a', { class: 'notice', href: '#/orders?status=new' }, h('strong', null, `${number(d.waiting)} new website order${d.waiting === 1 ? '' : 's'}`), '. Call the customer and confirm.') : null,
      h('div', { class: 'tiles' },
        tile('Sold today', number(d.sold_today), `pieces · yesterday ${number(d.sold_yesterday)}`, '#/reports'),
        d.forecast.ready ? tile('Tomorrow, estimate', money(d.forecast.money), `About ${number(d.forecast.pieces)} pieces`, '#/reports') : null,
        tile('Items in your list', number(d.items), `${number(d.added_today)} added today`, '#/items'),
        tile('Pieces in stock', number(d.pieces), `${number(d.out)} item${d.out === 1 ? '' : 's'} out of stock`, '#/items?stock=out'),
        tile('Stock value', money(d.value), 'At selling price'),
        tile('Low stock items', number(d.low), 'Order these soon', '#/items?stock=low')),
      h('div', { class: 'two' },
        box('Low stock: order soon', d.low_list, 'Nothing is running low.', d.low > d.low_list.length ? h('a', { href: '#/items?stock=low' }, `See all ${number(d.low)}`) : null),
        box('Added recently', d.recent, 'No items yet. Press “+ Add item” to start.', null)),
      user.role === 'owner' ? h('p', { class: 'small muted' }, d.last_backup ? `Last backup downloaded: ${d.last_backup}. ` : 'No backup downloaded yet. ', h('a', { href: '#/settings' }, 'Download one every week')) : null),
  };
}
