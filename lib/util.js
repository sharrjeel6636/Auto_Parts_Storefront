// Small helpers: errors, request bodies and input checks.
'use strict';

class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra || {};
  }
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > limit) reject(new HttpError(413, 'That is too big to upload.'));
      else resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

async function readJson(req) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    throw new HttpError(415, 'The data sent was not readable.');
  }
  const buf = await readBody(req, 200 * 1024);
  try {
    const value = JSON.parse(buf.toString('utf8') || '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* falls through */ }
  throw new HttpError(400, 'The data sent was not readable.');
}

function text(value, label, { max = 100, required = false } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HttpError(400, `${label}: please type text.`);
  const clean = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !clean) throw new HttpError(400, `${label} is required.`);
  if (clean.length > max) throw new HttpError(400, `${label} is too long (${max} letters at most).`);
  return clean;
}

/** A name in a list: one line, single spaces. */
function name(value, label, max = 60) {
  return text(value, label, { max, required: true }).replace(/\s+/g, ' ');
}

function whole(value, label, { min = 0, max = 100000000, required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new HttpError(400, `${label} is required.`);
    return null;
  }
  const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label}: enter a whole number from ${min} to ${max}.`);
  }
  return n;
}

function choice(value, label, allowed, fallback) {
  if (value === undefined || value === null) value = fallback;
  if (!allowed.includes(value)) throw new HttpError(400, `${label}: choose one of the options.`);
  return value;
}

module.exports = { HttpError, readBody, readJson, text, name, whole, choice };
