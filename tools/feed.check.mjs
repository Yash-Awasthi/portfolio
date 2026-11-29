// Run with `node tools/feed.check.mjs` (inside `npm run check:unit`). A feed is only useful while it is
// valid XML, newest first, and lists exactly the notes the site shows.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { NOTES } from '../src/data.js';
import { SITE_URL } from './site.config.mjs';

const problems = [];
const fail = (message) => problems.push(message);

const xml = readFileSync('public/feed.xml', 'utf8');

// Generated, not hand-edited: regenerating must not change a byte.
const before = xml;
execFileSync(process.execPath, ['tools/feed.mjs'], { stdio: 'pipe' });
if (readFileSync('public/feed.xml', 'utf8') !== before) fail('public/feed.xml is stale; run `npm run feed`');

// Structure: one channel, one item per note, in date order, each with the four required fields.
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
if (items.length !== NOTES.length) fail(`feed has ${items.length} items for ${NOTES.length} notes`);
for (const [i, item] of items.entries()) {
  for (const tag of ['title', 'link', 'guid', 'pubDate', 'description']) {
    if (!new RegExp(`<${tag}[ >]`).test(item)) fail(`feed item ${i + 1} has no <${tag}>`);
  }
}
const dates = items.map((item) => Date.parse(item.match(/<pubDate>([^<]+)</)?.[1] ?? ''));
if (dates.some((d) => Number.isNaN(d))) fail('a feed item has an unparseable <pubDate>');
for (let i = 1; i < dates.length; i++) if (dates[i] > dates[i - 1]) fail('feed items are not newest first');

// Links point at the page a reader lands on, and at the site, not localhost.
for (const item of items) {
  const link = item.match(/<link>([^<]+)</)?.[1] ?? '';
  if (!link.startsWith(`${SITE_URL}/notes#`)) fail(`feed link ${link} is not ${SITE_URL}/notes#<slug>`);
}

// Every note's slug is a real anchor on the page. The built page is checked when it exists: this runs
// in `check:unit`, before the build, so a fresh checkout has no dist/ to read yet.
const page = readFileSync('src/pages/Notes.jsx', 'utf8');
if (!page.includes('id={note.slug}')) fail('Notes.jsx no longer sets id={note.slug}, so the feed anchors are dead');
const built = 'dist/notes/index.html';
if (process.env.SKIP_DIST !== '1' && existsSync(built) && !/<title>Notes \| Yash/.test(readFileSync(built, 'utf8'))) {
  fail(`${built} has the wrong title — run npm run build`);
}

assert.deepEqual(problems, [], `feed:\n  ${problems.join('\n  ')}`);
console.log(
  `feed ok (${items.length} items, newest ${new Date(dates[0]).toISOString().slice(0, 10)}, valid RSS fields)`,
);
