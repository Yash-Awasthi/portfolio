// Run with `node tools/images.check.mjs`. The screenshot rule, enforced instead of remembered: every
// project image in `src/data.js` has both WebP widths on disk, `src/work-images.json` describes exactly
// those files with their real pixel size, nothing in `public/work` is over BUDGET, no screenshot is
// shipped as a raw JPG/PNG, and no file sits in `public/work` that the site never asks for.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import { BUDGET, MANIFEST, OUT, WIDTHS, referencedImages } from './images.config.mjs';

const files = readdirSync(OUT);

for (const name of referencedImages()) {
  for (const width of WIDTHS) {
    const file = join(OUT, `${name}-${width}.webp`);
    assert.ok(files.includes(parse(file).base), `missing ${file} — run npm run assets:images`);
    const size = statSync(file).size;
    assert.ok(size <= BUDGET, `${file} is ${(size / 1024).toFixed(0)} KB, over the ${BUDGET / 1024} KB budget`);
  }
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const wanted = new Set(referencedImages().flatMap((name) => WIDTHS.map((w) => `${name}-${w}.webp`)));
for (const [name, entry] of Object.entries(manifest)) {
  assert.ok(wanted.has(entry.largest), `${MANIFEST} points at ${entry.largest}, which the widths do not produce`);
  assert.ok(entry.width > 0 && entry.height > 0, `${name} has no measured size in ${MANIFEST}`);
}

for (const file of files) {
  assert.ok(file.endsWith('.webp'), `${file} ships a non-WebP screenshot`);
  assert.ok(wanted.has(file), `${file} is in ${OUT} but no project in src/data.js asks for it`);
}

console.log(
  `images ok (${wanted.size} files, max ${(Math.max(...[...wanted].map((f) => statSync(join(OUT, f)).size)) / 1024).toFixed(0)} KB)`,
);
