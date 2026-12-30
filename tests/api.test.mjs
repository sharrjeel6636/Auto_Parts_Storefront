// End-to-end checks of the server against a real PostgreSQL.
//   TEST_DATABASE_URL=postgresql://user:password@localhost:5432/postgres npm test
// Each run creates its own temporary databases there and removes them afterwards.
// The file-storage test also needs a fake S3 server:  S3_TEST_ENDPOINT=http://127.0.0.1:5055
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { Client } = require('pg');
const { SECURITY_HEADERS } = require('../lib/app');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const NODE = process.env.APP_NODE || process.execPath;
const ADMIN = process.env.TEST_DATABASE_URL;
if (!ADMIN) throw new Error('Set TEST_DATABASE_URL to a PostgreSQL address that may create databases.');

const secret = () => crypto.randomBytes(9).toString('base64url');
const config = {
  owner: { shop_name: 'Test Autos', name: 'Owner', username: 'owner', password: secret() },
  staff: { name: 'Staff Member', username: 'helper', password: secret() },
};
const databases = [];
const servers = new Set();
let nextPort = 3911;

async function admin(sql) {
  const client = new Client({ connectionString: ADMIN });
  await client.connect();
  try { return await client.query(sql); } finally { await client.end(); }
}
async function newDatabase() {
  const name = `ap_test_${crypto.randomBytes(5).toString('hex')}`;
  await admin(`CREATE DATABASE ${name}`);
  databases.push(name);
  const url = new URL(ADMIN);
  url.pathname = `/${name}`;
  return url.href;
}
async function query(url, sql) {
  const client = new Client({ connectionString: url });
  await client.connect();
  try { return (await client.query(sql)).rows; } finally { await client.end(); }
}

// The app must see only the settings a test gives it, not ones from this computer or a .env file.
const cleanEnv = () => ({
  ...process.env, VERCEL: '', VERCEL_PROJECT_ID: '', SETUP_CODE: '', AWS_ENDPOINT_URL_S3: '', AWS_ACCESS_KEY_ID: '', AWS_SECRET_ACCESS_KEY: '', S3_BUCKET: '',
  DB_PHOTO_LIMIT_MB: '', POSTGRES_URL: '', TRUST_PROXY: '',
});

async function launch(database, env = {}) {
  const port = nextPort++;
  const server = { base: `http://127.0.0.1:${port}`, output: '' };
  const child = spawn(NODE, [path.join(ROOT, 'local.js')], { env: { ...cleanEnv(), DATABASE_URL: database, PORT: String(port), HOST: '127.0.0.1', ...env } });
  child.stdout.on('data', (d) => { server.output += d; });
  child.stderr.on('data', (d) => { server.output += d; });
  server.stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL');
      await new Promise((r) => child.once('exit', r));
    }
    servers.delete(server);
  };
  servers.add(server);
  for (let i = 0; i < 100; i++) {
    try { await fetch(`${server.base}/api/ping`); return server; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error(`server did not start: ${server.output}`);
}

function client(getBase) {
  let cookie = '';
  return async function call(method, url, body, headers = {}) {
    const h = { 'X-Requested-With': 'autoparts-admin', ...headers };
    if (cookie) h.Cookie = cookie;
    let payload;
    if (body instanceof Uint8Array) { h['Content-Type'] = 'image/jpeg'; payload = body; }
    else if (method !== 'GET' && method !== 'DELETE') { h['Content-Type'] ??= 'application/json'; payload = JSON.stringify(body || {}); }
    const res = await fetch(getBase() + url, { method, headers: h, body: payload });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const attachment = res.headers.get('content-disposition');
    const out = type.includes('json') && !attachment ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, body: out, headers: res.headers };
  };
}

let database;
let main;
const owner = client(() => main.base);
const staff = client(() => main.base);
const stranger = client(() => main.base);
const ids = {};
const find = (list, name) => list.find((e) => e.name === name).id;
const item = (extra) => ({
  part_id: ids.backlight, brand_id: ids.depo, country_id: ids.taiwan, side: 'left', position: '', unit: 'piece', quality: 'replacement',
  sell_price: '6500', buy_price: '5000', qty: '12', min_qty: '3', shelf: 'B-12', fitments: [{ model_id: ids.corolla, year_from: '2014', year_to: '2017' }], ...extra,
});
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);

async function setUp(call) {
  const r = await call('POST', '/api/setup', config.owner);
  assert.equal(r.status, 200, JSON.stringify(r.body));
}
async function starterIds(call) {
  const lists = (await call('GET', '/api/lists')).body;
  return {
    body: find(lists.categories, 'Body'), backlight: find(lists.partNames, 'Backlight'), depo: find(lists.brands, 'Depo'),
    taiwan: find(lists.countries, 'Taiwan'), toyota: find(lists.companies, 'Toyota'), corolla: find(lists.models, 'Corolla'),
  };
}

test.before(async () => {
  database = await newDatabase();
  main = await launch(database);
});
test.after(async () => {
  for (const server of [...servers]) await server.stop();
  for (const name of databases) await admin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
});

test('first start: setup creates the owner and the starter lists', async () => {
  let r = await stranger('GET', '/api/me');
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.needs_setup, true);
  assert.equal(r.body.needs_code, false);
  // A request that came through another machine must give the setup code.
  r = await stranger('POST', '/api/setup', config.owner, { 'X-Forwarded-For': '203.0.113.9' });
  assert.equal(r.status, 403);
  r = await owner('POST', '/api/setup', { ...config.owner, password: 'short' });
  assert.equal(r.status, 400);
  await setUp(owner);
  r = await owner('GET', '/api/me');
  assert.equal(r.body.user.role, 'owner');
  assert.equal(r.body.shop_name, 'Test Autos');
  r = await stranger('POST', '/api/setup', config.owner);
  assert.equal(r.status, 409);
  Object.assign(ids, await starterIds(owner));
});

