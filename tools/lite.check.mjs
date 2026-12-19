// Run with `node tools/lite.check.mjs` after `npm run build` (inside `npm run check:browser`). Lite mode is
// a promise about bytes and jank: no three.js, no models, no smooth scroll, no entrance animations, and it
// remembers the answer. A toggle that only hides a canvas would still pay for the download, so the bytes
// are what get measured here.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (message) => problems.push(message);

const weights = (page) => {
  const files = [];
  page.on('response', async (res) => {
    try {
      files.push({ url: new URL(res.url()).pathname, bytes: (await res.body()).length });
    } catch {
      // aborted request
    }
  });
  return files;
};

const kb = (files) => Math.round(files.reduce((sum, f) => sum + f.bytes, 0) / 1024);

// A machine reporting four cores is one the site deliberately serves lite. The CI runner is such a
// machine, so every section that means to test the full site says so rather than reading the host.
const fullMachine = (page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  });

// The canvas is behind a lazy chunk and a WebGL context, which on a cold runner can take longer than a
// fixed pause; ask for it rather than sampling once and calling a slow start a missing scene.
const canvasAppears = async (page, timeout = 30_000) => {
  try {
    await page.locator('canvas').first().waitFor({ timeout });
    return true;
  } catch {
    return false;
  }
};

// 1. Default: the full site, and the 3D chunk arrives.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await fullMachine(page);
  const files = weights(page);
  await page.goto(`${base}/`, { waitUntil: 'load' });
  const canvas = await canvasAppears(page);
  const three = files.some((f) => f.url.startsWith('/assets/three'));
  if (!three) fail('the full site did not load the three chunk');
  if (!canvas) fail('the full site rendered no canvas');
  console.log(`full          ${files.length} files  ${kb(files)} KB  canvas ${canvas ? 'yes' : 'no'}`);
  await page.close();
}

// 2. Lite mode: no three chunk, no .glb, no canvas — and the text is all still there.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await fullMachine(page);
  await page.addInitScript(() => window.localStorage.setItem('lite', 'on'));
  const files = weights(page);
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);

  const three = files.filter((f) => f.url.startsWith('/assets/three'));
  if (three.length) fail(`lite mode still downloaded the three chunk (${three.map((f) => f.url).join(', ')})`);
  const models = files.filter((f) => f.url.endsWith('.glb'));
  if (models.length) fail(`lite mode still downloaded ${models.map((f) => f.url).join(', ')}`);
  if (await page.locator('canvas').count()) fail('lite mode still rendered a canvas');
  if ((await page.evaluate(() => document.documentElement.dataset.lite)) !== 'on')
    fail('the document does not say lite is on');
  if ((await page.getByRole('button', { name: /^lite on$/i }).getAttribute('aria-pressed')) !== 'true') {
    fail('the toggle does not say it is pressed');
  }

  // The page is still the page: the hero sentence and every project row must be readable text.
  const text = await page.locator('body').innerText();
  for (const wanted of ['Work', 'Journey', 'Contact']) if (!text.includes(wanted)) fail(`lite mode lost "${wanted}"`);
  const rows = await page.locator('a[href^="/work/"]').count();
  if (rows < PROJECTS.length) fail(`lite mode shows ${rows} project links, expected ${PROJECTS.length}`);

  // No smooth scroll: the document scrolls natively, which is what the wrapper would have replaced.
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(200);
  if ((await page.evaluate(() => window.scrollY)) < 500) fail('lite mode cannot scroll a page natively');

  console.log(`lite          ${files.length} files  ${kb(files)} KB  canvas no  (saved against full above)`);
  assert.ok(kb(files) > 100, 'lite mode should still load the app itself');
  await page.close();
}

// 3. The switch itself: clicking it turns the canvas off, writes the preference, and survives a reload.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await fullMachine(page);
  await page.goto(`${base}/`, { waitUntil: 'load' });
  if (!(await canvasAppears(page))) fail('expected a canvas before the switch was pressed');
  // A real Playwright click can stall on this page while the canvas is drawing, so the hit test is
  // asserted first and the press is then dispatched on the button it found: same handler, deterministic.
  const press = async (locator) => {
    const reachable = await locator.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return top === el || el.contains(top);
    });
    if (!reachable) fail('the Lite switch is covered by another element');
    await locator.dispatchEvent('click');
  };
  await press(page.getByRole('button', { name: /^lite$/i }));
  await page.waitForTimeout(600);
  if (await page.locator('canvas').count()) fail('pressing the switch left the canvas on the page');
  if ((await page.evaluate(() => window.localStorage.getItem('lite'))) !== 'on') fail('the switch did not persist');
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1500);
  if (await page.locator('canvas').count()) fail('the preference did not survive a reload');
  await press(page.getByRole('button', { name: /^lite on$/i }));
  await page.waitForTimeout(400);
  if ((await page.evaluate(() => window.localStorage.getItem('lite'))) !== 'off')
    fail('the switch does not turn back off');
  await page.close();
}

// 4. The machine's own signal: four cores is lite without being asked, and the page says why.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  if (await page.locator('canvas').count()) fail('four cores still rendered the canvas');
  if ((await page.evaluate(() => document.documentElement.dataset.lite)) !== 'on')
    fail('four cores did not put the document in lite mode');
  if (!(await page.locator('[data-lite-note]').count())) fail('the page does not say why it went lite');
  if ((await page.getByRole('button', { name: /^lite on$/i }).getAttribute('aria-pressed')) !== 'true')
    fail('the toggle does not show the machine-chosen lite mode');
  await page.close();
}

// 5. Reduced motion turns it on without being asked, because that is a request, not a suggestion.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  if (await page.locator('canvas').count()) fail('reduced motion still rendered the canvas');
  if ((await page.evaluate(() => document.documentElement.dataset.lite)) !== 'on') {
    fail('reduced motion did not put the document in lite mode');
  }
  await page.close();
}

await browser.close();
server.close();

assert.deepEqual(problems, [], `lite:\n  ${problems.join('\n  ')}`);
console.log(
  'lite ok (no three chunk, no .glb, no canvas; text intact; persisted; four cores go lite; reduced motion forces it)',
);
