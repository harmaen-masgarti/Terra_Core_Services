// Zero-dependency static site builder for the Terra Core website.
// Usage: node build.mjs   ->  outputs the deployable site to ./dist
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const SRC = join(root, 'src');
const DIST = join(root, 'dist');

const cfg = JSON.parse(readFileSync(join(SRC, 'site.config.json'), 'utf8'));
delete cfg._comment;

const enc = encodeURIComponent;
const waLink = (msg = '') => `https://wa.me/${cfg.whatsappNumber}?text=${enc(cfg.whatsappMessage + msg)}`;

const icons = {
  linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.3 22 14.4V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21h-4V9Z"/>',
  instagram: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM12 2c-2.7 0-3 0-4.1.06C4.3 2.2 2.2 4.3 2.06 7.9 2 9 2 9.3 2 12s0 3 .06 4.1c.16 3.6 2.24 5.7 5.84 5.84C9 22 9.3 22 12 22s3 0 4.1-.06c3.6-.16 5.7-2.24 5.84-5.84C22 15 22 14.7 22 12s0-3-.06-4.1C21.8 4.3 19.7 2.2 16.1 2.06 15 2 14.7 2 12 2Z"/>',
  facebook: '<path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10 3.5 10 6v2H8v3h2v11h4V11h2.7l.3-3h-3Z"/>',
  x: '<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/>'
};
const socialHtml = Object.entries(cfg.social || {})
  .filter(([, url]) => url)
  .map(([k, url]) => `<a class="social-btn" href="${url}" target="_blank" rel="noopener" aria-label="${cfg.brandFull} on ${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[k] || ''}</svg></a>`)
  .join('');

const tokens = {
  ...cfg,
  year: String(new Date().getFullYear()),
  telLink: `tel:${cfg.phoneE164}`,
  mailLink: `mailto:${cfg.email}`,
  mailLink2: `mailto:${cfg.emailSecondary}`,
  waLink: waLink(''),
  mapLink: `https://www.google.com/maps/search/?api=1&query=${enc(cfg.mapQuery)}`,
  mapEmbed: `https://www.google.com/maps?q=${enc(cfg.mapQuery)}&output=embed`,
  socialHtml,
  hoursHtml: cfg.hours ? `<li><span class="ci-label">Office hours</span><span>${cfg.hours}</span></li>` : ''
};

function render(tpl, page = {}) {
  return tpl
    .replace(/\{\{wa:([^}]*)\}\}/g, (_, m) => waLink(m))
    .replace(/\{\{nav:(\w+)\}\}/g, (_, n) => (page.nav === n ? 'aria-current="page"' : ''))
    .replace(/\{\{page\.(\w+)\}\}/g, (_, k) => page[k] ?? '')
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in tokens ? tokens[k] : m));
}

function copyDir(from, to, transform) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const s = join(from, name), d = join(to, name);
    if (statSync(s).isDirectory()) copyDir(s, d, transform);
    else if (transform && ['.php', '.txt', '.xml', '.webmanifest', '.htaccess', ''].includes(extname(name)))
      writeFileSync(d, render(readFileSync(s, 'utf8')));
    else copyFileSync(s, d);
  }
}

// ---- build ----
if (existsSync(DIST)) rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

copyDir(join(SRC, 'assets'), join(DIST, 'assets'));
copyDir(join(SRC, 'static'), DIST, true);

// JS-readable config (no secrets in here)
writeFileSync(join(DIST, 'assets/js/config.js'),
  `/* Generated from src/site.config.json — do not edit by hand */\nwindow.TC_CONFIG = ${JSON.stringify({ ...cfg, waBase: `https://wa.me/${cfg.whatsappNumber}` }, null, 2)};\n`);

const partial = (n) => readFileSync(join(SRC, 'partials', n + '.html'), 'utf8');
const layout = partial('layout');
const parts = { header: partial('header'), footer: partial('footer') };

const pages = readdirSync(join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
const urls = [];
for (const file of pages) {
  const raw = readFileSync(join(SRC, 'pages', file), 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->/);
  if (!m) throw new Error(`Missing <!--meta {...} --> block in ${file}`);
  const page = JSON.parse(m[1]);
  page.file = file;
  page.canonical = cfg.siteUrl + (file === 'index.html' ? '/' : '/' + file);
  page.scripts = (page.scripts || []).map((s) => `<script src="assets/js/${s}" defer></script>`).join('\n  ');
  const body = raw.slice(m[0].length);
  let html = layout
    .replace('<!--HEADER-->', parts.header)
    .replace('<!--FOOTER-->', parts.footer)
    .replace('<!--CONTENT-->', body);
  html = render(html, page);
  writeFileSync(join(DIST, file), html);
  if (!page.noindex) urls.push(page.canonical);
}

writeFileSync(join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

console.log(`Built ${pages.length} pages -> ${DIST}`);
