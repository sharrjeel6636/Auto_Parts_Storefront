// Item photos. They go to S3-compatible file storage (Neon Object Storage,
// Cloudflare R2 and others) when that is set up, and into the database until then.
'use strict';

const crypto = require('node:crypto');
const { HttpError } = require('./util');

const MAX_PHOTOS = 6;
const MAX_SIZE = 4 * 1024 * 1024; // Vercel refuses requests above 4.5 MB
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Returns null when no file storage is set up. */
function fileStorage(env = process.env) {
  const { AWS_ENDPOINT_URL_S3: endpoint, AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey, S3_BUCKET: bucket } = env;
  // The bucket must be named: a host can add the three keys by itself (Neon on Vercel does) with no bucket made yet.
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) return null;
  const { AwsClient } = require('aws4fetch');
  const aws = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: env.AWS_REGION || 'us-east-1', retries: 3 });
  const base = `${endpoint.replace(/\/+$/, '')}/${bucket}`;

  async function call(method, key, { body, type, allow } = {}) {
    const headers = { 'X-Amz-Content-Sha256': crypto.createHash('sha256').update(body || '').digest('hex') };
    if (type) headers['Content-Type'] = type;
    const res = await aws.fetch(`${base}/${key}`, { method, body, headers, signal: AbortSignal.timeout(20000) });
    if (!res.ok && res.status !== allow) {
      throw new Error(`Photo storage answered ${res.status} to ${method} ${key}: ${(await res.text()).slice(0, 300)}`);
    }
    return res;
  }

  return {
    put: (key, buf, type) => call('PUT', key, { body: buf, type }),
    async get(key) {
      const res = await call('GET', key, { allow: 404 });
      return res.status === 404 ? null : Buffer.from(await res.arrayBuffer());
    },
    remove: (key) => call('DELETE', key, { allow: 404 }),
  };
}

const databaseLimit = (env) => (Number(env.DB_PHOTO_LIMIT_MB) || 500) * 1024 * 1024;

function photoType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function add(db, store, env, itemId, buf) {
  const ext = photoType(buf);
  if (!ext) throw new HttpError(400, 'That file is not a photo (use JPG, PNG or WebP).');
  const name = crypto.randomBytes(12).toString('hex');
  const file = `${name.slice(0, 2)}/${name}.${ext}`;
  return db.tx(async (tx) => {
    // Locking the item makes its photos arrive one by one, so the limit holds.
    if (!(await tx.get('SELECT 1 FROM items WHERE id = ? FOR UPDATE', itemId))) throw new HttpError(404, 'That item was not found.');
    const { n } = await tx.get('SELECT COUNT(*) AS n FROM photos WHERE item_id = ?', itemId);
    if (n >= MAX_PHOTOS) throw new HttpError(400, `An item can have ${MAX_PHOTOS} photos at most.`);
    if (!store) {
      // Keep room for the items themselves: a full database would stop all saving.
      const { used } = await tx.get('SELECT COALESCE(SUM(size), 0) AS used FROM photos WHERE data IS NOT NULL');
      if (used + buf.length > databaseLimit(env)) {
        throw new HttpError(507, 'Photo space in the database is full. Connect photo storage (see the README). Items can still be saved.');
      }
    }
    const { id } = await tx.get(
      'INSERT INTO photos (item_id, file, data, size, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id',
      itemId, file, store ? null : buf, buf.length, Date.now());
    if (store) await store.put(file, buf, TYPES[ext]);
    return { id, file };
  });
}

/** The photo's bytes and type, or null. */
async function read(db, store, file) {
  const row = await db.get('SELECT data FROM photos WHERE file = ?', file);
  if (!row) return null;
  const bytes = row.data || (store ? await store.get(file) : null);
  return bytes ? { bytes, type: TYPES[file.split('.').pop()] } : null;
}

async function remove(db, store, itemId, photoId) {
  const photo = await db.get('DELETE FROM photos WHERE id = ? AND item_id = ? RETURNING file, data IS NULL AS outside', photoId, itemId);
  if (!photo) throw new HttpError(404, 'That photo was not found.');
  if (photo.outside && store) await store.remove(photo.file).catch((err) => console.error(err.message));
}

/** For the settings page. */
async function usage(db, store, env) {
  if (store) return { kind: 'storage' };
  const { used } = await db.get('SELECT COALESCE(SUM(size), 0) AS used FROM photos WHERE data IS NOT NULL');
  return { kind: 'database', used, limit: databaseLimit(env) };
}

module.exports = { fileStorage, add, read, remove, usage, MAX_SIZE };
