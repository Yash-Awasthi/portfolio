// Run with `node tools/shots.mjs [outDir]` after `npm run build`. Captures each route at three widths so a
// layout change can be looked at instead of argued about. Viewport-sized frames at four scroll positions:
// the home page is far taller than the 16384px a full-page screenshot allows.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';

const out = process.argv[2] ?? 'design/screens/latest';
const routes = [
  ['home', '/'],
  ['project', `/work/${PROJECTS[0].slug}`],
  ['notfound', '/not-a-route'],
  ['resume', '/resume'],
];
const widths = [360, 768, 1440];
const stops = [0, 0.25, 0.5, 0.75];

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
mkdirSync(out, { recursive: true });
for (const [name, route] of routes) {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await page.goto(`${base}${route}`, { waitUntil: 'load' });
    await page.waitForTimeout(2600);
    for (const [i, stop] of stops.entries()) {
      await page.evaluate((f) => window.scrollTo(0, (document.body.scrollHeight - window.innerHeight) * f), stop);
      await page.waitForTimeout(900);
      const file = join(out, `${name}-${width}-${i}.png`);
      await page.screenshot({ path: file, animations: 'disabled', timeout: 60000 });
      console.log(file);
    }
    await page.close();
  }
}
await browser.close();
server.close();
