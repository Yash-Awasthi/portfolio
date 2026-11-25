// Run with `node tools/reflow.check.mjs` after `npm run build`. Every route must fit the viewport without
// sideways scroll, and 320 px is what a 1280 px screen actually sees at 400% zoom.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (message) => problems.push(message);

const routes = ['/', '/notes', '/resume', '/work/nexus', '/not-a-route'];
const widths = [320, 640, 1280];

for (const route of routes) {
  const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
  const got = {};
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${base}${route}`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const { w, sw } = await page.evaluate(() => ({ w: window.innerWidth, sw: document.documentElement.scrollWidth }));
    got[width] = sw;
    if (sw > w + 1) fail(`${route} at ${width} px scrolls sideways: innerWidth ${w}, scrollWidth ${sw}`);
    if (width === 320) {
      // The hydration render replaces the prerendered markup, so the heading can be missing or zero-height
      // for a few frames; the app flags the moment it settles, and the check reads it after that.
      await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      if (!(await page.locator('h1').first().isVisible())) fail(`${route}: no visible h1 at 320 px`);
    }
  }
  console.log(`${route.padEnd(14)} 320:${got[320]} 640:${got[640]} 1280:${got[1280]}`);
  await page.close();
}

await browser.close();
server.close();

assert.deepEqual(problems, [], `reflow:\n  ${problems.join('\n  ')}`);
console.log('reflow ok (5 routes x 3 widths, 320/640/1280, no sideways scroll)');
