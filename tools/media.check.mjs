// Run with `node tools/media.check.mjs` after `npm run build`. Every 3D scene on this site is drawn over a
// still (`.poster`) that stands in while the webgl context compiles and on browsers without
// WebGL. The still only fades once a frame has drawn - but the marker that hides it was set when the
// context was created, so a scene whose model failed to load left the reader with an empty box and no
// picture at all. Each case below breaks one request and reads what the reader is left looking at.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

// The hero has no still: Jolly runs in from off screen instead.
const routes = ['/work/nexus'];
const cases = [
  {
    name: 'nothing broken',
    block: [],
    // The still goes away only because the scene replaced it.
    want: { poster: 'hidden' },
  },
  {
    name: 'model 404',
    block: ['**/*.glb'],
    // The hero is nothing but that model, so its still is the only picture left; a page whose scene is
    // drawn without it still has a canvas and may drop the still as usual.
    want: { poster: 'kept-if-bare' },
  },
  {
    name: 'poster 404',
    block: ['**/poster/*.webp'],
    // No still either: the page must keep its text and mark the hole rather than draw a broken glyph.
    want: { poster: 'broken' },
  },
];

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const rows = [];

for (const testCase of cases) {
  for (const route of routes) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    for (const pattern of testCase.block) await page.route(pattern, (route) => route.abort());
    await page.goto(`${base}${route}`, { waitUntil: 'load' });
    await page.waitForSelector('main > section', { state: 'attached', timeout: 15000 });
    // Long enough for the idle mount, the compile, and the 0.6s fade of the still.
    await page.waitForTimeout(6000);

    const seen = await page.evaluate(() => {
      const img = document.querySelector('[data-poster] img');
      const style = img && getComputedStyle(img);
      const box = img && img.getBoundingClientRect();
      return {
        stage: document.documentElement.dataset.stage ?? null,
        canvases: document.querySelectorAll('canvas').length,
        heading: document.querySelector('h1')?.textContent?.trim() ?? '',
        poster: img
          ? {
              opacity: Number(style.opacity),
              drawn: Number(style.opacity) > 0 && box.width > 0 && box.height > 0,
              broken: img.hasAttribute('data-broken'),
              width: Math.round(box.width),
              height: Math.round(box.height),
            }
          : null,
      };
    });

    const label = `${testCase.name} ${route}`;
    if (!seen.heading) problems.push(`${label}: the page has no h1 once the request fails`);
    if (!seen.poster) {
      problems.push(`${label}: no poster still on the page`);
    } else {
      if (!seen.poster.width || !seen.poster.height) problems.push(`${label}: the poster box collapsed`);
      // The rule under test: a still may only be hidden by something that is drawing in its place.
      if (!seen.poster.drawn && !seen.canvases) {
        problems.push(`${label}: the still is gone and no canvas took its place - the box is blank`);
      }
      if (testCase.want.poster === 'hidden' && (seen.poster.drawn || !seen.canvases)) {
        problems.push(`${label}: a clean load did not replace the still with a scene`);
      }
      // The hero is that one model: with it blocked there is nothing else to draw, so the still is the
      // page. This is the exact box that used to come up empty.
      if (testCase.want.poster === 'kept-if-bare' && route === '/' && !seen.poster.drawn) {
        problems.push(`${label}: the hero model failed and its still was hidden too - the box is blank`);
      }
      if (testCase.want.poster === 'broken' && !seen.poster.broken) {
        problems.push(`${label}: the image failed and nothing marked it`);
      }
    }

    rows.push({
      label,
      stage: seen.stage ?? '-',
      canvas: seen.canvases,
      poster: seen.poster ? `${Math.round(seen.poster.opacity * 100)}%${seen.poster.broken ? ' broken' : ''}` : '-',
    });
    await context.close();
  }
}

await browser.close();
server.close();

for (const row of rows) {
  console.log(
    `${row.label.padEnd(28)} stage ${String(row.stage).padEnd(6)} canvas ${row.canvas}  poster ${row.poster}`,
  );
}

assert.deepEqual(problems, [], `media:\n  ${problems.join('\n  ')}`);
console.log(
  `media ok (${cases.length} broken requests x ${routes.length} routes: a failed model leaves the still ` +
    `in place, a failed still keeps its box, and a clean load still replaces the still with the scene)`,
);
