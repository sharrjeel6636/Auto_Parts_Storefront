// Runs the app on your own computer:  npm start
// Needs DATABASE_URL in a file named .env (a Neon connection string works).
'use strict';

try { process.loadEnvFile(); } catch { /* no .env file: use the environment */ }

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { createApp, SECURITY_HEADERS } = require('./lib/app');
const { databaseUrl } = require('./lib/db');

const PUBLIC = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
};

// Only files that exist in public/ at start can be served.
function publicFiles(dir = PUBLIC, prefix = '/') {
  const found = new Map();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const [k, v] of publicFiles(path.join(dir, entry.name), `${prefix}${entry.name}/`)) found.set(k, v);
    } else found.set(prefix + entry.name, path.join(dir, entry.name));
  }
  return found;
}

if (!databaseUrl()) {
  console.log('\n  No database address. Make a file named .env with this line:');
  console.log('  DATABASE_URL=your Neon connection string\n');
  process.exit(1);
}

const setupCode = String(crypto.randomInt(100000, 1000000));
const app = createApp({ setupCode });
const files = publicFiles();

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://local');
  if (pathname.startsWith('/api/') || pathname.startsWith('/photos/')) { app(req, res); return; }
  const file = (req.method === 'GET' || req.method === 'HEAD') && files.get({ '/': '/index.html', '/shop': '/shop/index.html', '/shop/': '/shop/index.html' }[pathname] || pathname);
  res.writeHead(file ? 200 : 404, {
    ...SECURITY_HEADERS,
    'Content-Type': (file && TYPES[path.extname(file)]) || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  if (!file) { res.end('Not found'); return; }
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
});

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
server.on('error', (err) => {
  console.log(err.code === 'EADDRINUSE' ? `\n  Port ${port} is busy. Is the app already running?\n` : err);
  process.exit(1);
});
server.listen(port, host, () => {
  console.log(`\n  Auto Parts admin panel: http://localhost:${port}`);
  if (host === '0.0.0.0') {
    for (const n of Object.values(os.networkInterfaces()).flat()) {
      if (n && n.family === 'IPv4' && !n.internal) console.log(`  On a phone on the same Wi-Fi: http://${n.address}:${port}`);
    }
  }
  console.log(`  Setup code (only asked from another device): ${process.env.SETUP_CODE || setupCode}\n`);
});
