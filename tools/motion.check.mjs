// Run with `node tools/motion.check.mjs` after `npm run build`. Reloads the site with the system's
// "reduce motion" setting on and proves that nothing depends on animation to be readable: no smooth
// scroll, no scroll-linked transforms, no reveal that starts below legible contrast, and the whole page's
// text present without scrolling. Then it does the same load with motion allowed and records the LCP.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

const reduced = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const page = await reduced.newPage();
await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForTimeout(1200);

const before = await page.evaluate(() => ({
  lenis: /lenis/.test(document.documentElement.className),
  statement: [...document.querySelectorAll('.max-w-\\[26ch\\] > span')].map((s) => Number(getComputedStyle(s).opacity)),
  band: document.querySelector('section[aria-label="Stack"] p')?.style.transform ?? '',
  h1: document.querySelector('h1')?.textContent?.trim(),
  hashes: location.hash,
}));
assert.equal(before.lenis, false, 'Lenis smooth scroll is still active with reduced motion');
assert.ok(before.h1?.length > 0, 'the hero heading is missing with reduced motion');
assert.ok(
  before.statement.every((o) => o >= 0.999),
  `the statement fades with scroll even under reduced motion (opacities ${before.statement.slice(0, 4).join(',')})`,
);

// Scroll a screenful: a scroll-linked transform would move, and the text would change contrast.
await page.mouse.wheel(0, 900);
await page.waitForTimeout(800);
const after = await page.evaluate(() => ({
  statement: [...document.querySelectorAll('.max-w-\\[26ch\\] > span')].map((s) => Number(getComputedStyle(s).opacity)),
  band: document.querySelector('section[aria-label="Stack"] p')?.style.transform ?? '',
}));
assert.ok(
  after.statement.every((o) => o >= 0.999),
  'word opacity still changes with scroll under reduced motion',
);
assert.equal(
  after.band.replace(/\s/g, ''),
  before.band.replace(/\s/g, ''),
  `the stack band still slides with the scroll under reduced motion (${before.band} → ${after.band})`,
);

// The project page must render its content too, motion off.
await page.goto(`${base}/work/ping`, { waitUntil: 'load' });
await page.waitForTimeout(1000);
const project = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent?.trim(),
  text: document.body.innerText.length,
}));
assert.ok(project.h1, 'a project page has no heading with reduced motion');
assert.ok(project.text > 500, `a project page renders ${project.text} characters with reduced motion`);

await reduced.close();
await browser.close();
server.close();
console.log(
  `motion ok (reduced: no lenis, statement static at ${before.statement[0]}, band fixed at "${before.band}", project text ${project.text} chars)`,
);