test('no access without login, and writes need the app header', async () => {
  for (const [method, url] of [['GET', '/api/items'], ['GET', '/api/lists'], ['POST', '/api/items'], ['GET', '/api/export/items.csv'], ['GET', '/api/export/backup'], ['GET', '/api/storage']]) {
    assert.equal((await stranger(method, url)).status, 401, url);
  }
  const r = await owner('POST', '/api/lists/categories', { name: 'Evil' }, { 'X-Requested-With': 'other' });
  assert.equal(r.status, 403);
  for (const url of ['/../lib/db.js', '/%2e%2e/lib/db.js', '/lib/db.js', '/.env', '/package.json']) {
    assert.equal((await stranger('GET', url)).status, 404, url);
  }
  assert.equal((await stranger('GET', '/photos/aa/aaaaaaaaaaaaaaaaaaaaaaaa.jpg')).status, 401);
  assert.equal((await owner('GET', '/api/items/99999999999')).status, 404);
  const page = await stranger('GET', '/');
  assert.equal(page.status, 200);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) assert.equal(page.headers.get(key), value, key);
});

test('owner adds own categories, part names, cars, brands and countries', async () => {
  let r = await owner('POST', '/api/lists/categories', { name: '  Cooling   system ' });
  assert.equal(r.body.entry.name, 'Cooling system', JSON.stringify(r.body));
  ids.cooling = r.body.entry.id;
  r = await owner('POST', '/api/lists/categories', { name: 'cooling SYSTEM' });
  assert.equal(r.body.existed, true);
  assert.equal(r.body.entry.id, ids.cooling);
  r = await owner('POST', '/api/lists/partNames', { name: 'Fan motor', parent_id: ids.cooling, aliases: 'radiator fan' });
  assert.equal(r.status, 200);
  ids.fan = r.body.entry.id;
  r = await owner('POST', '/api/lists/companies', { name: 'Nissan' });
  r = await owner('POST', '/api/lists/models', { name: 'Dayz', parent_id: r.body.entry.id });
  ids.dayz = r.body.entry.id;
  assert.equal((await owner('POST', '/api/lists/models', { name: 'Orphan' })).status, 400);
  assert.equal((await owner('POST', '/api/lists/brands', { name: '   ' })).status, 400);
  assert.equal((await owner('POST', '/api/lists/brands', { name: 'x'.repeat(61) })).status, 400);
  assert.equal((await owner('POST', '/api/lists/nothing', { name: 'a' })).status, 404);
  assert.equal((await owner('POST', '/api/lists/constructor', { name: 'a' })).status, 404);
  const counted = (await owner('GET', '/api/lists?counts=1')).body;
  assert.equal(counted.categories.find((c) => c.id === ids.cooling).used, 0);
});

