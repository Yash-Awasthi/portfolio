// Run with `node tools/lcp.check.mjs` (inside `npm run check:browser`). Runs `tools/lcp.mjs` — the real
// thing, in Chromium, on Slow 4G at 4x CPU — and judges what it reports.
//
// Two promises are being kept here:
//   1. the shipped HTML carries real markup, so the largest element can paint before the JS bundle;
//   2. the largest element is not the canvas or a video, and it arrives inside the budget.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';

const BUDGET = 2500; // ms, p75 target from design/DESIGN.md, measured per route rather than as a p75
const ROUTES = ['/', `/work/${PROJECTS[0].slug}`, '/notes', '/resume'];

const problems = [];
const fail = (message) => problems.push(message);

// 1. Markup, before any browser runs: this is the thing that makes the measurement below possible.
for (const route of ROUTES) {
  const file = route === '/' ? 'dist/index.html' : `dist${route}/index.html`;
  const html = readFileSync(file, 'utf8');
  const body = html.split('<div id="root">')[1] ?? '';
  if (!body.startsWith('<')) fail(`${file} still ships an empty <div id="root">`);
  if (body.length < 4000) fail(`${file} has only ${body.length} chars of markup inside #root`);
}

// 2. The measurement itself.
const out = execFileSync('node', ['tools/lcp.mjs'], { encoding: 'utf8' });
const rows = out
  .split('\n')
  .map((line) => line.match(/^(\S+)\s+LCP\s+(\d+) ms\s+<(\w+)>.*"([^"]*)"/))
  .filter(Boolean)
  .map((m) => ({ route: m[1], ms: Number(m[2]), tag: m[3], text: m[4] }));

if (rows.length !== ROUTES.length) fail(`tools/lcp.mjs reported ${rows.length} of ${ROUTES.length} routes`);

for (const row of rows) {
  if (row.ms > BUDGET) fail(`${row.route} paints its largest element at ${row.ms} ms, over the ${BUDGET} ms budget`);
  if (row.tag === 'canvas') fail(`${row.route} is waiting on the WebGL canvas: the text has to be the largest thing`);
  if (row.tag === 'video') fail(`${row.route} has a video as its largest element`);
  // an image with an empty alt is the poster: decoration, deliberately unheard by a screen reader
  if (!row.text.trim() && row.tag !== 'img') fail(`${row.route}'s largest element is an empty <${row.tag}>`);
}

// 3. The image that is the largest element must be asked for first, and never lazily.
const home = readFileSync('src/pages/Home.jsx', 'utf8');
const project = readFileSync('src/pages/Project.jsx', 'utf8');
const posterTag = /<img[\s\S]*?\/poster\/[\s\S]*?\/?>/g;
for (const [name, source] of [
  ['Home.jsx', home],
  ['Project.jsx', project],
]) {
  const tag = source.match(posterTag)?.[0] ?? '';
  if (!tag) fail(`${name} no longer renders its poster`);
  if (!/fetchPriority="high"/.test(tag)) fail(`${name}'s poster is not asked for at high priority`);
  if (!/\bdecoding\s*=/.test(tag)) fail(`${name}'s poster does not declare how it decodes`);
  if (tag.includes('decoding="async"')) fail(`${name}'s poster is the largest thing and its decode is deferred`);
  if (tag.includes('loading="lazy"')) fail(`${name}'s poster is lazy, but it is the largest thing on the page`);
}

assert.deepEqual(problems, [], `lcp:\n  ${problems.join('\n  ')}`);
const worst = rows.reduce((a, b) => (b.ms > a.ms ? b : a));
console.log(
  `lcp ok (${rows.length} routes on Slow 4G at 4x CPU, worst ${worst.route} ${worst.ms} ms, largest element <${worst.tag}>, markup in every page)`,
);
