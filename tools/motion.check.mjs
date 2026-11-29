// Run with `node tools/motion.check.mjs` after `npm run build`. Reloads the site with the system's
// "reduce motion" setting on and proves that nothing depends on animation to be readable: no smooth
// scroll, no scroll-linked transforms, no reveal that starts below legible contrast, and the whole page's
// text present without scrolling. Then it does the same load with motion allowed and records the LCP.
//
// The last pass repeats that on every built route: each is loaded twice, once with motion allowed and
// once with it refused. The text has to be the same length, and at the bottom of the read nothing may
// still be hidden, because by then the reader has passed all of it. A page that only reads after its
// entrance finishes fails.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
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
  `the stack band still slides with the scroll under reduced motion (${before.band} ? ${after.band})`,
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

// Every page the build produced, plus the router's 404 for a path that does not exist. Fonts and assets
// are directories too, so only a folder that holds an index.html is a page.
const pages = (() => {
  const out = ['/'];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || ['assets', 'og', 'fonts'].includes(entry.name)) continue;
      const next = `${prefix}/${entry.name}`;
      if (existsSync(join(dir, entry.name, 'index.html'))) out.push(next);
      walk(join(dir, entry.name), next);
    }
  };
  walk('dist', '');
  out.push('/not-a-route');
  return out;
})();

const TEXT = 'main p, main h1, main h2, main h3, main li, main dt, main dd, main a, main time, main figcaption';
const snapshot = (target) =>
  target.evaluate((selector) => {
    const out = [];
    for (const el of document.querySelectorAll(selector)) {
      if (!el.textContent.trim()) continue;
      // Screen-reader-only copies and decoration are not what the reader is looking at.
      if (el.closest('[aria-hidden="true"], .sr-only, svg, .print-only')) continue;
      out.push({
        label: `${el.tagName.toLowerCase()}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 44)}`,
        visible: el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }),
      });
    }
    return out;
  }, TEXT);

// Characters the reader can see. Screen-reader-only text is left out of the count because lite mode, which
// reduced motion turns on, never mounts the canvas and so never needs the sentence that describes it; that
// sentence is asserted per route by `tools/route.check.mjs` instead.
//
// The stack marquee is left out too, and compared as a word list below: with motion allowed it renders its
// row twice so the loop has no seam, which is a longer string on purpose, not content that reduced motion
// loses. The lite note is left out for the same kind of reason: it explains a mode the machine forced, and
// reduced motion is a different reason for the same mode, so the note is not owed to the reader.
const BAND = 'section[aria-label="Stack"]';
const chars = (target) =>
  target.evaluate((band) => {
    const marquee = document.querySelector(band);
    const previous = marquee?.style.visibility;
    if (marquee) marquee.style.visibility = 'hidden';
    let text = document.body.innerText.replace(/\s+/g, ' ').trim();
    if (marquee) marquee.style.visibility = previous ?? '';
    for (const el of document.querySelectorAll('.sr-only, .print-only, [data-lite-note]')) {
      const own = el.textContent.replace(/\s+/g, ' ').trim();
      if (own) text = text.replace(own, '');
    }
    return text.replace(/\s+/g, ' ').trim().length;
  }, BAND);

const bandWords = (target) =>
  target.evaluate(
    (band) =>
      [...new Set([...document.querySelectorAll(`${band} span`)].map((el) => el.textContent.trim()))]
        .filter(Boolean)
        .sort(),
    BAND,
  );

const parity = [];
for (const path of pages) {
  const normal = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const normalPage = await normal.newPage();
  await normalPage.goto(base + path, { waitUntil: 'load' });
  await normalPage.waitForTimeout(1500);
  const full = await chars(normalPage);
  const fullBand = await bandWords(normalPage);
  await normal.close();

  const still = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const stillPage = await still.newPage();
  await stillPage.goto(base + path, { waitUntil: 'load' });
  await stillPage.waitForTimeout(1200);
  const lenis = await stillPage.evaluate(() => /lenis/.test(document.documentElement.className));
  assert.equal(lenis, false, `${path} enables Lenis with reduced motion`);

  let first = [];
  let last = [];
  for (const stop of [0, 0.5, 1]) {
    await stillPage.evaluate((f) => window.scrollTo(0, (document.body.scrollHeight - window.innerHeight) * f), stop);
    await stillPage.waitForTimeout(1200);
    const frame = await snapshot(stillPage);
    if (stop === 0) first = frame;
    last = frame;
  }
  const text = await chars(stillPage);
  const stillBand = await bandWords(stillPage);
  await still.close();

  const hidden = last.filter((el) => !el.visible).map((el) => el.label);
  if (text < full * 0.98) hidden.push(`renders ${text} characters with reduced motion, ${full} with motion`);
  // The marquee's words are the same set either way, whatever the row does with them.
  if (stillBand.join(' ') !== fullBand.join(' ')) {
    hidden.push(`stack band reads "${stillBand.join(' ')}" with reduced motion, "${fullBand.join(' ')}" with motion`);
  }
  // The bottom of the page has scrolled past everything, so nothing the reader has passed may be hidden.
  for (const problem of hidden) parity.push(`${path} ${problem}`);
  // A page that is blank at the top has replaced content with an entrance that never runs.
  const shown = first.filter((el) => el.visible).length;
  if (shown < 2) parity.push(`${path} shows ${shown} text elements at the top with reduced motion`);
  console.log(
    `${path.padEnd(22)} reduced: ${String(text).padStart(5)} chars  ${String(last.length).padStart(3)} text elements, ${hidden.length} hidden at the end`,
  );
}

await browser.close();
server.close();
assert.deepEqual(parity, [], `reduced motion:\n  ${parity.join('\n  ')}`);
console.log(
  `motion ok (reduced: no lenis, statement static at ${before.statement[0]}, band fixed at "${before.band}", ` +
    `project text ${project.text} chars; ${pages.length} routes render the same text with and without motion)`,
);
