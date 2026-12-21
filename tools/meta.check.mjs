// Run with `node tools/meta.check.mjs` after `npm run build`. Reads the built HTML the way a chat client
// or a crawler does — no JavaScript — and fails if a page that is meant to be shared has no title, no
// description, no canonical URL, no Twitter card, or points at a share image that was never written.
// It also holds the structured data and the sitemap to the same route list: one canonical URL per page,
// a Person on every page, a SoftwareApplication on every project, and a sitemap that is that exact set.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PERSON, PROJECTS } from '../src/data.js';
import { SITE_URL } from './site.config.mjs';

const pages = [
  { file: 'dist/index.html', path: '/' },
  ...PROJECTS.map((project) => ({
    file: join('dist', 'work', project.slug, 'index.html'),
    path: `/work/${project.slug}`,
    project,
  })),
  { file: join('dist', 'experience', 'index.html'), path: '/experience' },
  { file: join('dist', 'certifications', 'index.html'), path: '/certifications' },
  { file: join('dist', 'resume', 'index.html'), path: '/resume' },
];

const attr = (html, name) => {
  const found = html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`));
  return found?.[1];
};
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
const ldBlocks = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

for (const page of pages) {
  assert.ok(existsSync(page.file), `missing built page ${page.file}`);
  const html = readFileSync(page.file, 'utf8');
  const label = page.file.replace(/\\/g, '/');
  const url = `${SITE_URL}${page.path}`;

  assert.match(html, /<title>[^<]+<\/title>/, `${label} has no title`);
  assert.ok(attr(html, 'description'), `${label} has no description`);
  assert.ok(attr(html, 'og:title'), `${label} has no og:title`);
  assert.ok(attr(html, 'og:description'), `${label} has no og:description`);
  assert.equal(attr(html, 'og:type'), 'website', `${label} has no og:type`);
  assert.ok(attr(html, 'og:site_name'), `${label} has no og:site_name`);
  assert.equal(attr(html, 'twitter:card'), 'summary_large_image', `${label} has no large Twitter card`);

  // exactly this page's route, with no trailing-slash drift and no stale origin
  assert.equal(canonical(html), url, `${label} canonical is not ${url}`);
  assert.equal(attr(html, 'og:url'), url, `${label} og:url is not ${url}`);
  for (const name of ['og:image', 'twitter:image']) {
    const image = attr(html, name);
    assert.ok(image?.startsWith(SITE_URL), `${label} ${name} is "${image}", not absolute`);
    const file = join('dist', new URL(image).pathname);
    assert.ok(existsSync(file), `${label} ${name} points at ${file}, which the build did not write`);
  }

  // the tags that only ever contain a raw placeholder mean the build step was skipped
  assert.ok(!/__SITE_URL__|__SITE_NAME__/.test(html), `${label} still holds a placeholder`);

  // Structured data: every page keeps the site's Person; a project page adds its own app.
  const blocks = ldBlocks(html);
  const person = blocks.filter((block) => block['@type'] === 'Person');
  assert.equal(person.length, 1, `${label} has ${person.length} Person JSON-LD blocks, expected 1`);
  assert.equal(person[0].url, `${SITE_URL}/`, `${label} Person JSON-LD url is not ${SITE_URL}/`);
  assert.equal(person[0].name, PERSON.name, `${label} Person JSON-LD name is not PERSON.name`);

  if (page.project) {
    const { project } = page;
    const apps = blocks.filter((block) => block['@type'] === 'SoftwareApplication');
    assert.equal(apps.length, 1, `${label} has ${apps.length} SoftwareApplication blocks, expected 1`);
    const app = apps[0];
    assert.equal(app.name, project.name, `${label} app name is not ${project.name}`);
    assert.equal(app.description, project.line, `${label} app description is not the project line`);
    assert.equal(app.url, url, `${label} app url is not ${url}`);
    assert.equal(app.codeRepository, project.github, `${label} app codeRepository is not the GitHub repo`);
    assert.equal(app.image, `${SITE_URL}/og/${project.slug}.png`, `${label} app image is not the share card`);
    assert.equal(app.author?.['@type'], 'Person', `${label} app author is not a Person`);
    assert.equal(app.author?.name, PERSON.name, `${label} app author is not PERSON.name`);
    assert.ok(app.applicationCategory, `${label} app has no applicationCategory`);
    assert.equal(app.keywords, project.stack.join(', '), `${label} app keywords are not the stack`);
  } else {
    assert.equal(blocks.length, 1, `${label} has ${blocks.length} JSON-LD blocks, expected only Person`);
  }
}

// A sitemap that disagrees with the routes is worse than no sitemap: compare the URL sets both ways,
// then the canonical on each built file, so a page cannot be listed at a URL it does not claim.
const sitemap = readFileSync('public/sitemap.xml', 'utf8');
const locs = [...sitemap.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => m[1]);
assert.equal(new Set(locs).size, locs.length, `sitemap lists a URL twice: ${locs.join(', ')}`);

const expected = new Map(pages.map((page) => [`${SITE_URL}${page.path}`, page]));
const missing = [...expected.keys()].filter((loc) => !locs.includes(loc));
const extra = locs.filter((loc) => !expected.has(loc));
assert.deepEqual(missing, [], `sitemap is missing ${missing.join(', ')}`);
assert.deepEqual(extra, [], `sitemap lists ${extra.join(', ')}, which is not a built route`);
for (const loc of locs) {
  const page = expected.get(loc);
  assert.equal(
    canonical(readFileSync(page.file, 'utf8')),
    loc,
    `${page.file.replace(/\\/g, '/')} canonical is not the sitemap url ${loc}`,
  );
}
assert.ok(readdirSync('public').includes('sitemap.xml'), 'sitemap.xml is not in public/');

// A mistyped URL must land on the site's own 404 page, kept out of the index and without a canonical.
const notFound = readFileSync('dist/404.html', 'utf8');
assert.ok(notFound.includes('<meta name="robots" content="noindex" />'), 'dist/404.html is not marked noindex');
assert.ok(!/rel="canonical"/.test(notFound), 'dist/404.html must not declare a canonical URL');
assert.ok(!/__SITE_URL__|__SITE_NAME__/.test(notFound), 'dist/404.html still holds a placeholder');

console.log(
  `meta ok (${pages.length} pages, ${locs.length} sitemap urls, canonical matches every route, origin ${SITE_URL})`,
);