test('add items, with checks', async () => {
  for (const bad of [{ part_id: null }, { sell_price: '' }, { qty: '' }, { qty: '-1' }, { qty: '1.5' }, { side: 'up' }, { fitments: [] }, { fitments: [{ model_id: 99999 }] }, { brand_id: 99999 },
    { fitments: [{ model_id: ids.corolla, year_from: '2018', year_to: '2014' }] }]) {
    const r = await owner('POST', '/api/items', item(bad));
    assert.equal(r.status, 400, JSON.stringify(bad) + JSON.stringify(r.body));
  }
  let r = await owner('POST', '/api/items', item());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  ids.item = r.body.item.id;
  assert.equal(r.body.item.sku, 'P-000001');
  assert.equal(r.body.item.qty, 12);
  assert.equal(r.body.item.buy_price, 5000);
  assert.equal(typeof r.body.item.created_at, 'number');
  r = await owner('POST', '/api/items', item({ sell_price: '7000' }));
  assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal(r.body.duplicate.id, ids.item);
  assert.equal((await owner('POST', '/api/items', item({ side: 'right' }))).status, 200);
  assert.equal((await owner('POST', '/api/items', item({ fitments: [{ model_id: ids.corolla, year_from: '2018', year_to: '2020' }] }))).status, 200);
  assert.equal((await owner('POST', '/api/items', item({ force: true }))).status, 200);
  r = await owner('POST', '/api/items', item({ part_id: ids.fan, side: '', universal: true, fitments: [], qty: '0', brand_id: null, country_id: null }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  ids.universal = r.body.item.id;
  assert.equal((await owner('POST', '/api/items', item({ part_id: ids.fan, side: '', universal: true, fitments: [], brand_id: null, country_id: null }))).status, 409);
  r = await owner('POST', '/api/items', item({ part_id: ids.fan, side: '', fitments: [{ model_id: ids.dayz }, { model_id: ids.corolla, year_from: 2015 }] }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.item.fitments.length, 2);
});

test('search and filters', async () => {
  const total = async (q) => (await owner('GET', `/api/items?${q}`)).body.total;
  assert.equal(await total(''), 6);
  assert.equal(await total('q=corolla+backlight'), 4);
  assert.equal(await total('q=back+light+left'), 3);
  assert.equal(await total('q=COROLLA+2015+right'), 1);
  assert.equal(await total('q=corolla+2019'), 1);
  assert.equal(await total('q=radiator+fan'), 2);
  assert.equal(await total('q=fanmotor'), 2);
  assert.equal(await total('q=P-000001'), 1);
  assert.equal(await total('q=%25'), 0);
  assert.equal(await total('q=%5C'), 0);
  assert.equal(await total(`category=${ids.cooling}`), 2);
  assert.equal(await total(`model=${ids.dayz}`), 2); // its own item and the universal one
  assert.equal(await total(`company=${ids.toyota}`), 6);
  assert.equal(await total('stock=out'), 1);
  const page = (await owner('GET', '/api/items?per=2&page=9')).body;
  assert.equal(page.page, 3);
  assert.equal(page.items.length, 2);
});

test('renaming a list entry updates what search finds', async () => {
  assert.equal((await owner('PATCH', `/api/lists/brands/${ids.depo}`, { name: 'Depo Taiwan' })).status, 200);
  const r = await owner('GET', '/api/items?q=depo+taiwan+left');
  assert.ok(r.body.total >= 3);
  assert.equal((await owner('PATCH', `/api/lists/brands/${ids.depo}`, { name: 'fpi' })).status, 409);
  assert.equal((await owner('DELETE', `/api/lists/brands/${ids.depo}`)).status, 409);
  assert.equal((await owner('DELETE', `/api/lists/categories/${ids.cooling}`)).status, 409);
  const made = (await owner('POST', '/api/lists/categories', { name: 'Temporary' })).body.entry.id;
  await owner('POST', '/api/lists/partNames', { name: 'Temp part', parent_id: made });
  assert.equal((await owner('DELETE', `/api/lists/categories/${made}`)).status, 200);
});

test('edit keeps the quantity; stock changes are recorded and cannot go below zero', async () => {
  let r = await owner('PUT', `/api/items/${ids.item}`, item({ sell_price: '6800', qty: '999', shelf: 'C-1' }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.item.qty, 12);
  assert.equal(r.body.item.sell_price, 6800);
  const stock = (body) => owner('POST', `/api/items/${ids.item}/stock`, body);
  assert.equal((await stock({ reason: 'purchase', quantity: '10' })).body.qty, 22);
  assert.equal((await stock({ reason: 'damage', quantity: '2', note: 'broken' })).body.qty, 20);
  assert.equal((await stock({ reason: 'damage', quantity: '21' })).status, 400);
  assert.equal((await stock({ reason: 'correction', counted: '18' })).body.qty, 18);
  assert.equal((await stock({ reason: 'correction', counted: '18' })).status, 400);
  assert.equal((await stock({ reason: 'sale', quantity: '3' })).body.qty, 15);
  assert.equal((await stock({ reason: 'sale', quantity: '16' })).status, 400);
  assert.equal((await stock({ reason: 'opening', quantity: '1' })).status, 400);
  assert.equal((await stock({ reason: 'purchase', quantity: '0' })).status, 400);
  r = await owner('GET', `/api/items/${ids.item}`);
  assert.deepEqual(r.body.moves.map((m) => m.change), [-3, -2, -2, 10, 12]);
  assert.equal((await owner('GET', '/api/moves')).body.moves.length, 9); // 5 first stocks + 4 changes
});

test('photos: only real images, served to logged-in users', async () => {
  let r = await owner('POST', `/api/items/${ids.item}/photos`, jpeg);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const { id, file } = r.body;
  r = await owner('GET', `/photos/${file}`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(r.body), jpeg);
  assert.equal((await stranger('GET', `/photos/${file}`)).status, 401);
  assert.equal((await owner('GET', '/api/items')).body.items.find((i) => i.id === ids.item).photo, file);
  assert.equal((await owner('POST', `/api/items/${ids.item}/photos`, new TextEncoder().encode('<script>alert(1)</script>'))).status, 400);
  assert.equal((await owner('POST', `/api/items/${ids.item}/photos`, new Uint8Array(5 * 1024 * 1024))).status, 413);
  r = await owner('GET', '/api/storage');
  assert.deepEqual([r.body.kind, r.body.used], ['database', jpeg.length]);
  assert.equal((await owner('DELETE', `/api/items/${ids.item}/photos/${id}`)).status, 200);
  assert.equal((await owner('GET', `/photos/${file}`)).status, 404);
  for (let i = 0; i < 6; i++) assert.equal((await owner('POST', `/api/items/${ids.universal}/photos`, jpeg)).status, 200);
  assert.equal((await owner('POST', `/api/items/${ids.universal}/photos`, jpeg)).status, 400);
});

test('staff cannot see buying prices or use owner actions', async () => {
  let r = await owner('POST', '/api/users', config.staff);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await owner('POST', '/api/users', { ...config.staff, username: 'HELPER' })).status, 409);
  r = await staff('POST', '/api/login', { username: config.staff.username, password: 'wrong-password' });
  assert.equal(r.status, 401);
  r = await staff('POST', '/api/login', { username: config.staff.username.toUpperCase(), password: config.staff.password });
  assert.equal(r.status, 200);
  r = await staff('GET', `/api/items/${ids.item}`);
  assert.equal('buy_price' in r.body.item, false);
  assert.equal((await staff('GET', '/api/items')).body.items.some((i) => 'buy_price' in i), false);
  assert.equal((await staff('GET', '/api/dashboard?since=0')).body.recent.some((i) => 'buy_price' in i), false);
  r = await staff('PUT', `/api/items/${ids.item}`, item({ buy_price: '1', sell_price: '6900' }));
  assert.equal(r.status, 200);
  assert.equal((await owner('GET', `/api/items/${ids.item}`)).body.item.buy_price, 5000);
  for (const [method, url] of [['GET', '/api/users'], ['GET', '/api/storage'], ['GET', '/api/export/items.csv'], ['GET', '/api/export/backup'], ['PUT', '/api/settings'], ['POST', `/api/items/${ids.item}/hidden`], ['DELETE', `/api/lists/brands/${ids.depo}`], ['PATCH', `/api/lists/brands/${ids.depo}`]]) {
    assert.equal((await staff(method, url)).status, 403, url);
  }
  assert.equal((await staff('POST', '/api/lists/brands', { name: 'Added by staff' })).status, 200);
  const users = (await owner('GET', '/api/users')).body.users;
  await owner('PATCH', `/api/users/${users.find((u) => u.role === 'staff').id}`, { active: false });
  assert.equal((await staff('GET', '/api/items')).status, 401);
});

test('dashboard, hide and Excel file', async () => {
  let r = await owner('GET', '/api/dashboard?since=0');
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.items, 6);
  assert.equal(r.body.added_today, 6);
  assert.equal(r.body.sold_today, 3);
  assert.equal(r.body.sold_yesterday, 0);
  assert.equal(typeof r.body.value, 'number');
  assert.equal(r.body.last_backup, null);
  const tomorrow = (await owner('GET', `/api/dashboard?since=${Date.now() + 1000}`)).body;
  assert.deepEqual([tomorrow.sold_today, tomorrow.sold_yesterday], [0, 3]);
  await owner('POST', `/api/items/${ids.universal}/hidden`, { hidden: true });
  assert.equal((await owner('GET', '/api/items')).body.total, 5);
  assert.equal((await owner('GET', '/api/items?hidden=1')).body.total, 1);
  await owner('PUT', `/api/items/${ids.item}`, item({ notes: '=HYPERLINK("http://x","y")' }));
  r = await owner('GET', '/api/export/items.csv');
  const csv = r.body.toString('utf8');
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.trim().split('\r\n').length, 7);
  assert.ok(csv.includes('"\'=HYPERLINK(""http://x"",""y"")"'), 'formula is disarmed');
});

