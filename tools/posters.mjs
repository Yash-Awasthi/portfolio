// Run with `npm run posters` (or `node tools/posters.mjs`) after `npm run build`. Captures the 3D column
// of the hero and of every project page into `public/poster/`, so the page looks finished while WebGL is
// still compiling and on browsers that never get a context at all.
//
// These are screenshots of the real scene, not drawings: a poster that does not match the thing it stands
// in for is a lie a slow machine tells the reader. `tools/posters.check.mjs` fails when one is missing,
// stale, over budget, or no longer referenced by the page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';
import { BUDGET, QUALITY, WIDTH } from './posters.config.mjs';

// The hero draws one plush character; each project page draws one artefact. Both are the box the Scene
// fills, so the same selector works for all ten.
const TARGET = '[data-poster]';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

const targets = [{ slug: 'hero', path: '/' }, ...PROJECTS.map((p) => ({ slug: p.slug, path: `/work/${p.slug}` }))];

mkdirSync('public/poster', { recursive: true });
let written = 0;
let total = 0;

for (const target of targets) {
  await page.goto(`${base}${target.path}`, { waitUntil: 'load' });
  // The canvas mounts on idle and the shaders compile after that; the poster is what the reader sees while
  // that happens, so it is captured once everything has drawn.
  const box = await page.waitForSelector(TARGET, { timeout: 15_000 });
  await page
    .waitForFunction(() => document.documentElement.dataset.stage === 'live', null, { timeout: 15_000 })
    .catch(() => {});
  await page.waitForSelector(`${TARGET} [data-ready]`, { state: 'attached', timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1800);
  // The poster being replaced must not end up inside its own replacement, and the hero box reaches up
  // under the fixed nav: hide both for the capture.
  await page.evaluate(() => {
    document.querySelectorAll('.poster').forEach((img) => (img.style.opacity = '0'));
    const header = document.querySelector('header');
    if (header) header.style.visibility = 'hidden';
    const say = document.getElementById('jolly-say');
    if (say) say.style.visibility = 'hidden';
  });
  await page.waitForTimeout(700);
  // The element itself keeps moving (the character idles), so the capture is of the viewport box it
  // occupies rather than a stable-element screenshot Playwright would wait forever for.
  const rect = await box.boundingBox();
  // A capture of this WebGL scene can take tens of seconds in headless Chromium (the compositor waits
  // for the canvas to settle), so the Playwright default 30 s is too short.
  const shot = await page.screenshot({
    type: 'png',
    timeout: 180_000,
    clip: {
      x: Math.max(rect.x, 0),
      y: Math.max(rect.y, 0),
      width: Math.max(rect.width, 1),
      height: Math.max(rect.height, 1),
    },
  });
  const webp = await sharp(shot)
    .resize({ width: WIDTH, withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();
  if (webp.length > BUDGET) {
    throw new Error(
      `poster for ${target.slug} is ${(webp.length / 1024).toFixed(0)} KB, over the ${BUDGET / 1024} KB budget`,
    );
  }
  writeFileSync(`public/poster/${target.slug}.webp`, webp);
  written += 1;
  total += webp.length;
  console.log(`public/poster/${target.slug}.webp ${(webp.length / 1024).toFixed(0)} KB`);
}

await browser.close();
server.close();
console.log(`posters: ${written} files, ${(total / 1024).toFixed(0)} KB total, ${WIDTH}px wide at quality ${QUALITY}`);
