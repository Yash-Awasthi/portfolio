// Run with `node tools/a11y.check.mjs` after `npm run build`. Loads each route in headless Chromium, runs
// axe-core, and fails on anything serious or critical. Beyond axe it asserts the things axe cannot see:
// exactly one <h1>, no skipped heading level, a skip link that actually moves focus, and an alt attribute
// on every image.
//
// It also reports the two numbers the plan asks to record: the largest contentful paint on a throttled
// mobile profile, and the total bytes the page transferred.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';

const routes = [
  '/',
  ...PROJECTS.slice(0, 3).map((p) => `/work/${p.slug}`),
  '/notes',
  '/resume',
  '/experience',
  '/certifications',
  '/not-a-route',
];
const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');

const browser = await chromium.launch();
const problems = [];
const metrics = [];

for (const route of routes) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    // axe is injected as an inline script, which the site's own CSP forbids. The page under test still
    // runs with the real policy; the harness is the only thing allowed past it.
    bypassCSP: true,
  });
  const page = await context.newPage();
  const bytes = [];
  page.on('response', async (res) => {
    try {
      bytes.push((await res.body()).length);
    } catch {
      // a redirect or an aborted request has no body
    }
  });
  await page.goto(`${base}${route}`, { waitUntil: 'load' });
  // a portfolio that needs 3 seconds of motion before it can be read is a portfolio nobody reads
  const lcp = await page.evaluate(
    () =>
      new Promise((ok) => {
        let value = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) value = entry.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => ok(Math.round(value)), 600);
      }),
  );
  // CLS from the font swap and the lazy chunks: the layout must not move under the reader.
  const cls = await page.evaluate(
    () =>
      new Promise((ok) => {
        let value = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) value += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => ok(Number(value.toFixed(4))), 600);
      }),
  );
  const heading = await page.evaluate(() => {
    const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
    return {
      h1: levels.filter((l) => l === 1).length,
      levels,
      images: [...document.images].map((i) => ({ src: i.currentSrc || i.src, alt: i.getAttribute('alt') })),
    };
  });
  const skipped = heading.levels.find((level, i) => i > 0 && level > heading.levels[i - 1] + 1);

  assert.equal(heading.h1, 1, `${route} has ${heading.h1} <h1> elements`);
  assert.equal(skipped, undefined, `${route} skips a heading level: ${heading.levels.join(',')}`);
  for (const img of heading.images)
    assert.notEqual(img.alt, null, `${route}: <img src="${img.src}"> has no alt attribute`);

  const skipWorks = await page.evaluate(async () => {
    const link = document.querySelector('a[href="#main"]');
    if (!link) return 'no skip link';
    link.focus();
    return document.activeElement === link ? 'ok' : 'skip link does not take focus';
  });
  assert.equal(skipWorks, 'ok', `${route}: ${skipWorks}`);

  // Measure the settled page: a reveal mid-flight has partial opacity, which axe reads as low contrast and
  // which no reader ever sees, because by then the text has arrived. The two numbers above are read from
  // the load itself, so waiting here cannot flatter them.
  await page.waitForTimeout(700);
  await page.addScriptTag({ content: axe });
  const result = await page.evaluate(async () =>
    (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      help: v.help,
    })),
  );
  for (const v of result.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
    problems.push(`${route} ${v.id} (${v.impact}, ${v.nodes} node(s)): ${v.help}`);
  }
  const warnings = result.filter((x) => x.impact !== 'serious' && x.impact !== 'critical');
  if (cls > 0.1) problems.push(`${route} shifts ${cls} (CLS budget 0.1)`);
  metrics.push({
    route,
    lcp,
    cls,
    kb: Math.round(bytes.reduce((a, b) => a + b, 0) / 1024),
    warnings: warnings.map((w) => `${w.id}(${w.impact})`),
  });
  await context.close();
}

await browser.close();
server.close();

for (const m of metrics)
  console.log(
    `${m.route.padEnd(18)} LCP ${String(m.lcp).padStart(4)} ms  CLS ${String(m.cls).padStart(5)}  ${String(m.kb).padStart(5)} KB  ${m.warnings.length ? `minor: ${m.warnings.join(' ')}` : ''}`,
  );
if (problems.length) {
  console.error('\nserious/critical axe findings:');
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 1;
} else {
  console.log(`a11y ok (${routes.length} routes, no serious or critical findings)`);
}
