// Website orders and bills: the list, one order, and its printed bill.
import { h, api, toast, ask, money, number, when } from '../ui.js';

const STATUS = { new: ['New', 'warn'], confirmed: ['Confirmed', 'info'], sent: ['Sent', 'info'], delivered: ['Done', 'good'], cancelled: ['Cancelled', 'bad'] };
const statusBadge = (order) => h('span', { class: `badge ${STATUS[order.status][1]}` }, STATUS[order.status][0]);
const localPhone = (digits) => (digits ? `0${digits.slice(2, 5)} ${digits.slice(5)}` : '');

export async function ordersPage({ params }) {
  const filters = Object.fromEntries(params);
  const results = h('div', { class: 'stack' });
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Status' });
  let latest = 0;
  let timer;

  async function load() {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    history.replaceState(null, '', `#/orders${query.size ? `?${query}` : ''}`);
    const mine = ++latest;
    try {
      const data = await api('GET', `/api/orders?${query}`);
      if (mine !== latest) return;
      tabs.replaceChildren(...[['', 'All'], ...Object.entries(STATUS).map(([k, [text]]) => [k, text])].map(([key, text]) => h('button', {
        type: 'button', class: 'tab', 'aria-pressed': String((filters.status || '') === key), onclick: () => { filters.status = key; filters.page = ''; load(); },
      }, key === 'new' && data.waiting ? `${text} (${number(data.waiting)})` : text)));
      results.replaceChildren(
        data.orders.length ? h('section', { class: 'card lines' }, data.orders.map(row))
          : h('p', { class: 'card muted' }, query.size ? 'Nothing found.' : 'No orders or bills yet. Website orders will show up here by themselves.'),
        data.pages > 1 ? h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn quiet small', disabled: data.page <= 1, onclick: () => { filters.page = String(data.page - 1); load(); } }, 'Previous'),
          h('span', { class: 'small' }, `Page ${number(data.page)} of ${number(data.pages)}`),
          h('button', { type: 'button', class: 'btn quiet small', disabled: data.page >= data.pages, onclick: () => { filters.page = String(data.page + 1); load(); } }, 'Next')) : '');
    } catch (err) {
      results.replaceChildren(h('p', { class: 'error-box' }, err.message));
    }
  }
  const row = (o) => h('a', { class: 'line', href: `#/order/${o.id}` },
    h('span', { class: 'grow' }, h('strong', null, `${o.code} · ${o.customer || 'Shop customer'}`),
      h('div', { class: 'small muted' }, [o.kind === 'website' ? 'Website order' : 'Shop bill', o.city, when(o.created_at), `${number(o.pieces)} piece${o.pieces === 1 ? '' : 's'}`].filter(Boolean).join(' · '))),
    h('span', { class: 'end' }, h('strong', null, money(o.total)), h('div', null, statusBadge(o))));

  const search = h('input', {
    type: 'search', 'aria-label': 'Search orders', placeholder: 'Search: name, phone, city or bill number', value: filters.q || '',
    oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => { filters.q = e.target.value.trim(); filters.page = ''; load(); }, 300); },
  });
  await load();
  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('h1', null, 'Orders and bills'), h('a', { class: 'btn', href: '#/bill' }, '+ New bill')),
      search, tabs, results),
  };
}

