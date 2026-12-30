// The website for customers. Shares its small building blocks with the admin panel.
import { h, api, toast, money, number, title, carText, unitText } from '/js/ui.js';

const app = document.getElementById('app');
let shop = null; // settings and menus
let turn = 0;

// ---------- remembered on this phone only ----------
const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } };
let cart = read('shop_cart', []).filter((l) => Number.isInteger(l?.id) && l.qty > 0); // [{ id, qty }]
let car = read('shop_car', {}); // { company, model, year }
const cartCount = () => cart.reduce((n, l) => n + l.qty, 0);
function setCart(next) {
  cart = next;
  write('shop_cart', cart);
  document.querySelectorAll('.cart-count').forEach((el) => { el.textContent = cartCount(); });
}

// ---------- drawings ----------
function draw(path, size, width = 1.6, box = '0 0 24 24') {
  const make = (tag, props) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) el.setAttribute(k, v); return el; };
  const svg = make('svg', { viewBox: box, width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  svg.append(make('path', { d: path }));
  return svg;
}
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const GEAR = `${ring(12, 12, 6.5)}${ring(12, 12, 2.8)}M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1`;
const CART = `M3 4h2l2.4 11h10.2L20 7H6.2${ring(9, 19.5, 1.5)}${ring(17, 19.5, 1.5)}`;
const ICONS = [
  [/body|light|bumper/i, `M3 16v-3l3-1.5L8.500 7h7l3 4.500 2.500 1.500v3h-2M9 16h6${ring(7, 16, 2)}${ring(17, 16, 2)}`],
  [/engine|cooling|radiator/i, 'M4 10h4V8h8l2 3h2v-1h2v8h-2v-1h-2l-2 2H8l-2-3H4zM9 8V5h6M2 10v6M2 13h2'],
  [/electric|battery/i, 'M3 8h18v11H3zM6 8V5.500h3V8M15 8V5.500h3V8M6 13.500h4M8 11.500v4M14 13.500h4'],
  [/suspension|shock|steering/i, 'M12 2v3M8 5h8M8 8l8 2.500M8 12l8 2.500M8 16l8 2.500M8 19h8M12 19v3'],
  [/brake|wheel|clutch/i, `${ring(12, 12, 9.5)}${ring(12, 12, 3.5)}${ring(12, 5.8, 0.6)}${ring(18.2, 12, 0.6)}${ring(12, 18.2, 0.6)}${ring(5.8, 12, 0.6)}`],
  [/wiper/i, 'M2.500 17a13.500 13.500 0 0 1 19 0M12 20L6.500 8M4.500 10.500l4.500-5'],
];
const iconFor = (name) => ICONS.find(([word]) => word.test(name || ''))?.[1] || GEAR;
const picture = (item, file = item.photo) => h('div', { class: 'pic' }, file ? h('img', { src: `/photos/${file}`, alt: title(item), loading: 'lazy' }) : draw(iconFor(item.category), 64, 1.2));

// ---------- small parts ----------
const wa = (text) => `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`;
const waButton = (label, text, kind = '') => (shop.whatsapp ? h('a', { class: `btn wa ${kind}`, href: wa(text), target: '_blank', rel: 'noopener' }, label) : null);
const shownPhone = () => shop.phone || (shop.whatsapp ? `0${shop.whatsapp.slice(2, 5)} ${shop.whatsapp.slice(5)}` : '');
const made = (i) => [i.brand, i.country && `made in ${i.country}`].filter(Boolean).join(', ');
const stock = (i) => (!i.in_stock ? h('span', { class: 'badge bad' }, 'Out of stock') : i.left ? h('span', { class: 'badge warn' }, `Only ${i.left} left`) : h('span', { class: 'badge good' }, 'In stock'));
const describe = (i) => `${title(i)}, ${carText(i, 2)}${made(i) ? `, ${made(i)}` : ''} (${i.code})`;
const card = (i) => h('a', { class: 'card', href: `#/part/${i.id}` }, picture(i), h('h3', null, title(i)), h('span', { class: 'small muted' }, carText(i)), made(i) ? h('span', { class: 'small muted' }, made(i)) : null,
  h('div', { class: 'end' }, h('span', { class: 'price' }, money(i.price)), stock(i)));
const option = (value, text, chosen) => h('option', { value, selected: String(value) === String(chosen ?? '') }, text);

const partsLink = (extra) => `#/parts?${new URLSearchParams(Object.entries({ company: car.model ? '' : car.company, model: car.model, year: car.model && car.year, ...extra }).filter(([, v]) => v))}`;

function carBox() {
  const companies = [...new Map(shop.models.map((m) => [m.company_id, m.company]))];
  const slots = h('div', { class: 'stack' });
  const field = (label, first, rows, value, onChange) => h('label', { class: 'field' }, label, h('select', { onchange: (e) => onChange(Number(e.target.value) || null), disabled: !rows.length }, option('', first), rows.map(([v, t]) => option(v, t, value))));
  const paint = () => {
    const model = shop.models.find((m) => m.id === car.model);
    const now = new Date().getFullYear() + 1;
    const years = model?.year_from ? Array.from({ length: Math.min(now, model.year_to) - model.year_from + 1 }, (_, i) => model.year_from + i).reverse() : [];
    slots.replaceChildren(
      field('1. Car company', 'Choose company', companies, car.company, (v) => { car = { company: v }; paint(); }),
      field('2. Model', 'Choose model', shop.models.filter((m) => m.company_id === car.company).map((m) => [m.id, m.name]), car.model, (v) => { car = { company: car.company, model: v }; paint(); }),
      field('3. Year', 'All years', years.map((y) => [y, y]), car.year, (v) => { car.year = v; }));
  };
  if (!companies.some(([id]) => id === car.company)) car = {};
  if (!shop.models.some((m) => m.id === car.model)) { delete car.model; delete car.year; }
  paint();
  return h('div', { class: 'car-box' }, h('h2', null, 'Search by your car'), slots, h('button', { type: 'button', class: 'btn', onclick: () => { write('shop_car', car); location.hash = partsLink({}); } }, 'Show parts'));
}

// ---------- pages ----------
async function home() {
  const { items } = await api('GET', '/api/shop/items');
  const tick = (text) => h('li', null, h('span', { style: 'color:#E3B65A;display:flex' }, draw('M4 12l5 5L20 6', 20, 2.4)), text);
  const step = (n, a, b) => h('div', { class: 'card' }, h('i', null, n), h('div', null, h('h3', null, a), h('p', { class: 'muted' }, b)));
  return h('div', null,
    h('section', { class: 'hero' }, h('div', { class: 'wrap' },
      h('div', { class: 'hero-text' }, h('h1', null, 'Find the right part for your car'), h('p', null, 'Choose your car and we show only the parts that fit it.'), h('div', { class: 'rule' }),
        h('ul', null, tick('Clear price and stock for every part'), tick(shop.cod ? 'Pay cash when the part arrives' : 'Order on WhatsApp'), tick('We call you to confirm every order'))),
      carBox())),
    h('div', { class: 'wrap' },
      shop.categories.length ? h('section', { class: 'block' }, h('h2', null, 'Shop by category'), h('div', { class: 'cats' }, shop.categories.map((c) => h('a', { class: 'cat', href: `#/parts?category=${c.id}` },
        h('span', { style: 'color:var(--blue);display:flex' }, draw(iconFor(c.name), 42, 1.5)), h('strong', null, c.name), h('span', { class: 'small muted' }, c.examples))))) : null,
      h('section', { class: 'block' }, h('h2', null, 'Latest parts'), items.length ? h('div', { class: 'grid' }, items.slice(0, 8).map(card))
        : h('div', { class: 'card' }, h('p', null, 'We are adding our parts now. Tell us what you need and we will check for you.'), h('div', { class: 'actions' }, waButton('Ask on WhatsApp', 'Hello, I am looking for a part for my car: ')))),
      h('section', { class: 'block' }, h('h2', null, 'How to order'), h('div', { class: 'steps' }, step(1, 'Choose your car', 'Company, model and year.'), step(2, 'Add parts to your cart', 'Check side, brand and price.'), step(3, 'Send your order', 'We call you to confirm it.')))));
}

async function parts(_arg, params) {
  const data = await api('GET', `/api/shop/items?${params}`);
  const get = (key) => params.get(key) || '';
  const set = (key, value) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); if (key !== 'page') next.delete('page'); location.hash = `#/parts?${next}`; };
  const category = shop.categories.find((c) => String(c.id) === get('category'));
  const model = shop.models.find((m) => String(m.id) === get('model'));
  const forCar = model ? `${model.company} ${model.name}${get('year') ? ` ${get('year')}` : ''}` : shop.models.find((m) => String(m.company_id) === get('company'))?.company;
  const select = (label, key, first, rows) => h('label', { class: 'field' }, label, h('select', { onchange: (e) => set(key, e.target.value) }, option('', first), rows.map(([v, t]) => option(v, t, get(key)))));
  const heading = [get('q') ? `“${get('q')}”` : category ? `${category.name} parts` : 'All parts', forCar && `for ${forCar}`].filter(Boolean).join(' ');
  const wide = matchMedia('(min-width: 861px)').matches;
  return h('div', { class: 'wrap page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, heading), h('p', { class: 'muted' }, `${number(data.total)} part${data.total === 1 ? '' : 's'}`)),
      h('div', { class: 'actions' }, forCar ? h('button', { type: 'button', class: 'btn outline small', onclick: () => { const next = new URLSearchParams(params); ['company', 'model', 'year', 'page'].forEach((k) => next.delete(k)); location.hash = `#/parts?${next}`; } }, 'All cars') : null, h('a', { class: 'btn outline small', href: '#/' }, 'Change car'))),
    h('div', { class: 'with-side' },
      h('div', { class: 'card' }, h('details', { class: 'filters', open: wide }, h('summary', null, 'Filter and sort'), h('div', { class: 'stack' },
        select('Category', 'category', 'All categories', shop.categories.map((c) => [c.id, c.name])), select('Side', 'side', 'Any side', [['left', 'Left'], ['right', 'Right'], ['center', 'Center']]),
        select('Brand', 'brand', 'Any brand', data.brands.map((b) => [b.id, b.name])), select('Quality', 'quality', 'Any quality', [['genuine', 'Genuine'], ['replacement', 'Replacement'], ['used', 'Used']]),
        select('Stock', 'stock', 'All', [['in', 'In stock only']]), select('Sort by', 'sort', 'Newest first', [['low', 'Lowest price'], ['high', 'Highest price']])))),
      h('div', null, data.items.length ? h('div', { class: 'grid' }, data.items.map(card)) : h('div', { class: 'card' }, h('h3', null, 'No part found here'), h('p', null, 'It may still be in the shop. Ask us and we will check.'),
        h('div', { class: 'actions' }, waButton('Ask on WhatsApp', `Hello, I am looking for: ${heading}`), h('a', { class: 'btn outline', href: '#/parts' }, 'See all parts'))),
        data.pages > 1 ? h('div', { class: 'pager' }, h('button', { type: 'button', class: 'btn outline small', disabled: data.page <= 1, onclick: () => set('page', data.page - 1) }, 'Previous'), h('span', null, `Page ${number(data.page)} of ${number(data.pages)}`), h('button', { type: 'button', class: 'btn outline small', disabled: data.page >= data.pages, onclick: () => set('page', data.page + 1) }, 'Next')) : null)));
}

