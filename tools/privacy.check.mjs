// Run with `node tools/privacy.check.mjs` after `npm run build`. The site promises no analytics, no
// cookies and no third-party requests beyond its own fonts. Every page the build writes is loaded in
// Chromium and every request and cookie it makes is recorded, so the promise is measured per route
// rather than asserted on the home page and assumed everywhere else.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const problems = [];
const fail = (message) => problems.push(message);

// Every page the build wrote, not a sample: a folder that holds an index.html is a route.
const routes = (() => {
  const out = [];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const next = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) walk(join(dir, entry.name), next);
      else if (entry.name === 'index.html') out.push(prefix || '/');
    }
  };
  walk('dist', '');
  return out.sort();
})();

if (routes.length === 0) fail('dist/ holds no index.html files; run npm run build first');

const INTERNAL = /^(?:data|blob|about):/;
const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const rows = [];

try {
  for (const route of routes) {
    // A fresh context per route: a cookie one page sets can never be seen by the next one.
    const context = await browser.newContext();
    const requests = [];
    const setCookies = [];
    context.on('request', (request) => requests.push(request.url()));
    context.on('response', (response) => {
      const header = response.headers()['set-cookie'];
      if (header) setCookies.push(header);
    });
    const page = await context.newPage();
    const navigation = await page.goto(base + route, { waitUntil: 'load' });
    // the 3D layer mounts after the first paint, so wait past that moment before judging the route
    await page.waitForTimeout(1500);
    const cookies = await context.cookies();
    await context.close();

    const thirdParty = requests.filter((url) => {
      if (INTERNAL.test(url)) return false;
      try {
        return new URL(url).origin !== base;
      } catch {
        return true;
      }
    });

    if (!navigation) fail(`${route} produced no document response`);
    else if (navigation.status() < 200 || navigation.status() > 399) {
      fail(`${route} answered ${navigation.status()}, not a 2xx or 3xx document`);
    }
    for (const url of thirdParty) fail(`${route} requests ${url}, which is not ${base}`);
    for (const cookie of cookies) fail(`${route} leaves the cookie ${cookie.name}`);
    for (const header of setCookies) fail(`${route} sets a cookie: ${header}`);

    rows.push({ route, requests: requests.length, thirdParty: thirdParty.length, cookies: cookies.length });
  }
} finally {
  await browser.close();
  server.close();
}

assert.deepEqual(problems, [], `privacy:\n  ${problems.join('\n  ')}`);

for (const row of rows) {
  console.log(`ok ${row.route}  ${row.requests} requests  ${row.thirdParty} third-party  ${row.cookies} cookies`);
}

const total = rows.reduce((sum, row) => sum + row.requests, 0);
const cookies = rows.reduce((sum, row) => sum + row.cookies, 0);
console.log(`privacy ok (${rows.length} routes, ${total} requests, every one same-origin; ${cookies} cookies)`);
