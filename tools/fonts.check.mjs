// Run with `node tools/fonts.check.mjs` (inside `npm run check:unit`). The subset is generated from the
// text the site prints, so the failure modes are: a font built for older text, a font that grew, and a
// fallback that shifts the layout while it swaps in.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const problems = [];
const fail = (message) => problems.push(message);

// 1. The generated files are what the generator produces now: new copy means the font is stale.
const read = () => ['src/fonts.css', 'public/fonts/subset.json'].map((file) => readFileSync(file, 'utf8')).join('\n');
const before = read();
execFileSync(process.execPath, ['tools/fonts.mjs'], { stdio: 'pipe' });
if (read() !== before) fail('the font subset is stale; run `npm run fonts` and commit the result');

// 2. Every glyph the site prints is in the set the subset was cut from.
const { text } = JSON.parse(readFileSync('public/fonts/subset.json', 'utf8'));
const printed = new Set(text);
for (const char of ['→', '←', '·', '–', '—', '×', '“', '”', '’']) {
  if (!printed.has(char)) fail(`the subset is missing "${char}"`);
}

// 3. The files stay small enough to be worth preloading.
const BUDGET = 24 * 1024;
for (const file of ['public/fonts/geist-latin.woff2', 'public/fonts/geist-mono-latin.woff2']) {
  const bytes = statSync(file).size;
  if (bytes === 0) fail(`${file} is empty`);
  if (bytes > BUDGET) fail(`${file} is ${Math.round(bytes / 1024)} KB, over the ${BUDGET / 1024} KB budget`);
}

// 4. font-display: swap on every face, so text is never invisible while the font loads.
const css = readFileSync('src/fonts.css', 'utf8');
const faces = css.match(/@font-face/g)?.length ?? 0;
const swaps = css.match(/font-display: swap/g)?.length ?? 0;
if (faces === 0) fail('src/fonts.css declares no face');
if (faces !== swaps) fail(`${faces} faces but ${swaps} with font-display: swap`);

assert.deepEqual(problems, [], `fonts:\n  ${problems.join('\n  ')}`);
const sizes = ['geist-latin.woff2', 'geist-mono-latin.woff2'].map(
  (file) => `${file} ${Math.round(statSync(`public/fonts/${file}`).size / 1024)} KB`,
);
console.log(`fonts ok (${faces} faces, ${new Set(text).size} glyphs, ${sizes.join(', ')}, font-display swap)`);
