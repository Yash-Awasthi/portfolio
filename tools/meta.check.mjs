// Run with `node tools/meta.check.mjs` after `npm run build`. Reads the built HTML the way a chat client
// or a crawler does — no JavaScript — and fails if a page that is meant to be shared has no title, no
// description, no canonical URL, no Twitter card, or points at a share image that was never written.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PROJECTS } from '../src/data.js';

const SITE_URL = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/+$/, '');
const pages = [
  'dist/index.html',
  ...PROJECTS.map((p) => join('dist', 'work', p.slug, 'index.html')),
  join('dist', 'notes', 'index.html'),
  join('dist', 'experience', 'index.html'),
  join('dist', 'certifications', 'index.html'),
  join('dist', 'resume', 'index.html'),
];

const attr = (html, name) => {
  const found = html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`));
  return found?.[1];
};
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];

for (const page of pages) {
  assert.ok(existsSync(page), `missing built page ${page}`);
  const html = readFileSync(page, 'utf8');
  const label = page.replace(/\\/g, '/');

  assert.match(html, /<title>[^<]+<\/title>/, `${label} has no title`);
  assert.ok(attr(html, 'description'), `${label} has no description`);
  assert.ok(attr(html, 'og:title'), `${label} has no og:title`);
  assert.ok(attr(html, 'og:description'), `${label} has no og:description`);
  assert.equal(attr(html, 'og:type'), 'website', `${label} has no og:type`);
  assert.ok(attr(html, 'og:site_name'), `${label} has no og:site_name`);
  assert.equal(attr(html, 'twitter:card'), 'summary_large_image', `${label} has no large Twitter card`);

  // social clients need absolute URLs; the build must have filled the origin in
  const url = attr(html, 'og:url');
  assert.ok(url?.startsWith(SITE_URL), `${label} og:url is "${url}", not under ${SITE_URL}`);
  assert.equal(canonical(html), url, `${label} canonical and og:url disagree`);
  for (const name of ['og:image', 'twitter:image']) {
    const image = attr(html, name);
    assert.ok(image?.startsWith(SITE_URL), `${label} ${name} is "${image}", not absolute`);
    const file = join('dist', new URL(image).pathname);
    assert.ok(existsSync(file), `${label} ${name} points at ${file}, which the build did not write`);
  }

  // the tags that only ever contain a raw placeholder mean the build step was skipped
  assert.ok(!/__SITE_URL__|__SITE_NAME__/.test(html), `${label} still holds a placeholder`);
}

// A sitemap that disagrees with the routes is worse than no sitemap.
const sitemap = readFileSync('public/sitemap.xml', 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
assert.equal(
  locs.length,
  PROJECTS.length + 5,
  `sitemap has ${locs.length} urls for ${PROJECTS.length} projects + root + notes + resume + experience + certifications`,
);
for (const p of PROJECTS) assert.ok(locs.includes(`${SITE_URL}/work/${p.slug}`), `sitemap is missing /work/${p.slug}`);
assert.ok(readdirSync('public').includes('sitemap.xml'), 'sitemap.xml is not in public/');

console.log(`meta ok (${pages.length} pages, ${locs.length} sitemap urls, origin ${SITE_URL})`);
