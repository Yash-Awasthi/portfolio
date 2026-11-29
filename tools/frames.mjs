// Run with `node tools/frames.mjs` after `npm run build` (and `--force-slow` to exercise the degrade
// path). It serves `dist/`, opens the home page and a project page in headless Chromium, waits for the
// canvas, then samples rAF deltas in page context for ~6 s and prints what the frame monitor saw.
//
// The numbers are headless numbers from this machine, not a mid-range laptop: see the renderer line.
// `--force-slow` wraps rAF with a deliberate long task per frame, so the monitor's p90 crosses its
// threshold and the published tier drops while the canvas keeps drawing.
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';

const FORCE = process.argv.includes('--force-slow');
const ROUTES = ['/', `/work/${PROJECTS[0].slug}`].filter((route) =>
  existsSync(route === '/' ? 'dist/index.html' : `dist${route}/index.html`),
);
const SAMPLE_MS = FORCE ? 12000 : 6000; // a forced-slow scene needs longer for the 2 s + 2 s hysteresis

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {});

// Say which GPU is actually behind "headless", instead of implying it is the reader's machine.
{
  const probe = await browser.newPage();
  const renderer = await probe.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'no webgl2';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  console.log(`frames    headless chromium on ${renderer}`);
  await probe.close();
}

const stats = (deltas) => {
  const clean = deltas.filter((d) => d > 0 && d < 500).sort((a, b) => a - b);
  if (!clean.length) return { frames: 0, median: 0, p90: 0 };
  const at = (p) => clean[Math.min(clean.length - 1, Math.floor(clean.length * p))];
  return { frames: clean.length, median: at(0.5), p90: at(0.9) };
};

for (const route of ROUTES) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  // The site treats four cores as a machine that would rather not draw three.js, and the CI runner
  // reports exactly four: without this there is no canvas to measure frames on.
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }));

  if (FORCE) {
    await page.addInitScript(() => {
      window.__framesSlow = false;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          if (window.__framesSlow) {
            // burn main-thread time inside the frame, like a page that cannot keep up
            const end = performance.now() + 32;
            while (performance.now() < end) {
              // deliberate long task
            }
          }
          cb(t);
        });
    });
  }

  await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 60_000 });
  const canvas = await page
    .waitForSelector('canvas', { timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  await page
    .waitForFunction(() => document.documentElement.dataset.stage === 'live', null, { timeout: 20_000 })
    .catch(() => {});
  const live = (await page.evaluate(() => document.documentElement.dataset.stage)) === 'live';

  if (FORCE) {
    await page.evaluate(() => {
      window.__framesSlow = true;
    });
  }

  const sample = await page.evaluate(
    ({ ms, stopEarly }) =>
      new Promise((done) => {
        const deltas = [];
        const tiers = [];
        let last = 0;
        const start = performance.now();
        const until = start + ms;
        const step = (t) => {
          if (last) deltas.push(t - last);
          last = t;
          const tier = document.documentElement.dataset.frames;
          if (tier && tiers[tiers.length - 1] !== tier) tiers.push(tier);
          // The forced run only needs the tier to move; waiting out the whole window would make the
          // check slow on a machine that is already contended.
          const dropped = stopEarly && t - start > 5000 && Number(tier) < 1;
          if (!dropped && t < until) requestAnimationFrame(step);
          else done({ deltas, tiers });
        };
        requestAnimationFrame(step);
      }),
    { ms: SAMPLE_MS, stopEarly: FORCE },
  );

  const { frames, median, p90 } = stats(sample.deltas);
  const tier = sample.tiers.at(-1) ?? (await page.evaluate(() => document.documentElement.dataset.frames)) ?? 'none';
  const path = sample.tiers.length ? sample.tiers.join(' -> ') : tier;
  console.log(
    `${route.padEnd(24)} frames ${String(frames).padStart(3)}  median ${median.toFixed(1)} ms  p90 ${p90.toFixed(1)} ms  tier ${tier}  canvas ${canvas ? 'yes' : 'no'}  live ${live ? 'yes' : 'no'}  saw ${path}`,
  );
  await context.close();
}

await browser.close();
server.close();
