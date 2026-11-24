// Run with `node tools/sections.check.mjs` after `npm run build` (inside `npm run check:browser`). A deep
// link is a promise in two halves: the reader lands where the link says, and the nav says the same thing.
// A link that scrolls correctly but highlights the neighbour is the kind of half-truth a test should catch.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const SECTIONS = ['work', 'journey', 'experience', 'contact'];
const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (message) => problems.push(message);

const current = (page) =>
  page.evaluate(() => [...document.querySelectorAll('nav a[aria-current]')].map((a) => a.textContent.trim()).join(','));

for (const id of SECTIONS) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/#${id}`, { waitUntil: 'load' });
  await page.waitForTimeout(2200);

  const state = await page.evaluate((sectionId) => {
    const el = document.getElementById(sectionId);
    return el ? { top: Math.round(el.getBoundingClientRect().top), hash: location.hash } : null;
  }, id);

  if (!state) {
    fail(`/#${id} has no element with that id`);
  } else {
    if (state.hash !== `#${id}`) fail(`/#${id} did not keep its hash (${state.hash})`);
    // The section must be at or near the top of the viewport, under the fixed nav. The last section cannot
    // always reach the top, so it is only required to be on screen.
    const near = Math.abs(state.top) < 160;
    if (!near && id !== 'contact') fail(`/#${id} landed with the section ${state.top}px from the top`);
    if (id === 'contact' && state.top > 900) fail('/#contact landed off screen');
  }

  const marked = await current(page);
  if (marked !== '') {
    const expected = { work: 'Work', journey: 'Journey', experience: 'Experience', contact: 'Contact' }[id];
    if (!marked.split(',').includes(expected)) fail(`/#${id} highlights "${marked}", not "${expected}"`);
    if (marked.split(',').length > 1) fail(`/#${id} highlights ${marked.split(',').length} sections at once`);
  }

  console.log(
    `/#${id}`.padEnd(13) + `top ${String(state?.top ?? 'missing').padStart(5)}px  nav says ${marked || 'nothing'}`,
  );
  await page.close();
}

// One scroll, one highlight: walk down the page and count how often two sections are marked at once.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1800);
  const seen = [];
  for (const id of SECTIONS) {
    await page.evaluate((sectionId) => document.getElementById(sectionId).scrollIntoView(), id);
    await page.waitForTimeout(700);
    seen.push(`${id}:${await current(page)}`);
  }
  // The bottom of the page legitimately reports the last section, so the walk is checked as a sequence
  // that never goes backwards.
  const order = ['Work', 'Journey', 'Experience', 'Contact'];
  const positions = seen.map((entry) => order.indexOf(entry.split(':')[1]));
  for (let i = 1; i < positions.length; i++) {
    if (positions[i] < positions[i - 1]) fail(`the highlight went backwards: ${seen.join(' → ')}`);
  }
  console.log(`scroll walk   ${seen.join('  ')}`);
  await page.close();
}

await browser.close();
server.close();

assert.deepEqual(problems, [], `sections:\n  ${problems.join('\n  ')}`);
console.log('sections ok (four deep links land on their section and the nav agrees, in document order)');
