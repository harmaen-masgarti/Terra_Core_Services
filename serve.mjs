// Minimal zero-dependency preview server for ./dist
// Usage: node serve.mjs [port]
// POST /contact.php is emulated locally (the real PHP handler runs on the production host).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json'
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/contact.php') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const data = Object.fromEntries(new URLSearchParams(body));
      const ok = data.name && (data.email || data.phone) && data.message && !data.company_website;
      console.log('[dev] enquiry received:', data);
      res.writeHead(ok ? 200 : 422, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(ok ? { ok: true, dev: true } : { ok: false, error: 'Please complete the required fields.' }));
    });
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (!p || p.endsWith('/') || p.endsWith('\\')) p += 'index.html';
  let file = join(DIST, p);
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, 'index.html');
    const buf = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  } catch {
    const buf = await readFile(join(DIST, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buf);
  }
}).listen(PORT, () => console.log(`Terra Core site running at http://localhost:${PORT}`));
