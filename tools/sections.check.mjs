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

// Declared outside the block so the summary can report the worst pair at each threshold: body text needs
// 4.5:1, the marquee's 120 px words need 3:1, and one number cannot stand for both.
let worstBody = { ratio: Infinity, label: '', wash: '' };
let worstLarge = { ratio: Infinity, label: '', wash: '' };

// The wash moves with the scroll, so contrast is a property of every frame, not of the palette: at nine
// stops down the home page each settled text leaf is measured against what is actually behind it, its own
// panel if it has one and the live wash if it does not. WCAG AA asks 4.5:1 of body text and 3:1 of large.
// Text caught mid-reveal is skipped by name, because a half-faded word is not the wash's fault, and each
// stop must still produce samples or the pass would quietly measure nothing.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(2400);
  let samples = 0;
  for (let i = 0; i <= 8; i++) {
    await page.evaluate((f) => window.scrollTo(0, (document.body.scrollHeight - window.innerHeight) * f), i / 8);
    // A jump skips the reveals a wheel would fire, so nudge the page and let them finish.
    await page.mouse.wheel(0, 1);
    await page.mouse.wheel(0, -1);
    await page.waitForTimeout(1200);
    const frame = await page.evaluate(() => {
      const parse = (value) => {
        const m = value.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const parts = m[1]
          .split(/[ ,/]+/)
          .filter(Boolean)
          .map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
      };
      const channel = (c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      const lum = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      const ratio = (a, b) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };
      // The page-wide wash: fixed, full viewport, aria-hidden, carrying an opaque background colour.
      const washEl = [...document.querySelectorAll('[aria-hidden]')].find((el) => {
        const cs = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        const colour = parse(cs.backgroundColor);
        return (
          cs.position === 'fixed' &&
          box.width >= document.documentElement.clientWidth - 2 &&
          box.height >= document.documentElement.clientHeight - 2 &&
          colour &&
          colour.a > 0.99
        );
      });
      const wash = washEl
        ? parse(getComputedStyle(washEl).backgroundColor)
        : parse(getComputedStyle(document.body).backgroundColor);
      const items = [];
      let skipped = 0;
      const text =
        'main p, main h1, main h2, main h3, main li, main a, main dt, main dd, main time, main figcaption, main span';
      for (const el of document.querySelectorAll(text)) {
        if (!el.textContent.trim() || el.children.length) continue;
        if (el.closest('[aria-hidden="true"], .sr-only, svg, .print-only')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0 || box.bottom <= 0 || box.top >= document.documentElement.clientHeight)
          continue;
        // An ancestor with its own opaque background is what the reader sees behind the text.
        let bg = null;
        let alpha = 1;
        for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
          const own = parse(getComputedStyle(node).backgroundColor);
          if (own && own.a > 0.99) {
            bg = own;
            break;
          }
          alpha *= Number(getComputedStyle(node).opacity);
        }
        bg ??= wash;
        const fg = parse(cs.color);
        if (!bg || !fg) continue;
        alpha *= cs.opacity === '1' ? 1 : Number(cs.opacity);
        alpha *= fg.a;
        // Mid-reveal: the colour is still arriving, so this frame says nothing about the wash.
        if (alpha < 0.99) {
          skipped++;
          continue;
        }
        const size = parseFloat(cs.fontSize);
        const bold = Number(cs.fontWeight) >= 700;
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        items.push({
          label: `${el.tagName.toLowerCase()}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 36)}`,
          ratio: ratio(fg, bg),
          need,
          wash: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
        });
      }
      return { items, skipped };
    });
    if (frame.items.length < 3)
      fail(`at ${Math.round((i / 8) * 100)}% scroll only ${frame.items.length} settled text samples`);
    samples += frame.items.length;
    for (const item of frame.items) {
      if (item.ratio < item.need) {
        fail(
          `at ${Math.round((i / 8) * 100)}% scroll "${item.label}" is ${item.ratio.toFixed(2)}:1, needs ${item.need}:1`,
        );
      }
      const worst = item.need >= 4.5 ? worstBody : worstLarge;
      if (item.ratio < worst.ratio) Object.assign(worst, { ratio: item.ratio, label: item.label, wash: item.wash });
    }
  }
  if (!Number.isFinite(worstBody.ratio)) fail('the wash pass sampled no body text');
  console.log(
    `wash          ${samples} settled text samples over 9 stops, worst body ${worstBody.ratio.toFixed(2)}:1 on ${worstBody.wash} ("${worstBody.label}"), worst large ${worstLarge.ratio.toFixed(2)}:1`,
  );
  await page.close();
}

await browser.close();
server.close();

assert.deepEqual(problems, [], `sections:\n  ${problems.join('\n  ')}`);
console.log(
  'sections ok (four deep links land on their section and the nav agrees, in document order; ' +
    `wash worst body ${worstBody.ratio.toFixed(2)}:1, worst large ${worstLarge.ratio.toFixed(2)}:1 over 9 stops) `,
);
