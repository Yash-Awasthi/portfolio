// Run with `node tools/longtask.mjs` after `npm run build`. Every main-thread task over 50 ms on each
// route, under the same throttled phone profile as tools/lcp.mjs, so "the page feels slow" becomes a
// list of tasks with a duration and a cause.
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';

const EXTRA = ['/notes', '/resume', '/experience', '/certifications', '/not-a-route'];
const ROUTES = ['/', ...PROJECTS.map((p) => `/work/${p.slug}`), ...EXTRA].filter((route) => {
  if (route === '/not-a-route') return true;
  const file = route === '/' ? 'dist/index.html' : `dist${route}/index.html`;
  return existsSync(file);
});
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
  await page.addInitScript(() => {
    window.__tasks = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        window.__tasks.push({ start: Math.round(e.startTime), dur: Math.round(e.duration) });
    }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForTimeout(6000);
  const tasks = await page.evaluate(() => window.__tasks);
  const slow = tasks.filter((t) => t.dur > 50).sort((a, b) => b.dur - a.dur);
  rows.push({ route, count: slow.length, worst: slow[0]?.dur ?? 0, tbt: slow.reduce((n, t) => n + t.dur - 50, 0) });
  console.log(
    `${route.padEnd(24)} tasks>50ms ${String(slow.length).padStart(2)}  worst ${String(slow[0]?.dur ?? 0).padStart(4)} ms  TBT ${rows[rows.length - 1].tbt} ms`,
  );
  await context.close();
}

await browser.close();
server.close();
const worst = rows.reduce((a, b) => (b.worst > a.worst ? b : a));
const tbt = rows.reduce((a, b) => (b.tbt > a.tbt ? b : a));
console.log(
  `longtasks: ${rows.length} routes, worst task ${worst.worst} ms on ${worst.route}, worst TBT ${tbt.tbt} ms on ${tbt.route}`,
);
