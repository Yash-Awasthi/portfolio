// Run with `node tools/index.check.mjs` after `npm run build`. Crawlers only find the site while
// robots.txt names a sitemap, allows every page in it, and the sitemap lists exactly the built pages.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const argv = process.argv.slice(2);
const option = (name, fallback) => {
  const index = argv.indexOf(name);
  return index !== -1 && argv[index + 1] ? argv[index + 1] : fallback;
};

const robotsFile = option('--robots', 'public/robots.txt');
const sitemapFile = option('--sitemap', 'public/sitemap.xml');
const dist = option('--dist', 'dist');

const problems = [];
const fail = (message) => problems.push(message);

const sitemaps = [];
const disallows = [];
for (const line of readFileSync(robotsFile, 'utf8').split(/\r?\n/)) {
  const [, name = '', value = ''] = line.match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/) ?? [];
  const directive = name.toLowerCase();
  if (directive === 'sitemap' && value) sitemaps.push(value);
  // An empty Disallow means "allow all"; only a non-empty path is a rule.
  if (directive === 'disallow' && value) disallows.push(value);
}

if (sitemaps.length === 0) fail(`${robotsFile} has no Sitemap: line`);
for (const rule of disallows) if (rule === '/') fail(`${robotsFile} disallows /, which blocks the whole site`);

const locs = [...readFileSync(sitemapFile, 'utf8').matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => m[1]);
const origins = new Set();
const urls = [];
for (const loc of locs) {
  const [, origin, path = ''] = loc.match(/^([a-z][a-z0-9+.-]*:\/\/[^/]+)(\/.*)?$/i) ?? [];
  if (!origin) {
    fail(`${loc} is not an absolute url`);
    continue;
  }
  origins.add(origin);
  if (!path) {
    fail(`${loc} has no path`);
    continue;
  }
  urls.push({ loc, path: path === '/' ? '/' : path.replace(/\/$/, '') });
}
if (locs.length && origins.size !== 1) {
  fail(`sitemap urls span ${origins.size} origins: ${[...origins].join(', ')}`);
}

for (const { loc, path } of urls) {
  const file = join(dist, path === '/' ? 'index.html' : join(path.slice(1), 'index.html'));
  if (!existsSync(file)) {
    fail(`${loc} needs ${file}, which is missing`);
    continue;
  }
  // The URL a crawler is given must be the URL the page claims for itself.
  const canonical = readFileSync(file, 'utf8').match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical !== loc) fail(`${loc} is listed, but ${file} declares ${canonical ?? 'no canonical'}`);
}

function walk(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(directory, entry.name)) : [join(directory, entry.name)],
  );
}

const built = new Set();
for (const file of walk(dist)) {
  const rel = relative(dist, file).split(sep).join('/');
  const segments = rel.split('/');
  if (segments.at(-1) === '404.html' || segments.includes('404')) continue;
  if (segments.at(-1) !== 'index.html' || rel.startsWith('assets/') || rel.startsWith('og/')) continue;
  built.add(rel === 'index.html' ? '/' : `/${rel.slice(0, -'index.html'.length)}`.replace(/\/$/, ''));
}

const sitemapPaths = new Set(urls.map(({ path }) => path));
const missingBuilt = [...sitemapPaths].filter((path) => !built.has(path)).sort();
const missingSitemap = [...built].filter((path) => !sitemapPaths.has(path)).sort();
if (missingBuilt.length) fail(`in the sitemap but not built: ${missingBuilt.join(', ')}`);
if (missingSitemap.length) fail(`built but not in the sitemap: ${missingSitemap.join(', ')}`);

// Allow: rules are ignored on purpose, so no Disallow can be excused.
for (const rule of disallows) {
  if (rule === '/') continue;
  const blocked = urls.filter(({ path }) => path.startsWith(rule)).map(({ path }) => path);
  if (blocked.length) fail(`${robotsFile} disallows ${rule}, which blocks ${blocked.join(', ')}`);
}

assert.deepEqual(problems, [], `index:\n  ${problems.join('\n  ')}`);
console.log(
  `index ok (${urls.length} urls, robots allows every sitemap path, sitemap matches ${built.size} built pages)`,
);