test('the view for a public website shows no private columns or hidden items', async () => {
  const rows = await query(database, 'SELECT * FROM shop_items ORDER BY id');
  assert.equal(rows.length, 5); // one item is hidden
  for (const column of ['buy_price', 'wholesale_price', 'notes', 'shelf', 'search_text', 'created_by']) assert.equal(column in rows[0], false, column);
  const first = rows[0];
  assert.deepEqual([first.code, first.part, first.brand, first.made_in], ['P-000001', 'Backlight', 'Depo Taiwan', 'Taiwan']);
  assert.deepEqual(first.cars, [{ company: 'Toyota', model: 'Corolla', year_from: 2014, year_to: 2017 }]);
  assert.ok(Array.isArray(first.photos));
});

test('a backup file can be restored into an empty database', async () => {
  const r = await owner('GET', '/api/export/backup');
  assert.equal(r.status, 200);
  const backup = JSON.parse(r.body.toString('utf8'));
  assert.equal(backup.tables.items.length, 6);
  assert.equal(backup.tables.users.length, 2);
  assert.equal(r.body.toString('utf8').includes('pass_hash'), false);
  assert.ok((await owner('GET', '/api/dashboard?since=0')).body.last_backup);

  const file = path.join(os.tmpdir(), `ap-backup-${crypto.randomBytes(4).toString('hex')}.json`);
  fs.writeFileSync(file, r.body);
  const copy = await newDatabase();
  const env = { ...cleanEnv(), DATABASE_URL: copy };
  const run = (script, args = [], input = '') => execFileSync(NODE, [path.join(ROOT, 'scripts', script), ...args], { env, input, encoding: 'utf8', stdio: 'pipe' });
  assert.match(run('restore.js', [file]), /Restored 6 items/);
  const password = secret();
  assert.match(run('reset-password.js', [], `${password}\n`), /Done/);
  assert.throws(() => run('restore.js', [file]), (err) => /not empty/.test(err.stderr));
  fs.rmSync(file);

  const restored = await launch(copy);
  const call = client(() => restored.base);
  assert.equal((await call('POST', '/api/login', { username: 'owner', password: config.owner.password })).status, 401);
  assert.equal((await call('POST', '/api/login', { username: 'owner', password })).status, 200);
  assert.equal((await call('GET', '/api/items')).body.total, 5);
  assert.equal((await call('GET', '/api/items?q=depo+taiwan+left')).body.total >= 2, true);
  const added = await call('POST', '/api/items', item({ part_id: ids.fan, side: 'right' }));
  assert.equal(added.status, 200, JSON.stringify(added.body)); // numbering carries on
  assert.ok(added.body.item.id > ids.universal);
  await restored.stop();
});

test('data is still there after a restart, and the password can be changed', async () => {
  await main.stop();
  main = await launch(database);
  assert.equal((await owner('GET', '/api/items')).body.total, 5);
  let r = await owner('POST', '/api/password', { current: 'nope-nope', next: config.owner.password });
  assert.equal(r.status, 400);
  r = await owner('POST', '/api/password', { current: config.owner.password, next: `${config.owner.password}-2` });
  assert.equal(r.status, 200);
  await owner('POST', '/api/logout');
  assert.equal((await owner('GET', '/api/items')).status, 401);
  r = await owner('POST', '/api/login', { username: config.owner.username, password: `${config.owner.password}-2` });
  assert.equal(r.status, 200);
  assert.doesNotMatch(main.output, /TypeError|SyntaxError|error:/);
});

test('many clicks at the same moment: stock is never oversold and nothing is doubled', async () => {
  const made = await owner('POST', '/api/items', item({ part_id: ids.fan, side: 'left', qty: '5' }));
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const id = made.body.item.id;
  const sales = await Promise.all(Array.from({ length: 20 }, () => owner('POST', `/api/items/${id}/stock`, { reason: 'sale', quantity: '1' })));
  assert.equal(sales.filter((r) => r.status === 200).length, 5);
  assert.equal(sales.filter((r) => r.status === 400).length, 15);
  assert.equal((await owner('GET', `/api/items/${id}`)).body.item.qty, 0);

  const same = await Promise.all(Array.from({ length: 6 }, () => owner('POST', '/api/items', item({ part_id: ids.fan, side: 'right', qty: '1' }))));
  assert.deepEqual(same.map((r) => r.status).sort(), [200, 409, 409, 409, 409, 409]);

  const names = await Promise.all(Array.from({ length: 6 }, () => owner('POST', '/api/lists/brands', { name: 'Twice' })));
  assert.deepEqual(names.map((r) => r.status), [200, 200, 200, 200, 200, 200]);
  assert.equal(new Set(names.map((r) => r.body.entry.id)).size, 1);
});

test('password guessing is slowed down', async () => {
  const tries = await Promise.all(Array.from({ length: 12 }, () => stranger('POST', '/api/login', { username: 'someone', password: 'guess-guess' })));
  assert.equal(tries.filter((r) => r.status === 401).length, 8);
  assert.equal(tries.filter((r) => r.status === 429).length, 4);
});

