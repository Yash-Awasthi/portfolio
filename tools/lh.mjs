// Run with `npm run lh` after `npm run build`. Lighthouse on the built site with the mobile profile
// Lighthouse ships (4x CPU slowdown, slow 4G): the closest thing to the recruiter's phone that runs in a
// terminal. Uses the Chromium Playwright already downloaded, so there is no second browser to install.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';

function chromium() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const dir of [
    join('AppData', 'Local', 'ms-playwright'),
    'ms-playwright',
    join('Library', 'Caches', 'ms-playwright'),
    '.cache/ms-playwright',
  ]) {
    const root = join(homedir(), dir);
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse()) {
      for (const rel of [
        'chrome-win64/chrome.exe',
        'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
        'chrome-linux/chrome',
      ]) {
        const file = join(root, entry, rel);
        if (existsSync(file)) return file;
      }
    }
  }
  return undefined;
}

// Budgets live in tools/budget.json; this file is generated so the numbers cannot drift from the
// ones `npm run size --assert` checks.
const budget = JSON.parse(readFileSync('tools/budget.json', 'utf8'));
// An argument means "measure this URL instead of dist/": the preview workflow passes the deployed URL.
const target = process.argv.slice(2).find((arg) => arg.startsWith('http'));
// Without one, measure the build the way Vercel serves it, through tools/serve.mjs: filesystem-first, with
// the headers from vercel.json. LHCI's own static server 404s on /work/<slug>, because the prerendered
// pages are directories and it never looks for their index.html.
const local = target ? null : await serve(0);
const origin = target ?? `http://127.0.0.1:${local.address().port}`;
const collect = {
  url: target ? [target] : [`${origin}/`, `${origin}/work/nexus`],
  numberOfRuns: 1,
  settings: { onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] },
};
writeFileSync(
  'lighthouserc.json',
  JSON.stringify(
    {
      ci: {
        collect,
        assert: {
          assertions: {
            'categories:performance': ['error', { minScore: budget.performanceScore }],
            'largest-contentful-paint': ['error', { maxNumericValue: budget.lcp }],
            'cumulative-layout-shift': ['error', { maxNumericValue: budget.cls }],
            'total-blocking-time': ['error', { maxNumericValue: budget.tbt }],
            'resource-summary:script:size': ['error', { maxNumericValue: budget.jsGzip }],
            'total-byte-weight': ['error', { maxNumericValue: budget.totalWeight }],
          },
        },
        upload: { target: 'filesystem', outputDir: 'reports/lighthouse' },
      },
    },
    null,
    2,
  ) + '\n',
);
console.log(
  `budget: LCP <${budget.lcp} ms, CLS <${budget.cls}, TBT <${budget.tbt} ms, JS <${budget.jsGzip / 1024} KB, total <${budget.totalWeight / 1048576} MB`,
);

const chrome = chromium();
const args = ['lhci', 'autorun', ...process.argv.slice(2)];
const run = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) },
});
local?.close();
process.exit(run.status ?? 1);
