// Decides which page to show.
import { h, api, ask, icon } from './ui.js';
import { loginPage, setupPage } from './pages/auth.js';
import { dashboard } from './pages/dashboard.js';
import { itemForm } from './pages/item-form.js';
import { itemsPage } from './pages/items.js';
import { stockPage } from './pages/stock.js';
import { ordersPage, orderPage } from './pages/orders.js';
import { billPage } from './pages/bill.js';
import { reportsPage } from './pages/reports.js';
import { missingPage } from './pages/missing.js';
import { importPage } from './pages/import.js';
import { listsPage } from './pages/lists.js';
import { settingsPage } from './pages/settings.js';

const PAGES = {
  dashboard: { page: dashboard, label: 'Dashboard', icon: 'dashboard' },
  add: { page: itemForm, label: 'Add item', icon: 'add' },
  items: { page: itemsPage, label: 'All items', icon: 'items' },
  item: { page: itemForm, nav: 'items' },
  import: { page: importPage, nav: 'items' },
  missing: { page: missingPage, label: 'Missing parts', icon: 'missing' },
  stock: { page: stockPage, label: 'Stock in and out', icon: 'stock' },
  orders: { page: ordersPage, label: 'Orders and bills', icon: 'orders' },
  order: { page: orderPage, nav: 'orders' },
  bill: { page: billPage, nav: 'orders' },
  reports: { page: reportsPage, label: 'Reports', icon: 'reports' },
  lists: { page: listsPage, label: 'Lists', icon: 'lists' },
  settings: { page: settingsPage, label: 'Settings', icon: 'settings' },
};

const app = document.getElementById('app');
let me = null; // { user, shop_name, needs_setup, needs_code }
let current = null; // the page on screen
let currentHash = '';
let turn = 0;
let side;
let main;

function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, arg] = path.split('/');
  return { name: PAGES[name] ? name : 'dashboard', arg, params: new URLSearchParams(query) };
}

function go(to) {
  const next = `#/${to}`;
  if (location.hash === next) show();
  else location.hash = next;
}

// Clicking the menu entry of the page you are on starts that page afresh.
async function again(event) {
  if (location.hash !== event.currentTarget.getAttribute('href')) return;
  event.preventDefault();
  if (current?.dirty?.() && !(await confirmLeave())) return;
  show();
}

function shell() {
  const nav = h('nav', { class: 'nav', 'aria-label': 'Menu' },
    Object.entries(PAGES).filter(([, p]) => p.label).map(([key, p]) => h('a', { href: `#/${key}`, 'data-page': key, onclick: again }, icon(p.icon), p.label, key === 'orders' ? h('span', { class: 'count', hidden: true }) : null)),
    h('a', { href: '/shop', target: '_blank' }, icon('shop'), 'See website'));
  side = h('aside', { class: 'side' },
    h('div', { class: 'side-top' },
      h('div', { class: 'brand' }, h('strong', { id: 'shop' }, me.shop_name), h('span', null, 'Admin panel')),
      h('button', { type: 'button', class: 'btn menu-btn', 'aria-expanded': 'false', onclick: (e) => { const open = side.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', open); } }, 'Menu')),
    nav,
    h('div', { class: 'who' }, h('span', null, `Signed in: ${me.user.name}`), h('button', { type: 'button', onclick: logout }, 'Log out')));
  main = h('main', null);
  app.replaceChildren(h('div', { class: 'shell' }, side, main));
}

async function logout() {
  if (current?.dirty?.() && !(await confirmLeave())) return;
  current = null;
  await api('POST', '/api/logout').catch(() => {});
  me = null;
  history.replaceState(null, '', '#/');
  await start();
}

/** New website orders, next to the menu entry. */
async function showWaiting() {
  try {
    const { waiting } = await api('GET', '/api/orders/waiting');
    const count = side.querySelector('.count');
    count.textContent = waiting;
    count.hidden = !waiting;
  } catch { /* the page itself shows any problem */ }
}

const confirmLeave = () => ask({
  heading: 'Leave without saving?',
  message: 'What you typed on this page will be lost.',
  buttons: [{ label: 'Stay here', value: false }, { label: 'Leave', value: true, kind: 'quiet' }],
});

async function show() {
  if (!me?.user) return;
  const { name, arg, params } = route();
  const mine = ++turn;
  side.classList.remove('open');
  showWaiting();
  side.querySelectorAll('[data-page]').forEach((a) => {
    if (a.dataset.page === (PAGES[name].nav || name)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  try {
    const result = await PAGES[name].page({
      user: me.user, shop: me.shop_name, arg, params, go, reload: show,
      setShop: (value) => { me.shop_name = value; document.getElementById('shop').textContent = value; },
    });
    if (mine !== turn) return;
    current = result;
    currentHash = location.hash;
    main.replaceChildren(result.el);
    window.scrollTo(0, 0);
    document.title = `${main.querySelector('h1')?.textContent || 'Admin'} · ${me.shop_name}`;
  } catch (err) {
    if (mine !== turn) return;
    current = null;
    main.replaceChildren(h('p', { class: 'error-box' }, err.message));
  }
}

async function start() {
  me = await api('GET', '/api/me');
  if (me.user) {
    shell();
    await show();
    return;
  }
  current = null;
  const done = async () => { history.replaceState(null, '', '#/dashboard'); await start(); };
  app.replaceChildren(me.needs_setup ? setupPage({ needsCode: me.needs_code, codeReady: me.code_ready, done }) : loginPage({ shop: me.shop_name, done }));
  app.querySelector('input')?.focus();
}

window.addEventListener('hashchange', async () => {
  if (!me?.user) return;
  if (current?.dirty?.() && location.hash !== currentHash) {
    const wanted = location.hash;
    history.replaceState(null, '', currentHash || '#/');
    if (!(await confirmLeave())) return;
    current = null;
    history.replaceState(null, '', wanted);
  }
  show();
});
window.addEventListener('beforeunload', (e) => { if (current?.dirty?.()) e.preventDefault(); });
window.addEventListener('logged-out', () => { if (me?.user) { me = null; current = null; start(); } });

// On the shop's own domain (yourshop.com) the first page is the customer website.
// The panel stays at admin.yourshop.com and at the vercel.app address.
const { hostname } = location;
const forCustomers = hostname.includes('.') && !hostname.startsWith('admin.') && !hostname.endsWith('.vercel.app') && !/^[\d.]+$/.test(hostname);
if (forCustomers) location.replace('/shop');
else start().catch((err) => app.replaceChildren(h('p', { class: 'boot error-box' }, err.message)));