test('online, creating the owner needs the secret SETUP_CODE', async () => {
  const url = await newDatabase();
  const from = (ip) => ({ 'X-Forwarded-For': ip, 'X-Forwarded-Proto': 'https' });

  let server = await launch(url, { VERCEL: '1' });
  let call = client(() => server.base);
  assert.equal((await call('GET', '/api/me')).body.needs_code, true);
  assert.equal((await call('GET', '/api/me')).body.code_ready, false);
  let r = await call('POST', '/api/setup', { ...config.owner, code: '123456' });
  assert.equal(r.status, 403);
  assert.match(r.body.error, /SETUP_CODE/); // the printed code does not count online
  await server.stop();

  server = await launch(url, { VERCEL: '1', SETUP_CODE: 'short' });
  r = await call('POST', '/api/setup', { ...config.owner, code: 'short' });
  assert.match(r.body.error, /too short/);
  await server.stop();

  const code = secret();
  server = await launch(url, { VERCEL: '1', SETUP_CODE: code });
  for (let i = 0; i < 8; i++) assert.equal((await call('POST', '/api/setup', { ...config.owner, code: 'wrong-code' }, from('203.0.113.5'))).status, 403);
  assert.equal((await call('POST', '/api/setup', { ...config.owner, code }, from('203.0.113.5'))).status, 429);
  r = await call('POST', '/api/setup', { ...config.owner, code }, from('203.0.113.6'));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict.*Secure/);
  await server.stop();

  // No SETUP_CODE: the Vercel Project ID is the code. With SETUP_CODE, only SETUP_CODE counts.
  const other = await newDatabase();
  server = await launch(other, { VERCEL: '1', VERCEL_PROJECT_ID: 'prj_TestProjectId123', SETUP_CODE: code });
  assert.equal((await call('POST', '/api/setup', { ...config.owner, code: 'prj_TestProjectId123' }, from('203.0.113.7'))).status, 403);
  await server.stop();
  server = await launch(other, { VERCEL: '1', VERCEL_PROJECT_ID: 'prj_TestProjectId123' });
  assert.equal((await call('GET', '/api/me')).body.code_ready, true);
  assert.equal((await call('POST', '/api/setup', { ...config.owner, code: 'prj_wrong' }, from('203.0.113.8'))).status, 403);
  assert.equal((await call('POST', '/api/setup', { ...config.owner, code: ' prj_TestProjectId123 ' }, from('203.0.113.8'))).status, 200);
  await server.stop();
});