function stepper(value, max, onChange) {
  const shown = h('span', null, value);
  const change = (by) => { const next = Math.max(1, Math.min(max, value + by)); if (next !== value) { value = next; shown.textContent = value; onChange(value); } else if (by > 0) toast(`Only ${max} left.`, 'bad'); };
  return h('div', { class: 'qty' }, h('button', { type: 'button', 'aria-label': 'One less', onclick: () => change(-1) }, '−'), shown, h('button', { type: 'button', 'aria-label': 'One more', onclick: () => change(1) }, '+'));
}

async function part(arg) {
  const { item: i } = await api('GET', `/api/shop/items/${Number(arg) || 0}`);
  let qty = 1;
  const big = h('div', null, picture(i, i.photos[0]));
  const thumbs = i.photos.length > 1 ? h('div', { class: 'thumbs' }, i.photos.map((file, n) => h('button', { type: 'button', 'aria-label': `Photo ${n + 1}`, 'aria-pressed': String(!n), onclick: (e) => { big.replaceChildren(picture(i, file)); thumbs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, h('img', { src: `/photos/${file}`, alt: '' })))) : null;
  const word = (w) => (w ? w[0].toUpperCase() + w.slice(1) : '');
  const rows = [['Fits', i.universal ? 'All cars' : i.fitments.map((f) => carText({ fitments: [f] })).join(', ')], ['Side', i.side && `${word(i.side)}${i.side === 'center' ? '' : ' (as seen from the driver’s seat)'}`], ['Position', word(i.position)], ['Brand', i.brand], ['Made in', i.country], ['Quality', word(i.quality)],
    ['Sold as', unitText[i.unit]], ['Colour', i.colour], ['Part number', i.part_number], ['Code', i.code]].filter(([, v]) => v);
  const other = i.also.find((a) => a.side && i.side && a.side !== i.side && a.in_stock);
  return h('div', { class: 'wrap page' },
    h('p', { class: 'small' }, h('a', { href: '#/' }, 'Home'), ' / ', h('a', { href: `#/parts?category=${i.category_id}` }, i.category), ` / ${title(i)}`),
    h('div', { class: 'product' }, h('div', null, big, thumbs),
      h('div', { class: 'card info' }, h('h1', null, title(i)), h('p', { class: 'muted' }, carText(i, 2)), h('div', { class: 'actions' }, h('span', { class: 'price' }, money(i.price)), stock(i)),
        h('dl', null, rows.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
        h('div', { class: 'actions' }, i.in_stock ? [stepper(1, i.left || 99, (v) => { qty = v; }), h('button', { type: 'button', class: 'btn', onclick: () => {
          const same = cart.find((l) => l.id === i.id);
          const most = i.left || 99;
          setCart(same ? cart.map((l) => (l === same ? { ...l, qty: Math.min(most, l.qty + qty) } : l)) : [...cart, { id: i.id, qty }]);
          toast('Added to your cart.');
        } }, 'Add to cart')] : null, waButton(i.in_stock ? 'Ask on WhatsApp' : 'Ask when it comes', `Hello, I want this part: ${describe(i)}, ${money(i.price)}.\n${location.origin}/shop#/part/${i.id}`)),
        other ? h('p', { class: 'notice' }, 'Need the other side too? ', h('a', { href: `#/part/${other.id}` }, `See ${title(other)}`)) : null)),
    i.also.length ? h('section', { class: 'block' }, h('h2', null, 'Same part, other sides and brands'), h('div', { class: 'grid' }, i.also.map(card))) : null);
}

async function cartPage() {
  const { items } = cart.length ? await api('GET', `/api/shop/cart?ids=${cart.map((l) => l.id).join(',')}`) : { items: [] };
  const byId = new Map(items.map((i) => [i.id, i]));
  const gone = cart.length - items.length;
  setCart(cart.filter((l) => byId.has(l.id)).map((l) => ({ id: l.id, qty: byId.get(l.id).left ? Math.min(l.qty, byId.get(l.id).left) : l.qty })));
  if (!cart.length) return h('div', { class: 'wrap page' }, h('h1', null, 'Your cart is empty'), gone ? h('p', { class: 'error-box' }, 'The parts in your cart are no longer for sale.') : null, h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/parts' }, 'See all parts')));

  const lines = () => cart.map((l) => ({ ...l, item: byId.get(l.id) })).filter((l) => l.item);
  const subtotal = () => lines().reduce((s, l) => s + l.qty * l.item.price, 0);
  const sums = h('div');
  const error = h('p', { class: 'error-box', role: 'alert', hidden: true });
  const waSlot = h('div', { class: 'actions' });
  const noStock = lines().some((l) => !l.item.in_stock);
  const paint = () => {
    sums.replaceChildren(h('div', { class: 'sum' }, h('span', null, 'Parts'), h('span', null, money(subtotal()))),
      h('div', { class: 'sum' }, h('span', null, 'Delivery'), h('span', null, shop.delivery === null ? 'We tell you on the phone' : shop.delivery ? money(shop.delivery) : 'Free')),
      h('div', { class: 'sum total' }, h('span', null, 'Total'), h('span', null, money(subtotal() + (shop.delivery || 0)))));
    const button = waButton('Order on WhatsApp', `Hello, I want to order:\n${lines().map((l, n) => `${n + 1}. ${describe(l.item)} x ${l.qty} = ${money(l.qty * l.item.price)}`).join('\n')}\nParts total: ${money(subtotal())}`, '');
    waSlot.replaceChildren(...(button ? [button] : []));
  };
  paint();

  const saved = read('shop_customer', {});
  const input = (name, extra) => h('input', { name, value: saved[name] || '', required: true, ...extra });
  const field = (label, control) => h('label', { class: 'field' }, label, control);
  const button = h('button', { type: 'submit', class: 'btn', disabled: noStock }, 'Send order, pay on delivery');
  const form = h('form', { class: 'stack', onsubmit: async (e) => {
    e.preventDefault();
    error.hidden = true;
    button.disabled = true;
    const body = Object.fromEntries(new FormData(form));
    try {
      const made = await api('POST', '/api/shop/orders', { ...body, lines: cart.map((l) => ({ item_id: l.id, qty: l.qty })), expected: subtotal() });
      write('shop_customer', { name: body.name, phone: body.phone, city: body.city, address: body.address });
      setCart([]);
      location.hash = `#/order/${made.token}`;
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
      button.disabled = false;
      if (err.data?.changed || err.data?.gone || err.data?.short) { toast(err.message, 'bad'); show(); }
    }
  } }, field('Your name', input('name', { maxlength: 60, autocomplete: 'name' })), field('Phone number', input('phone', { type: 'tel', maxlength: 25, autocomplete: 'tel', placeholder: '0300 1234567' })), field('City', input('city', { maxlength: 60, autocomplete: 'address-level2' })),
    field('Full address', h('textarea', { name: 'address', maxlength: 300, required: true, autocomplete: 'street-address', value: saved.address || '' })), field('Note (optional)', h('input', { name: 'note', maxlength: 300 })), error, button,
    h('p', { class: 'small muted' }, 'We call you to confirm before we send anything. Your details are used only for this order.'));
  return h('div', { class: 'wrap page' }, h('h1', null, 'Your cart'), gone ? h('p', { class: 'error-box' }, 'Some parts are no longer for sale and were removed.') : null,
    h('div', { class: 'checkout' },
      h('div', { class: 'card' }, lines().map((l) => {
        const cost = h('strong', null, money(l.qty * l.item.price));
        return h('div', { class: 'cart-line' }, picture(l.item), h('div', { class: 'grow' }, h('a', { href: `#/part/${l.id}` }, h('strong', null, title(l.item))), h('div', { class: 'small muted' }, carText(l.item)), h('div', { class: 'small muted' }, `${money(l.item.price)} each `, l.item.in_stock ? '' : stock(l.item))),
          stepper(l.qty, l.item.left || 99, (v) => { setCart(cart.map((c) => (c.id === l.id ? { ...c, qty: v } : c))); cost.textContent = money(v * l.item.price); paint(); }), cost,
          h('button', { type: 'button', class: 'btn outline small', onclick: () => { setCart(cart.filter((c) => c.id !== l.id)); show(); } }, 'Remove'));
      }), sums),
      h('div', { class: 'card stack' }, noStock ? h('p', { class: 'error-box' }, 'Remove the parts that are out of stock to continue.') : null, shop.cod ? [h('h2', null, 'Cash on delivery'), form, shop.whatsapp ? h('p', { class: 'muted' }, 'Or send it on WhatsApp:') : null] : h('h2', null, 'Send your order'), waSlot)));
}

async function orderPage(token) {
  const { order: o } = await api('GET', `/api/shop/orders/${encodeURIComponent(token || '')}`);
  const SAYS = { new: 'We have your order. We will call you soon to confirm it.', confirmed: 'Your order is confirmed. We are packing it.', sent: 'Your order is on its way.', delivered: 'Your order is delivered. Thank you.', cancelled: 'This order is cancelled.' };
  return h('div', { class: 'wrap page' }, h('div', { class: 'card info done' }, h('h1', null, o.status === 'new' ? 'Thank you!' : `Order ${o.code}`), h('p', null, SAYS[o.status]), h('p', null, 'Order number: ', h('strong', null, o.code)),
    h('div', null, o.lines.map((l) => h('div', { class: 'sum' }, h('span', null, `${l.title} × ${l.qty}`, h('div', { class: 'small muted' }, l.detail)), h('span', null, money(l.price * l.qty)))), o.discount ? h('div', { class: 'sum' }, h('span', null, 'Discount'), h('span', null, money(-o.discount))) : null,
      h('div', { class: 'sum' }, h('span', null, 'Delivery'), h('span', null, o.delivery ? money(o.delivery) : shop.delivery === 0 ? 'Free' : 'We tell you on the phone')), h('div', { class: 'sum total' }, h('span', null, 'Total'), h('span', null, money(o.total)))),
    h('p', { class: 'small muted' }, 'Keep this page: it shows how far your order is.'),
    h('div', { class: 'actions' }, waButton('Message us on WhatsApp', `Hello, my order number is ${o.code}. Total ${money(o.total)}.`), h('a', { class: 'btn outline', href: '#/parts' }, 'See more parts'))));
}

// ---------- frame ----------
const PAGES = { '': home, parts, part, cart: cartPage, order: orderPage };
function frame(content, name, params) {
  const search = h('input', { type: 'search', name: 'q', 'aria-label': 'Search parts', placeholder: 'Search: e.g. corolla headlight left', value: name === 'parts' ? params.get('q') || '' : '' });
  const phone = shownPhone();
  const count = () => h('span', { class: 'cart-count' }, cartCount());
  document.title = `${content.querySelector('h1')?.textContent || 'Auto parts'} · ${shop.shop_name}`;
  app.replaceChildren(
    shop.open ? '' : h('p', { class: 'preview' }, 'Preview: only you can see this. Open the website in the admin panel, Settings.'),
    phone ? h('div', { class: 'top' }, h('div', { class: 'wrap' }, h('span', null, `Phone / WhatsApp: ${phone}`), h('span', null, shop.hours))) : '',
    h('header', null, h('div', { class: 'wrap' }, h('a', { class: 'brand', href: '#/' }, draw(GEAR, 34, 1.7), shop.shop_name),
      h('form', { class: 'search', role: 'search', onsubmit: (e) => { e.preventDefault(); location.hash = `#/parts?${new URLSearchParams({ q: search.value.trim() })}`; } }, search, h('button', { class: 'btn', type: 'submit' }, 'Search')),
      h('nav', { class: 'menu', 'aria-label': 'Main' }, h('a', { href: '#/' }, 'Home'), h('a', { href: '#/parts' }, 'All parts'), h('a', { class: 'cart-link', href: '#/cart' }, draw(CART, 20, 1.8), h('span', null, 'Cart (', count(), ')'))))),
    h('main', null, content),
    h('footer', null, h('div', { class: 'wrap' }, h('div', null, h('strong', null, shop.shop_name), shop.address ? h('p', null, shop.address) : null, shop.hours ? h('p', null, shop.hours) : null, phone ? h('p', null, phone) : null),
      shop.whatsapp ? h('div', null, h('strong', null, 'Cannot find your part?'), h('p', null, 'Send us your car model and year on ', h('a', { href: wa('Hello, I am looking for a part for my car: '), target: '_blank', rel: 'noopener' }, 'WhatsApp'), '.')) : null)),
    h('nav', { class: 'bottom', 'aria-label': 'Quick menu' }, [['#/', 'Home', ''], ['#/parts', 'Parts', 'parts'], ['#/cart', 'Cart', 'cart']].map(([href, text, key]) => h('a', { href, 'aria-current': key === name ? 'page' : null }, text)), shop.whatsapp ? h('a', { class: 'wa', href: wa('Hello, '), target: '_blank', rel: 'noopener' }, 'WhatsApp') : null));
}

async function show(event) {
  const mine = ++turn;
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, arg] = path.split('/');
  const params = new URLSearchParams(query);
  let content;
  try {
    shop ||= await api('GET', '/api/shop');
    content = await (PAGES[name] || home)(arg, params);
  } catch (err) {
    if (mine !== turn) return;
    if (err.data?.closed) {
      document.title = err.data.shop_name;
      app.replaceChildren(h('div', { class: 'boot' }, h('h1', null, err.data.shop_name), h('p', null, 'Our website is opening soon.')));
      return;
    }
    if (!shop) { app.replaceChildren(h('p', { class: 'boot' }, err.message)); return; }
    content = h('div', { class: 'wrap page' }, h('h1', null, 'Not available'), h('p', null, err.message), h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/parts' }, 'See all parts')));
  }
  if (mine !== turn) return;
  frame(content, name, params);
  if (event) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', show);
show();