export async function orderPage({ arg, params, reload }) {
  const { order, shop } = await api('GET', `/api/orders/${Number(arg)}`);
  const website = order.kind === 'website';

  async function move(status) {
    if (status === 'cancelled') {
      const yes = await ask({
        heading: `Cancel ${order.code}?`,
        message: order.status === 'new' ? 'The order will be closed. Stock does not change.' : 'All its pieces go back into stock. This cannot be undone.',
        buttons: [{ label: 'Keep it', value: false }, { label: 'Yes, cancel', value: true, kind: 'danger' }],
      });
      if (!yes) return;
    }
    try {
      await api('POST', `/api/orders/${order.id}/status`, { status });
      toast(status === 'confirmed' ? 'Confirmed. The pieces are taken out of stock.' : 'Saved.');
      reload();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }
  const ACTION = { confirmed: ['Confirm order', ''], sent: ['Mark as sent', ''], delivered: ['Delivered and paid', order.status === 'confirmed' ? 'outline' : ''], cancelled: ['Cancel', 'danger'] };

  const greeting = `Assalam o alaikum${order.customer ? ` ${order.customer}` : ''}, this is ${shop.shop_name} about your order ${order.code} (${money(order.total)}).`;
  const sums = [['Parts', order.subtotal], ...(order.discount ? [['Discount', -order.discount]] : []), ...(order.delivery ? [['Delivery', order.delivery]] : [])];
  const bill = h('section', { class: 'card bill' },
    h('div', { class: 'bill-head' },
      h('div', null, h('h2', null, shop.shop_name), [shop.address, shop.phone || localPhone(shop.whatsapp)].filter(Boolean).map((t) => h('p', { class: 'small' }, t))),
      h('div', { class: 'end' }, h('strong', null, `Bill ${order.code}`), h('p', { class: 'small' }, new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })))),
    order.customer || order.phone ? h('p', null, h('strong', null, 'Customer: '), [order.customer, localPhone(order.phone), order.address, order.city].filter(Boolean).join(', ')) : null,
    h('table', null,
      h('thead', null, h('tr', null, h('th', null, 'Part'), h('th', { class: 'num' }, 'Price'), h('th', { class: 'num' }, 'Qty'), h('th', { class: 'num' }, 'Total'))),
      h('tbody', null, order.lines.map((l) => h('tr', null,
        h('td', null, h('a', { href: `#/item/${l.item_id}` }, l.title), h('div', { class: 'small muted' }, l.detail)),
        h('td', { class: 'num' }, number(l.price)), h('td', { class: 'num' }, number(l.qty)), h('td', { class: 'num' }, number(l.price * l.qty)))))),
    h('div', { class: 'sums' }, sums.map(([text, value]) => h('div', null, h('span', null, text), h('span', null, money(value)))),
      h('div', { class: 'total' }, h('span', null, 'Total'), h('span', null, money(order.total)))),
    order.status === 'cancelled' ? h('p', { class: 'error-box' }, 'CANCELLED') : null,
    h('p', { class: 'small only-print' }, 'Thank you.'));

  if (params.get('print')) {
    history.replaceState(null, '', `#/order/${order.id}`);
    setTimeout(() => window.print(), 400);
  }
  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' },
        h('div', null, h('h1', null, `${website ? 'Order' : 'Bill'} ${order.code}`),
          h('p', { class: 'muted' }, statusBadge(order), ` ${website ? 'Website order' : `Made by ${order.made_by || '-'}`} · ${when(order.created_at)}`)),
        h('div', { class: 'actions' }, h('a', { class: 'btn quiet', href: '#/orders' }, 'Back'), h('button', { type: 'button', class: 'btn outline', onclick: () => window.print() }, 'Print bill'))),
      order.status === 'new' ? h('p', { class: 'notice' }, 'Call the customer first. When you press “Confirm order”, the pieces are taken out of stock.') : null,
      website ? h('section', { class: 'card no-print' }, h('h2', null, 'Customer'),
        h('p', null, h('strong', null, order.customer)), h('p', null, `${order.address}, ${order.city}`), order.note ? h('p', null, `Note: ${order.note}`) : null,
        h('div', { class: 'actions' }, h('a', { class: 'btn outline', href: `tel:+${order.phone}` }, `Call ${localPhone(order.phone)}`),
          h('a', { class: 'btn outline', target: '_blank', rel: 'noopener', href: `https://wa.me/${order.phone}?text=${encodeURIComponent(greeting)}` }, 'WhatsApp'))) : null,
      !website && order.note ? h('p', { class: 'card' }, `Note: ${order.note}`) : null,
      order.next.length ? h('div', { class: 'actions no-print' }, order.next.map((s) => h('button', { type: 'button', class: `btn ${ACTION[s][1]}`, onclick: () => move(s) }, ACTION[s][0]))) : null,
      bill),
  };
}
