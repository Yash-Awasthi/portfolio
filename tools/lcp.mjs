// Run with `npm run lcp` after `npm run build`. Finds the element that is actually the LCP on each route,
// under a throttled phone profile: Slow 4G (1.6 Mbps down, 150 ms RTT) and a 4× CPU slowdown.
//
// This is the question the budget in `tools/budget.json` cannot answer. "LCP 6.5 s" says the page is slow;
// naming the element says which element to make fast. On every route here the answer is the headline text,
// which is why the hero is text-first and the 3D is deferred — not a happy accident to be re-broken later.
import { chromium } from 'playwright';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';

const ROUTES = ['/', `/work/${PROJECTS[0].slug}`, '/notes', '/resume'];
const SLOW_4G = { download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 };

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

const rows = [];
for (const route of ROUTES) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    downloadThroughput: SLOW_4G.download,
    uploadThroughput: SLOW_4G.upload,
    latency: SLOW_4G.latency,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  // The observer runs before any page script so the entry is never missed.
  await page.addInitScript(() => {
    window.__lcp = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const el = entry.element;
        window.__lcp.push({
          time: Math.round(entry.startTime),
          size: Math.round(entry.size),
          tag: el?.tagName ?? 'unknown',
          id: el?.id ?? '',
          cls: (el?.className ?? '').toString().slice(0, 60),
          text: (el?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60),
          url: entry.url ?? '',
        });
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });

  await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForTimeout(4000);
  const entries = await page.evaluate(() => window.__lcp);
  const last = entries[entries.length - 1];
  if (!last) throw new Error(`${route} reported no LCP entry`);
  rows.push({ route, ...last });
  console.log(
    `${route.padEnd(16)} LCP ${String(last.time).padStart(5)} ms  <${last.tag.toLowerCase()}>  ${last.id || last.cls}  "${last.text}"`,
  );
  await context.close();
}

await browser.close();
server.close();

// A failing route (no LCP) already threw; this keeps the printout honest about what it measured.
const worst = rows.reduce((a, b) => (b.time > a.time ? b : a));
console.log(`lcp: ${rows.length} routes on Slow 4G at 4x CPU, worst ${worst.route} at ${worst.time} ms`);