test('without a database address the app says what is missing', async () => {
  const { createApp } = require('../lib/app');
  const http = require('node:http');
  const server = http.createServer(createApp({ env: {} }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/me`);
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /DATABASE_URL/);
  server.close();
});

test('when database photo space is full, items can still be saved', async () => {
  const url = await newDatabase();
  const server = await launch(url, { DB_PHOTO_LIMIT_MB: '0.00003' }); // about 31 bytes
  const call = client(() => server.base);
  await setUp(call);
  const own = await starterIds(call);
  const made = await call('POST', '/api/items', item({ part_id: own.backlight, brand_id: own.depo, country_id: own.taiwan, fitments: [{ model_id: own.corolla }] }));
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.equal((await call('POST', `/api/items/${made.body.item.id}/photos`, jpeg)).status, 200);
  assert.equal((await call('POST', `/api/items/${made.body.item.id}/photos`, jpeg)).status, 507);
  assert.equal((await call('POST', `/api/items/${made.body.item.id}/stock`, { reason: 'purchase', quantity: 1 })).status, 200);
  await server.stop();
});

test('storage keys without a bucket name leave photos in the database', async () => {
  const url = await newDatabase();
  const server = await launch(url, { AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:9', AWS_ACCESS_KEY_ID: 'x', AWS_SECRET_ACCESS_KEY: 'x' });
  const call = client(() => server.base);
  await setUp(call);
  const own = await starterIds(call);
  const made = await call('POST', '/api/items', item({ part_id: own.backlight, brand_id: own.depo, country_id: own.taiwan, fitments: [{ model_id: own.corolla }] }));
  assert.equal((await call('POST', `/api/items/${made.body.item.id}/photos`, jpeg)).status, 200);
  assert.equal((await call('GET', '/api/storage')).body.kind, 'database');
  await server.stop();
});

test('with file storage set up, photos are kept there and not in the database', { skip: !process.env.S3_TEST_ENDPOINT && 'set S3_TEST_ENDPOINT' }, async () => {
  const s3 = {
    AWS_ENDPOINT_URL_S3: process.env.S3_TEST_ENDPOINT, AWS_ACCESS_KEY_ID: process.env.S3_TEST_KEY || 'test',
    AWS_SECRET_ACCESS_KEY: process.env.S3_TEST_SECRET || 'test', AWS_REGION: 'us-east-1', S3_BUCKET: `photos-${crypto.randomBytes(4).toString('hex')}`,
  };
  const { AwsClient } = require('aws4fetch');
  const aws = new AwsClient({ accessKeyId: s3.AWS_ACCESS_KEY_ID, secretAccessKey: s3.AWS_SECRET_ACCESS_KEY, service: 's3', region: s3.AWS_REGION });
  assert.equal((await aws.fetch(`${s3.AWS_ENDPOINT_URL_S3}/${s3.S3_BUCKET}`, { method: 'PUT' })).status, 200);
  const stored = async (file) => (await aws.fetch(`${s3.AWS_ENDPOINT_URL_S3}/${s3.S3_BUCKET}/${file}`)).status;

  const url = await newDatabase();
  const server = await launch(url, s3);
  const call = client(() => server.base);
  await setUp(call);
  const own = await starterIds(call);
  const made = await call('POST', '/api/items', item({ part_id: own.backlight, brand_id: own.depo, country_id: own.taiwan, fitments: [{ model_id: own.corolla }] }));
  const photo = await call('POST', `/api/items/${made.body.item.id}/photos`, jpeg);
  assert.equal(photo.status, 200, JSON.stringify(photo.body) + server.output);
  assert.equal(await stored(photo.body.file), 200);
  assert.deepEqual((await query(url, 'SELECT data FROM photos'))[0].data, null);
  const served = await call('GET', `/photos/${photo.body.file}`);
  assert.deepEqual(new Uint8Array(served.body), jpeg);
  assert.equal((await call('GET', '/api/storage')).body.kind, 'storage');
  assert.equal((await call('DELETE', `/api/items/${made.body.item.id}/photos/${photo.body.id}`)).status, 200);
  assert.equal(await stored(photo.body.file), 404);
  await server.stop();
});

test('vercel.json sends the same safety headers as the server', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));
  assert.deepEqual(headers, SECURITY_HEADERS);
});

test('a database address added with a prefix is used too', async () => {
  const database = await newDatabase();
  const server = await launch('', { STORAGE_DATABASE_URL: database });
  const call = client(() => server.base);
  assert.equal((await call('GET', '/api/me')).body.needs_setup, true);
  await server.stop();
});

test('center side, the “already added” list, and no double made by editing', async () => {
  const url = await newDatabase();
  const server = await launch(url);
  const call = client(() => server.base);
  await setUp(call);
  const own = await starterIds(call);
  const otherBrand = (await call('POST', '/api/lists/brands', { name: 'Other Make' })).body.entry.id;
  const make = (extra) => item({ part_id: own.backlight, brand_id: own.depo, country_id: own.taiwan, fitments: [{ model_id: own.corolla, year_from: '2015' }], ...extra });
  const add = (extra) => call('POST', '/api/items', make(extra));
  const similar = async (more = '', year = 2015) => (await call('GET', `/api/items/similar?part_id=${own.backlight}&car=${own.corolla}:${year}:${year}${more}`)).body.items;

  const left = (await add()).body.item;
  const right = (await add({ side: 'right' })).body.item;
  const centre = await add({ side: 'center' });
  assert.equal(centre.status, 200, JSON.stringify(centre.body));
  assert.equal((await add({ side: 'center' })).status, 409);
  for (const word of ['center', 'centre']) assert.equal((await call('GET', `/api/items?q=${word}`)).body.total, 1, word);

  // A field left empty cannot prove that two items are different; a filled one can.
  for (const blank of [{ brand_id: null, country_id: null }, { position: 'rear' }, { part_number: 'AB-1' }, { colour: 'Red' }]) {
    assert.equal((await add(blank)).status, 409, JSON.stringify(blank));
  }
  const second = await add({ brand_id: otherBrand });
  assert.equal(second.status, 200, JSON.stringify(second.body));

  let list = await similar('&side=left');
  assert.equal(list.length, 4);
  assert.deepEqual(list.filter((i) => i.same).map((i) => i.side), ['left', 'left']); // no brand chosen yet: either could be it
  list = await similar(`&side=left&brand_id=${own.depo}`);
  assert.deepEqual(list.filter((i) => i.same).map((i) => i.id), [left.id]);
  assert.equal(list[0].brand, 'Depo');
  assert.equal((await similar(`&side=left&brand_id=${own.depo}&except=${left.id}`)).some((i) => i.same), false);
  assert.equal((await similar('&side=left', 2019)).length, 0); // another year of the car
  // The form sends 0 for a year that is not filled in (yet).
  for (const years of ['2015:0', '0:0', '0:2015']) {
    const r = await call('GET', `/api/items/similar?part_id=${own.backlight}&side=left&car=${own.corolla}:${years}`);
    assert.equal(r.status, 200, years);
    assert.equal(r.body.items.length, 4, years);
  }
  assert.equal((await client(() => server.base)('GET', `/api/items/similar?part_id=${own.backlight}`)).status, 401);

  // Editing the right one into a second left one asks first, and changes nothing until confirmed.
  let r = await call('PUT', `/api/items/${right.id}`, make({ side: 'left' }));
  assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal(r.body.duplicate.id, left.id);
  assert.equal((await call('GET', `/api/items/${right.id}`)).body.item.side, 'right');
  assert.equal((await call('PUT', `/api/items/${right.id}`, make({ side: 'left', force: true }))).status, 200);
  // Saved on purpose: a later price change does not ask again.
  assert.equal((await call('PUT', `/api/items/${right.id}`, make({ side: 'left', sell_price: '7000' }))).status, 200);

  assert.equal((await call('POST', '/api/users', config.staff)).status, 200);
  const worker = client(() => server.base);
  assert.equal((await worker('POST', '/api/login', { username: config.staff.username, password: config.staff.password })).status, 200);
  const seen = (await worker('GET', `/api/items/similar?part_id=${own.backlight}&car=${own.corolla}:2015:2015`)).body.items;
  assert.equal(seen.length, 4);
  assert.equal(seen.some((i) => 'buy_price' in i), false);
  await server.stop();
});

async function freshShop() {
  const url = await newDatabase();
  const server = await launch(url);
  const call = client(() => server.base);
  await setUp(call);
  const own = await starterIds(call);
  const make = (extra) => item({ part_id: own.backlight, brand_id: own.depo, country_id: own.taiwan, fitments: [{ model_id: own.corolla, year_from: '2015' }], ...extra });
  return { url, server, call, own, make, visitor: client(() => server.base) };
}
const siteSettings = { open: true, cod: true, whatsapp: '0300 1234567', phone: '', address: 'Main Road', hours: '', delivery: '250' };
const customer = { name: 'Test Customer', phone: '0321-7654321', city: 'Lahore', address: 'House 1' };
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

test('website: closed until opened, and shows nothing private', async () => {
  const { server, call, own, make, visitor } = await freshShop();
  const made = (await call('POST', '/api/items', make({ notes: 'secretnote', shelf: 'Z-99', wholesale_price: '5500', qty: '3' }))).body.item;
  const photo = (await call('POST', `/api/items/${made.id}/photos`, jpeg)).body.file;
  for (const url of ['/api/shop', '/api/shop/items', `/api/shop/items/${made.id}`, '/api/shop/cart?ids=1']) assert.equal((await visitor('GET', url)).status, 403, url);
  assert.equal((await visitor('POST', '/api/shop/orders', { ...customer, lines: [{ item_id: made.id, qty: 1 }] })).status, 403);
  assert.equal((await visitor('GET', `/photos/${photo}`)).status, 401);
  assert.equal((await call('GET', '/api/shop')).status, 200); // the shop itself can look
  assert.equal((await call('PUT', '/api/settings/shop', { ...siteSettings, whatsapp: '' })).status, 400);
  const saved = await call('PUT', '/api/settings/shop', siteSettings);
  assert.deepEqual([saved.status, saved.body.whatsapp, saved.body.delivery], [200, '923001234567', 250]);

  assert.equal((await visitor('GET', `/photos/${photo}`)).status, 200);
  const menu = (await visitor('GET', '/api/shop')).body;
  assert.deepEqual([menu.categories.length, menu.models[0].name, menu.models[0].year_from], [1, 'Corolla', 2015]);
  const list = (await visitor('GET', `/api/shop/items?model=${own.corolla}&year=2015&side=left&q=back+light`)).body;
  assert.equal(list.total, 1);
  assert.equal((await visitor('GET', `/api/shop/items?model=${own.corolla}&year=2019`)).body.total, 0);
  const one = (await visitor('GET', `/api/shop/items/${made.id}`)).body.item;
  assert.deepEqual([one.price, one.left, one.photos], [6500, 3, [photo]]);
  for (const text of [JSON.stringify(list), JSON.stringify(one), JSON.stringify(menu)]) assert.doesNotMatch(text, /secretnote|Z-99|5500|5000|buy_price|search_text|"qty"/);
  for (const q of ['secretnote', 'Z-99']) {
    assert.equal((await visitor('GET', `/api/shop/items?q=${q}`)).body.total, 0, `a visitor must not find ${q}`);
    assert.equal((await call('GET', `/api/items?q=${q}`)).body.total, 1);
  }
  await call('POST', `/api/items/${made.id}/hidden`, { hidden: true });
  assert.equal((await visitor('GET', `/api/shop/items/${made.id}`)).status, 404);
  assert.equal((await visitor('GET', `/photos/${photo}`)).status, 401);
  await server.stop();
});

test('orders: the price is ours, stock moves on confirm and comes back on cancel', async () => {
  const { server, call, make, visitor } = await freshShop();
  const left = (await call('POST', '/api/items', make({ qty: '3' }))).body.item;
  await call('PUT', '/api/settings/shop', siteSettings);
  const order = (lines, extra) => visitor('POST', '/api/shop/orders', { ...customer, lines, ...extra });
  const qty = async () => (await call('GET', `/api/items/${left.id}`)).body.item.qty;
  assert.equal((await order([{ item_id: left.id, qty: 1 }], { phone: '123' })).status, 400);
  assert.equal((await order([{ item_id: left.id, qty: 4 }])).status, 409);
  assert.equal((await order([{ item_id: left.id, qty: 1 }], { expected: 1 })).status, 409);
  assert.equal((await order([])).status, 400);
  let r = await order([{ item_id: left.id, qty: 2, price: 1 }], { expected: 13000 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.total, 13250);
  const seen = (await visitor('GET', `/api/shop/orders/${r.body.token}`)).body.order;
  assert.equal(seen.status, 'new');
  assert.doesNotMatch(JSON.stringify(seen), /House 1|7654321|Test Customer/);
  assert.equal((await visitor('GET', '/api/orders')).status, 401);
  assert.equal((await order([{ item_id: left.id, qty: 2 }])).status, 200);
  assert.equal(await qty(), 3);

  const [second, first] = (await call('GET', '/api/orders?q=0321')).body.orders;
  assert.equal(first.phone, '923217654321');
  const move = (o, status) => call('POST', `/api/orders/${o.id}/status`, { status });
  const both = await Promise.all([move(first, 'confirmed'), move(second, 'confirmed'), move(first, 'confirmed')]);
  assert.deepEqual(both.map((x) => x.status).sort(), [200, 409, 409]); // 3 in stock: only one order of 2 fits, and only once
  assert.equal(await qty(), 1);
  const done = both[0].status === 200 || both[2].status === 200 ? first : second;
  assert.equal((await move(done, 'new')).status, 409);
  assert.equal((await move(done, 'sent')).status, 200);
  let report = (await call('GET', `/api/reports?from=${today}&to=${today}`)).body;
  assert.deepEqual([report.pieces, report.money, report.profit, report.bills.website], [2, 13000, 3000, 1]);
  assert.equal((await move(done, 'cancelled')).status, 200);
  assert.equal((await move(done, 'cancelled')).status, 409);
  assert.equal(await qty(), 3);
  report = (await call('GET', `/api/reports?from=${today}&to=${today}`)).body;
  assert.deepEqual([report.pieces, report.money, report.profit], [0, 0, 0]);
  const tries = await Promise.all(Array.from({ length: 8 }, () => order([{ item_id: left.id, qty: 1 }])));
  assert.ok(tries.some((x) => x.status === 429));
  await server.stop();
});

test('bills: stock, discount, reports and profit; staff never see profit', async () => {
  const { server, call, make } = await freshShop();
  const left = (await call('POST', '/api/items', make({ qty: '5' }))).body.item;
  const right = (await call('POST', '/api/items', make({ side: 'right', qty: '1', buy_price: '' }))).body.item;
  const bill = (body) => call('POST', '/api/orders', body);
  assert.equal((await bill({ lines: [{ item_id: left.id, qty: 1 }, { item_id: right.id, qty: 2 }] })).status, 409);
  assert.equal((await call('GET', `/api/items/${left.id}`)).body.item.qty, 5); // all or nothing
  assert.equal((await bill({ lines: [{ item_id: left.id, qty: 1 }], discount: 9999 })).status, 400);
  const r = await bill({ lines: [{ item_id: left.id, qty: 1, price: 6000 }, { item_id: left.id, qty: 1, price: 6000 }, { item_id: right.id, qty: 1 }], discount: 500 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.order.total, r.body.order.lines.length, r.body.order.status], [18000, 2, 'delivered']);
  // Changing the item later does not change the bill or the report.
  await call('PUT', `/api/items/${left.id}`, make({ sell_price: '9000' }));
  await call('POST', `/api/items/${left.id}/stock`, { reason: 'sale', quantity: 1 });
  const report = (await call('GET', `/api/reports?from=${today}&to=${today}`)).body;
  assert.deepEqual([report.pieces, report.money, report.profit, report.profit_pieces], [4, 27000, 1000 * 2 + 4000 - 500, 3]);
  assert.equal(report.parts[0].id, left.id);
  assert.equal(report.forecast.ready, false);
  await call('POST', '/api/users', config.staff);
  const worker = client(() => server.base);
  await worker('POST', '/api/login', { username: config.staff.username, password: config.staff.password });
  const theirs = await worker('GET', `/api/reports?from=${today}&to=${today}`);
  assert.equal(theirs.status, 200);
  assert.doesNotMatch(JSON.stringify(theirs.body), /profit|cost/);
  assert.equal('cost' in (await worker('GET', '/api/moves')).body.moves[0], false);
  assert.equal((await worker('GET', '/api/settings/shop')).status, 403);
  await server.stop();
});

test('estimate for tomorrow after a week of sales', async () => {
  const { url, server, call, make } = await freshShop();
  const { id } = (await call('POST', '/api/items', make({ qty: '50' }))).body.item;
  await query(url, `INSERT INTO stock_moves (item_id, change, qty_after, reason, created_at, price) SELECT ${id}, -2, 1, 'sale', ${Date.now()} - d * 86400000::bigint, 1000 FROM generate_series(1, 10) d`);
  const { forecast } = (await call('GET', '/api/dashboard?since=0')).body;
  assert.deepEqual([forecast.ready, forecast.pieces, forecast.money], [true, 2, 2000]);
  await server.stop();
});

test('missing parts for a car', async () => {
  const { server, call, own, make } = await freshShop();
  await call('POST', '/api/items', make());
  const all = (await call('GET', '/api/missing')).body;
  assert.equal(all.cars.find((c) => c.id === own.corolla).added, 1);
  const get = async (year = '') => (await call('GET', `/api/missing?model=${own.corolla}&year=${year}`)).body.parts;
  assert.equal((await get()).length, all.total);
  assert.equal((await get()).find((p) => p.id === own.backlight).lacks, 'right');
  assert.equal((await get()).find((p) => p.name === 'Radiator').sides.length, 0);
  assert.equal((await get('2019')).find((p) => p.id === own.backlight).sides.length, 0);
  await server.stop();
});

test('list from Excel: trial saves nothing, then rows are added and doubles skipped', async () => {
  const { server, call } = await freshShop();
  const rows = [
    { category: 'Body', part: 'Backlight', cars: 'Toyota Corolla 2014-2017', side: 'LH', brand: 'Depo', country: 'Taiwan', sell_price: 'Rs. 6,500/-', buy_price: '5000', qty: '4' },
    { category: 'Body', part: 'Backlight', cars: 'Toyota Corolla 2014-2017', side: 'left', brand: 'Depo', country: 'Taiwan', sell_price: '6500', qty: '4' },
    { category: 'Cooling', part: 'Fan motor', cars: 'Changan Alsvin; Honda City 2021', sell_price: '9000.00', qty: '' },
    { category: 'Wiper', part: 'Wiper blade', cars: 'All cars', unit: 'pair', sell_price: '800', qty: '10' },
    { category: 'Body', part: 'Bumper', cars: 'Toyota Corolla', side: 'upside', sell_price: '1' },
    { category: 'NeverSaved', part: 'X', cars: 'Toyota Corolla', sell_price: '' },
  ];
  let r = await call('POST', '/api/import', { rows, trial: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.results.map((x) => x.status), ['added', 'added', 'added', 'added', 'error', 'error']);
  assert.deepEqual(r.body.names.map((n) => n.name).sort(), ['Alsvin', 'Changan', 'Cooling', 'Fan motor']);
  assert.equal((await call('GET', '/api/items')).body.total, 0);
  assert.equal((await call('GET', '/api/lists')).body.categories.some((c) => c.name === 'Cooling'), false);
  r = await call('POST', '/api/import', { rows });
  assert.deepEqual(r.body.results.map((x) => x.status), ['added', 'double', 'added', 'added', 'error', 'error']);
  const { items } = (await call('GET', '/api/items')).body;
  assert.equal(items.length, 3);
  const light = items.find((i) => i.part === 'Backlight');
  assert.deepEqual([light.sku, light.sell_price, light.buy_price, light.qty, light.fitments[0].year_to], ['P-000001', 6500, 5000, 4, 2017]);
  assert.equal(items.find((i) => i.part === 'Fan motor').fitments.length, 2);
  assert.equal((await call('GET', '/api/lists')).body.categories.some((c) => c.name === 'NeverSaved'), false);
  assert.equal((await call('POST', '/api/import', { rows: Array(51).fill(rows[0]) })).status, 400);
  await server.stop();
});

test('second owner: full rights, but cannot lock out the first', async () => {
  const { server, call } = await freshShop();
  assert.equal((await call('POST', '/api/users', { ...config.staff, role: 'boss' })).status, 400);
  await call('POST', '/api/users', config.staff);
  const users = (await call('GET', '/api/users')).body.users;
  const [first, other] = users;
  const worker = client(() => server.base);
  await worker('POST', '/api/login', { username: config.staff.username, password: config.staff.password });
  assert.equal((await worker('PATCH', `/api/users/${other.id}`, { role: 'owner' })).status, 403);
  assert.equal((await call('PATCH', `/api/users/${other.id}`, { role: 'owner' })).status, 200);
  assert.equal((await worker('GET', '/api/users')).status, 200);
  for (const change of [{ password: secret() }, { active: false }, { role: 'staff' }]) assert.equal((await worker('PATCH', `/api/users/${first.id}`, change)).status, 403);
  assert.equal((await call('PATCH', `/api/users/${first.id}`, { active: false })).status, 403);
  assert.equal((await call('PATCH', `/api/users/${other.id}`, { active: false })).status, 200);
  assert.equal((await worker('GET', '/api/items')).status, 401);
  await server.stop();
});
