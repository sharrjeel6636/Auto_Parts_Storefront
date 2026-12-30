// Every request under /api and /photos. Vercel reaches this through api/index.js,
// your own computer through local.js.
'use strict';

const crypto = require('node:crypto');

const database = require('./db');
const auth = require('./auth');
const lists = require('./lists');
const items = require('./items');
const photos = require('./photos');
const download = require('./export');
const { HttpError, readJson, readBody, text, name, whole } = require('./util');

const APP_ID = 'autoparts-admin';
const PHOTO = /^\/photos\/([a-f0-9]{2}\/[a-f0-9]{24}\.(?:jpg|png|webp))$/;

// vercel.json repeats these for the screens, which Vercel serves by itself.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

const isThisComputer = (req) => {
  const from = req.socket.remoteAddress || '';
  const host = String(req.headers.host || '').replace(/:\d+$/, '');
  return (from === '::1' || from.startsWith('127.') || from.startsWith('::ffff:127.'))
    && !req.headers['x-forwarded-for'] && ['localhost', '127.0.0.1', '[::1]'].includes(host);
};

const sameText = (a, b) => crypto.timingSafeEqual(
  crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

/** The number in the address, for example /api/items/12. */
function idFrom(value) {
  const id = Number(value);
  if (id > 2147483647) throw new HttpError(404, 'Not found.');
  return id;
}

/**
 * Returns the request handler. `setupCode` is the code printed by local.js;
 * online it is SETUP_CODE, or else the Vercel Project ID.
 */
function createApp({ env = process.env, setupCode } = {}) {
  let db = null;
  const store = photos.fileStorage(env);

  async function connect() {
    const url = database.databaseUrl(env);
    if (!url) throw new HttpError(503, 'The database is not connected yet. Add DATABASE_URL (Neon) in the hosting settings, then redeploy.');
    db ||= database.open(url, env);
    try {
      await db.ready();
    } catch (err) {
      console.error('Database:', err.message);
      throw new HttpError(503, 'Cannot reach the database. Wait a few seconds and try again. If it keeps happening, check DATABASE_URL.');
    }
  }

  const shopName = async () => (await db.get("SELECT value FROM settings WHERE key = 'shop_name'"))?.value || 'Auto Parts';
  const setSetting = (handle, key, value) => handle.run(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value);
  const hasUsers = async (handle = db) => !!(await handle.get('SELECT 1 FROM users LIMIT 1'));
  // Online, anyone can reach the first screen, so creating the owner always needs the code.
  const needsCode = (req) => !!env.VERCEL || !isThisComputer(req);
  const chosenCode = () => String(env.SETUP_CODE || '').trim();
  // Online the Vercel Project ID (only the account owner sees it) works when no SETUP_CODE is set.
  const setupSecret = () => chosenCode() || (env.VERCEL ? env.VERCEL_PROJECT_ID : setupCode) || '';

  const routes = [];
  const route = (method, pattern, access, handler) => routes.push({ method, pattern, access, handler });
  const id = (m) => idFrom(m[1]);

  // ---------- open to everyone ----------
  route('GET', /^\/api\/me$/, 'open', async ({ req, user }) => {
    const setup = !(await hasUsers());
    const needs_code = setup && needsCode(req);
    return { user, shop_name: await shopName(), needs_setup: setup, needs_code, code_ready: !needs_code || !!setupSecret() };
  });

  route('POST', /^\/api\/setup$/, 'open', async ({ req, res, body }) => {
    const exists = () => new HttpError(409, 'The owner account already exists. Please log in.');
    if (await hasUsers()) throw exists();
    if (needsCode(req)) {
      const chosen = chosenCode();
      if (chosen && chosen.length < 8) throw new HttpError(403, 'SETUP_CODE is too short. Use at least 8 characters, then redeploy.');
      const expected = setupSecret();
      if (!expected) throw new HttpError(403, 'First add SETUP_CODE (a secret of your choice) in the hosting settings, then redeploy.');
      await auth.countTry(db, req, 'setup');
      if (!sameText(String(body.code || '').trim(), expected)) throw new HttpError(403, 'Wrong setup code.');
      await auth.clearTries(db, req, 'setup');
    }
    const shop = name(body.shop_name, 'Shop name', 40);
    const person = name(body.name, 'Your name', 40);
    const username = name(body.username, 'User name', 30);
    const hash = await auth.hashPassword(auth.newPassword(body.password));
    const userId = await db.tx(async (tx) => {
      await tx.run('SELECT pg_advisory_xact_lock(2, 0)'); // only one owner can be created
      if (await hasUsers(tx)) throw exists();
      await setSetting(tx, 'shop_name', shop);
      const made = await tx.get(
        "INSERT INTO users (username, name, role, pass_hash, created_at) VALUES (?, ?, 'owner', ?, ?) RETURNING id",
        username, person, hash, Date.now());
      if (!(await tx.get('SELECT 1 FROM categories LIMIT 1'))) await lists.addStarterLists(tx);
      return made.id;
    });
    res.setHeader('Set-Cookie', auth.cookieHeader(req, await auth.createSession(db, userId)));
    return { ok: true };
  });

  route('POST', /^\/api\/login$/, 'open', async ({ req, res, body }) => {
    const username = text(body.username, 'User name', { max: 30 });
    await auth.countTry(db, req, username);
    const user = await db.get('SELECT * FROM users WHERE username = ? AND active = 1', username);
    const ok = user ? await auth.checkPassword(body.password, user.pass_hash) : false;
    if (!ok) throw new HttpError(401, 'Wrong user name or password.');
    await auth.clearTries(db, req, username);
    res.setHeader('Set-Cookie', auth.cookieHeader(req, await auth.createSession(db, user.id)));
    return { ok: true };
  });

  route('POST', /^\/api\/logout$/, 'open', async ({ req, res }) => {
    await auth.endSession(db, req);
    res.setHeader('Set-Cookie', auth.cookieHeader(req, null));
    return { ok: true };
  });

  // ---------- staff and owner ----------
  route('POST', /^\/api\/password$/, 'user', async ({ req, user, body }) => {
    const row = await db.get('SELECT pass_hash FROM users WHERE id = ?', user.id);
    await auth.countTry(db, req, user.username);
    if (!(await auth.checkPassword(body.current, row.pass_hash))) throw new HttpError(400, 'Your current password is not right.');
    await auth.clearTries(db, req, user.username);
    await db.run('UPDATE users SET pass_hash = ? WHERE id = ?', await auth.hashPassword(auth.newPassword(body.next)), user.id);
    await auth.endOtherSessions(db, user.id, req);
    return { ok: true };
  });

  route('GET', /^\/api\/lists$/, 'user', ({ url }) => lists.all(db, { counts: url.searchParams.get('counts') === '1' }));
  route('POST', /^\/api\/lists\/(\w+)$/, 'user', ({ match, body }) => lists.add(db, match[1], body));
  route('PATCH', /^\/api\/lists\/(\w+)\/(\d+)$/, 'owner', async ({ match, body }) => ({ entry: await lists.update(db, match[1], idFrom(match[2]), body) }));
  route('DELETE', /^\/api\/lists\/(\w+)\/(\d+)$/, 'owner', async ({ match }) => { await lists.remove(db, match[1], idFrom(match[2])); return { ok: true }; });

  route('GET', /^\/api\/items$/, 'user', ({ url, user }) => items.list(db, url.searchParams, user));
  route('POST', /^\/api\/items$/, 'user', async ({ body, user }) => ({ item: await items.get(db, await items.create(db, body, user), user) }));
  route('GET', /^\/api\/items\/(\d+)$/, 'user', async ({ match, user }) => ({ item: await items.get(db, id(match), user), moves: await items.moves(db, id(match), 20) }));
  route('PUT', /^\/api\/items\/(\d+)$/, 'user', async ({ match, body, user }) => { await items.update(db, id(match), body, user); return { item: await items.get(db, id(match), user) }; });
  route('POST', /^\/api\/items\/(\d+)\/hidden$/, 'owner', async ({ match, body }) => { await items.setHidden(db, id(match), !!body.hidden); return { ok: true }; });
  route('POST', /^\/api\/items\/(\d+)\/stock$/, 'user', async ({ match, body, user }) => ({ qty: await items.moveStock(db, id(match), body, user) }));
  route('POST', /^\/api\/items\/(\d+)\/photos$/, 'upload', async ({ req, match }) => photos.add(db, store, env, id(match), await readBody(req, photos.MAX_SIZE)));
  route('DELETE', /^\/api\/items\/(\d+)\/photos\/(\d+)$/, 'user', async ({ match }) => { await photos.remove(db, store, id(match), idFrom(match[2])); return { ok: true }; });
  route('GET', /^\/api\/moves$/, 'user', async () => ({ moves: await items.moves(db, null, 50) }));

  route('GET', /^\/api\/dashboard$/, 'user', async ({ url, user }) => ({
    ...(await items.dashboard(db, whole(url.searchParams.get('since'), 'since', { max: 9e15 }) || 0, user)),
    last_backup: (await db.get("SELECT value FROM settings WHERE key = 'last_backup'"))?.value || null,
  }));

  route('GET', /^\/api\/items\/similar$/, 'user', async ({ url, user }) => ({ items: await items.similar(db, url.searchParams, user) }));

  // ---------- owner only ----------
  route('PUT', /^\/api\/settings$/, 'owner', async ({ body }) => {
    await setSetting(db, 'shop_name', name(body.shop_name, 'Shop name', 40));
    return { ok: true };
  });
  route('GET', /^\/api\/storage$/, 'owner', () => photos.usage(db, store, env));
  route('GET', /^\/api\/users$/, 'owner', async () => ({ users: await db.all('SELECT id, username, name, role, active FROM users ORDER BY id') }));
  route('POST', /^\/api\/users$/, 'owner', async ({ body }) => {
    const person = name(body.name, 'Name', 40);
    const username = name(body.username, 'User name', 30);
    const hash = await auth.hashPassword(auth.newPassword(body.password));
    const { changes } = await db.run(
      "INSERT INTO users (username, name, role, pass_hash, created_at) VALUES (?, ?, 'staff', ?, ?) ON CONFLICT (username) DO NOTHING",
      username, person, hash, Date.now());
    if (!changes) throw new HttpError(409, 'That user name is taken.');
    return { ok: true };
  });
  route('PATCH', /^\/api\/users\/(\d+)$/, 'owner', async ({ match, body }) => {
    const staff = await db.get("SELECT id FROM users WHERE id = ? AND role = 'staff'", id(match));
    if (!staff) throw new HttpError(404, 'That staff account was not found.');
    if (body.password !== undefined) {
      await db.run('UPDATE users SET pass_hash = ? WHERE id = ?', await auth.hashPassword(auth.newPassword(body.password)), staff.id);
      await db.run('DELETE FROM sessions WHERE user_id = ?', staff.id);
    }
    if (body.active !== undefined) {
      await db.run('UPDATE users SET active = ? WHERE id = ?', body.active ? 1 : 0, staff.id);
      if (!body.active) await db.run('DELETE FROM sessions WHERE user_id = ?', staff.id);
    }
    return { ok: true };
  });

  const attach = (res, type, filename) => res.writeHead(200, {
    'Content-Type': type, 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'no-store',
  });
  route('GET', /^\/api\/export\/items\.csv$/, 'owner', async ({ res, user }) => {
    attach(res, 'text/csv; charset=utf-8', `auto-parts-items-${download.day()}.csv`);
    await download.writeCsv(db, res, user);
  });
  route('GET', /^\/api\/export\/backup$/, 'owner', async ({ res }) => {
    attach(res, 'application/json', `auto-parts-backup-${download.day()}.json`);
    await download.writeBackup(db, res);
    if (!res.destroyed) await setSetting(db, 'last_backup', download.day());
    res.end();
  });

  return async function handle(req, res) {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(key, value);
    try {
      const url = new URL(req.url, 'http://local');
      const reading = req.method === 'GET' || req.method === 'HEAD';
      if (url.pathname === '/api/ping') { json(res, 200, { app: APP_ID }); return; }

      const photo = PHOTO.exec(url.pathname);
      if (photo && reading) {
        await connect();
        if (!(await auth.currentUser(db, req))) throw new HttpError(401, 'Please log in again.');
        const found = await photos.read(db, store, photo[1]);
        if (!found) throw new HttpError(404, 'Not found.');
        res.writeHead(200, { 'Content-Type': found.type, 'Cache-Control': 'private, max-age=31536000, immutable' });
        res.end(found.bytes);
        return;
      }

      const found = routes.find((r) => r.method === req.method && r.pattern.test(url.pathname));
      if (!found) throw new HttpError(404, 'Not found.');
      // Other websites cannot send this header, so they cannot act as a logged-in user.
      if (!reading && req.headers['x-requested-with'] !== APP_ID) throw new HttpError(403, 'Please reload the page and try again.');
      await connect();
      const user = await auth.currentUser(db, req);
      if (found.access !== 'open' && !user) throw new HttpError(401, 'Please log in again.');
      if (found.access === 'owner' && user.role !== 'owner') throw new HttpError(403, 'Only the owner can do this.');
      const body = !reading && found.access !== 'upload' && req.method !== 'DELETE' ? await readJson(req) : {};
      const result = await found.handler({ req, res, url, body, user, match: url.pathname.match(found.pattern) });
      if (result !== undefined) json(res, 200, result);
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(new Date().toISOString(), req.method, req.url, err);
      if (res.headersSent) { res.destroy(); return; }
      json(res, status, { error: status === 500 ? 'Something went wrong. Nothing was changed. Please try again.' : err.message, ...(err.extra || {}) });
    }
  };
}

module.exports = { createApp, SECURITY_HEADERS, APP_ID };
