// Run with `npm run serve` (or `node tools/serve.mjs [port]`) after `npm run build`. Serves `dist/` the
// way Vercel does: a file that exists is served, otherwise the request falls back to `index.html` for the
// router, and every response carries the header rules from `vercel.json`. `vite preview` does the opposite
// (its SPA fallback wins over `dist/work/<slug>/index.html`), so this is the server the checks use for
// per-project HTML and for the real CSP.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  // An RSS feed should say what it is; vercel.json sets the same type in production.
  '.rss': 'application/rss+xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
};

const root = 'dist';

// Vercel's header rules, applied here too, so the browser checks run under the real CSP and cache policy
// and a policy that breaks the page fails a test instead of a deploy. Only the path-matching rules are
// honoured; everything Vercel does on its own stays Vercel's business.
const CONFIG = JSON.parse(readFileSync('vercel.json', 'utf8'));

function matcher(source) {
  if (source === '/(.*)') return () => true;
  // vercel.json sources are path-to-regexp: `(.*)` means any run of characters. Park it, park the escapes
  // Vercel already wrote, escape the literal dots, then put both back, so `/assets/(.*)` becomes
  // ^/assets/(.*)$ and not ^/assets/(\.*)$. split/join rather than regex literals, because the parked
  // characters are control codes.
  const escaped = source
    .split('(.*)')
    .join('\u0002')
    .split('\\.')
    .join('\u0001')
    .replace(/[.+?[\]{}]/g, (c) => `\\${c}`)
    .split('\u0001')
    .join('\\.')
    .split('\u0002')
    .join('(.*)');
  const regex = new RegExp(`^${escaped}$`);
  return (path) => regex.test(path) || regex.test(`${path}/`);
}

function headersFor(path) {
  const out = {};
  for (const rule of CONFIG.headers ?? []) {
    if (!matcher(rule.source)(path)) continue;
    for (const { key, value } of rule.headers) out[key.toLowerCase()] = value;
  }
  // a page without an extension is HTML: short cache, the same rule vercel.json applies to *.html
  if (out['cache-control'] === undefined && !extname(path)) out['cache-control'] = 'public, max-age=0, must-revalidate';
  return out;
}

function resolve(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^([/\\])+/, '');
  const direct = join(root, clean);
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  if (existsSync(direct) && statSync(direct).isDirectory()) {
    const index = join(direct, 'index.html');
    if (existsSync(index)) return index;
  }
  return join(root, 'index.html');
}

export function serve(port = 4173) {
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    const file = resolve(req.url);
    if (!existsSync(file)) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('build the site first: npm run build');
      return;
    }
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      ...headersFor(path),
    });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('tools/serve.mjs');
if (isMain) {
  const port = Number(process.argv[2] ?? 4173);
  const server = await serve(port);
  console.log(`dist on http://127.0.0.1:${server.address().port}`);
}
