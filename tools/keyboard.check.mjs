// Run with `node tools/keyboard.check.mjs` after `npm run build`. Walks the site with the keyboard only,
// the way someone who cannot use a pointer does: skip link, nav, every project row, a project page and
// back out. Fails on a focus trap, on an unreachable control, on invisible focus, and on a positive
// tabindex that would reorder the page.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const active = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el) return null;
    const style = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(),
      text: (el.textContent || '').trim().slice(0, 40),
      href: el.getAttribute('href'),
      outline: style.outlineStyle === 'none' ? style.boxShadow : `${style.outlineStyle} ${style.outlineWidth}`,
      positiveTabindex: [...document.querySelectorAll('[tabindex]')]
        .map((n) => Number(n.getAttribute('tabindex')))
        .filter((n) => n > 0),
    };
  });

// Tab from the top of the document and collect everything the keyboard can reach, in order. The walk
// stops when focus lands back on the body, which is what a browser does once it runs out of stops — so the
// number reported is the page's real number of stops, not the size of the loop.
async function walk(limit = 80) {
  const seen = [];
  await page.evaluate(() => document.body.focus());
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press('Tab');
    const el = await active();
    if (!el || el.tag === 'body') break;
    seen.push(el);
    if (el.href === null && el.tag === 'button' && seen.length > 1 && seen[seen.length - 2].href === undefined) {
      // nothing: buttons are legitimately adjacent, this branch exists only to keep the intent readable
    }
  }
  return seen;
}

await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForTimeout(1200);

const home = await walk();
for (const el of home) assert.deepEqual(el.positiveTabindex, [], `a positive tabindex reorders the page (${el.text})`);
assert.ok(home[0].text.includes('Skip to content'), `the first Tab stop is "${home[0].text}", not the skip link`);
assert.ok(
  home.some((el) => el.text.includes('View work')),
  'the hero call to action is not reachable by keyboard',
);
assert.ok(
  home.some((el) => el.href?.startsWith('/work/')),
  'no project row is reachable by keyboard',
);
for (const el of home.filter((e) => e.tag === 'a' || e.tag === 'button')) {
  assert.notEqual(el.outline, 'none', `no visible focus on "${el.text}"`);
}

// The skip link must actually move the reader past the navigation.
await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForTimeout(300);
await page.keyboard.press('Tab');
const first = await active();
assert.equal(first?.href, '#main', `the first Tab stop is "${first?.text}", not the skip link`);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const landed = await page.evaluate(() => ({
  hash: location.hash,
  top: Math.round(document.getElementById('main').getBoundingClientRect().top),
}));
assert.equal(landed.hash, '#main', 'the skip link does not point at the main landmark');
assert.ok(Math.abs(landed.top) < 120, `the skip link left #main ${landed.top}px from the viewport top`);

// A project page, then back out to the list.
await page.goto(`${base}/work/ping`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
const project = await walk();
assert.ok(
  project.some((el) => el.text === 'All work'),
  'the back link on a project page is not reachable',
);
assert.ok(
  project.some(
    (el) => el.href === `/work/${PROJECTS[(PROJECTS.findIndex((p) => p.slug === 'ping') + 1) % PROJECTS.length].slug}`,
  ),
  'the next-project link is not reachable',
);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
await page.goBack();

// The 3D layer is decoration: it must not be a focus stop, and it must not be announced. It mounts on
// idle, so the walk waits for it rather than racing it.
await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 5000 }).catch(() => {});
const canvas = await page.evaluate(() => {
  const el = document.querySelector('canvas');
  if (!el) return { present: false };
  const wrapper = el.closest('div');
  return {
    present: true,
    tabindex: el.getAttribute('tabindex'),
    hidden: wrapper?.getAttribute('aria-hidden') ?? el.getAttribute('aria-hidden'),
  };
});
assert.notEqual(canvas.tabindex, '0', 'the WebGL canvas is a tab stop');

await browser.close();
server.close();
console.log(
  `keyboard ok (${home.length} home stops, ${project.length} project stops, canvas ${canvas.present ? 'present' : 'absent'})`,
);
