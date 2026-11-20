// Run with `npm run assets:images` (or `node tools/images.mjs`). Turns the project screenshots that
// `src/data.js` references into WebP at the two widths the layout asks for.
//
// Originals live in `assets/work/` (never shipped). The derivatives and `src/work-images.json` are
// written into `public/work/` and `src/`, and are committed, so a deploy needs no image tooling.
//
// Widths: 640 for a phone at 2x, 1280 for a laptop at 2x; anything wider is capped by `sizes` in the
// markup rather than by a third file. `node tools/images.check.mjs` proves every referenced image has
// both widths, that the manifest matches the files, and that no file goes over budget.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';
import { MANIFEST, OUT, SRC, WIDTHS, referencedImages } from './images.config.mjs';

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

// `worldfin.jpg` in data.js is written without the extension: the files beside it are worldfin-640.webp
// and worldfin-1280.webp, and this is the name that links the three.
function sourceFor(name) {
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const file = join(SRC, `${name}.${ext}`);
    try {
      statSync(file);
      return file;
    } catch {
      // try the next extension
    }
  }
  throw new Error(`no source for ${name} in ${SRC}`);
}

mkdirSync(OUT, { recursive: true });
const manifest = {};
let before = 0;
let after = 0;
for (const name of referencedImages()) {
  const src = sourceFor(name);
  before += statSync(src).size;
  const made = [];
  let driven = null;
  for (const width of WIDTHS) {
    const file = join(OUT, `${parse(src).name}-${width}.webp`);
    // never upscale: a source narrower than the step ships at its own width
    const out = await sharp(src)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72, effort: 6 })
      .toFile(file);
    after += statSync(file).size;
    made.push(`${width}:${kb(statSync(file).size)}`);
    driven = { file, width: out.width, height: out.height };
  }
  manifest[name] = {
    base: `/work/${name}`,
    width: driven.width,
    height: driven.height,
    largest: parse(driven.file).base,
  };
  console.log(`${name} ${kb(statSync(src).size)} → ${made.join(' ')}`);
}
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`total ${kb(before)} of originals → ${kb(after)} of WebP for ${Object.keys(manifest).length} image(s)`);
