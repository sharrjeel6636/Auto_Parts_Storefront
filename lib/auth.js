// Passwords, login sessions and the limit on wrong passwords.
'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { HttpError } = require('./util');

const scrypt = promisify(crypto.scrypt);
const DAY = 86400000;
const SESSION_DAYS = 30;
const MAX_TRIES = 8;
const WAIT = 10 * 60000;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `s1$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function checkPassword(password, stored) {
  const [version, salt, key] = String(stored).split('$');
  if (version !== 's1' || typeof password !== 'string') return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await scrypt(password, Buffer.from(salt, 'base64'), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

function newPassword(value) {
  if (typeof value !== 'string' || value.length < 8) throw new HttpError(400, 'Password: use at least 8 letters or numbers.');
  if (value.length > 200) throw new HttpError(400, 'Password is too long.');
  return value;
}

const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');

function tokenFrom(req) {
  const found = /(?:^|;\s*)ap_session=([a-f0-9]{64})/.exec(req.headers.cookie || '');
  return found ? found[1] : null;
}

function cookieHeader(req, token) {
  const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
  return `ap_session=${token || ''}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token ? SESSION_DAYS * 86400 : 0}${secure ? '; Secure' : ''}`;
}

async function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.run('DELETE FROM sessions WHERE expires_at < ?', Date.now());
  await db.run('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', sha(token), userId, Date.now() + SESSION_DAYS * DAY);
  return token;
}

async function currentUser(db, req) {
  const token = tokenFrom(req);
  if (!token) return null;
  return (await db.get(
    `SELECT u.id, u.username, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    sha(token), Date.now())) || null;
}

async function endSession(db, req) {
  const token = tokenFrom(req);
  if (token) await db.run('DELETE FROM sessions WHERE token_hash = ?', sha(token));
}

/** Logs a user out everywhere else, for example after a password change. */
async function endOtherSessions(db, userId, req) {
  const token = tokenFrom(req);
  await db.run('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', userId, token ? sha(token) : '');
}

// Online, the host puts the visitor's address in a header. Without such a host the
// header can be faked, so only the real connection address is used.
function visitor(req) {
  if (process.env.VERCEL || process.env.TRUST_PROXY) {
    const forwarded = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return req.socket.remoteAddress || '';
}
const tryKey = (req, username) => sha(`${visitor(req)}|${String(username).toLowerCase().slice(0, 60)}`);

/**
 * Call before checking a password or code: 8 wrong tries, then wait 10 minutes.
 * The try is counted first, so many guesses sent at once cannot slip through.
 */
async function countTry(db, req, username) {
  await limit(db, req, username, { most: MAX_TRIES, wait: WAIT, message: 'Too many wrong passwords. Wait 10 minutes and try again.' });
}

/** At most `most` times in `wait` milliseconds for one visitor. */
async function limit(db, req, username, { most, wait, message }) {
  const now = Date.now();
  const { count } = await db.get(
    `INSERT INTO login_tries (key, count, until) VALUES (?, 1, ?)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN login_tries.until < ? THEN 1 ELSE login_tries.count + 1 END,
       until = CASE WHEN login_tries.until < ? THEN excluded.until ELSE login_tries.until END
     RETURNING count`,
    tryKey(req, username), now + wait, now, now);
  if (count > most) throw new HttpError(429, message);
}

/** Call after a right password or code. */
async function clearTries(db, req, username) {
  await db.run('DELETE FROM login_tries WHERE key = ? OR until < ?', tryKey(req, username), Date.now());
}

module.exports = {
  hashPassword, checkPassword, newPassword, createSession, currentUser,
  endSession, endOtherSessions, cookieHeader, countTry, clearTries, limit,
};
