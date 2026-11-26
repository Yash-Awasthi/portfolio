// Run with `node tools/img.check.mjs` after `npm run build`. Two promises:
//   1. every shipped <img> says how it decodes, and only the LCP poster is high priority;
//   2. resizing the viewport never downloads the same image twice.
//
// `--file <path>` scans one file instead of src/, so a fixture can prove the check bites.
// `--self-test` runs the scanner over fixtures held here.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { PROJECTS } from '../src/data.js';
import { serve } from './serve.mjs';

const ROOTS = ['src/pages', 'src/components'];
const IMG_OPEN = /<(?:motion\.)?img\b/g;

// JSX attributes end at the first `>` outside quotes and braces; `alt={a > b}` must not end the tag.
function tagEnd(source, start) {
  let quote = null;
  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    const c = source[i];
    if (quote) {
      if (c === quote && source[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) return i + 1;
  }
  return source.length;
}

function scan(source, file) {
  const problems = [];
  for (const match of source.matchAll(IMG_OPEN)) {
    const tag = source.slice(match.index, tagEnd(source, match.index));
    const line = source.slice(0, match.index).split('\n').length;
    const at = `${file}:${line}`;
    const poster = tag.includes('/poster/');
    const decoding = tag.match(/\bdecoding\s*=\s*["']([^"']*)["']/)?.[1];
    const lazy = /\bloading\s*=\s*["']lazy["']/.test(tag);
    const high = /\bfetchpriority\s*=\s*["']high["']/i.test(tag);
    const priority = /\bfetchpriority\s*=/i.test(tag);

    if (decoding === undefined) problems.push(`${at} <img> does not declare a decoding attribute`);
    else if (!['sync', 'async', 'auto'].includes(decoding)) {
      problems.push(`${at} decodes "${decoding}", not sync/async/auto`);
    }
    if (poster) {
      if (!high) problems.push(`${at} poster is the largest image but not fetchPriority="high"`);
      if (lazy) problems.push(`${at} poster is the largest image but loading="lazy"`);
      if (decoding === 'async')
        problems.push(`${at} poster is the largest image but decoding="async" defers its decode`);
    } else {
      if (priority) problems.push(`${at} only the LCP poster may carry fetchPriority, this image has one`);
      if (lazy && decoding !== 'async') {
        problems.push(`${at} is lazy but decodes "${decoding ?? 'nothing'}" instead of async`);
      }
    }
  }
  return problems;
}

function files() {
  return ROOTS.flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => name.endsWith('.jsx'))
      .sort()
      .map((name) => `${dir}/${name}`),
  );
}

// --file <path>: one fixture file, no browser.
const fileFlag = process.argv.indexOf('--file');
if (fileFlag !== -1) {
  const path = process.argv[fileFlag + 1];
  assert.ok(path, '--file needs a path');
  const problems = scan(readFileSync(path, 'utf8'), path);
  assert.deepEqual(problems, [], `img:\n  ${problems.join('\n  ')}`);
  console.log(`img source ok (${path})`);
  process.exit(0);
}

// --self-test: the fixtures below are wrong on purpose; the scanner must say so.
if (process.argv.includes('--self-test')) {
  const fixtures = [
    ['<img src="/poster/x.webp" fetchPriority="high" />', 'does not declare a decoding'],
    ['<img src="/poster/x.webp" fetchPriority="high" decoding="async" />', 'defers its decode'],
    ['<img src="/poster/x.webp" fetchPriority="high" decoding="sync" loading="lazy" />', 'loading="lazy"'],
    ['<img src="/poster/x.webp" decoding="sync" />', 'not fetchPriority="high"'],
    ['<img src="/shot.webp" decoding="sync" loading="lazy" />', 'instead of async'],
    ['<img src="/shot.webp" decoding="async" fetchPriority="high" />', 'only the LCP poster'],
  ];
  for (const [fixture, expected] of fixtures) {
    const problems = scan(fixture, 'fixture.jsx');
    assert.ok(
      problems.some((problem) => problem.includes(expected)),
      `scanner missed ${expected} in ${fixture}`,
    );
  }
  console.log(`img self-test ok (${fixtures.length} bad fixtures, each caught)`);
  process.exit(0);
}

const problems = files().flatMap((file) => scan(readFileSync(file, 'utf8'), file));
assert.deepEqual(problems, [], `img:\n  ${problems.join('\n  ')}`);

// ---------------------------------------------------------------- responsive, no double load
assert.ok(readFileSync('dist/index.html', 'utf8').length > 0, 'no dist/ - run npm run build first');

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const sessions = [];
const log = [];

// Counts are per page: a second page may legitimately fetch the shared studio texture again.
function watch(page) {
  const counts = new Map();
  page.on('request', (request) => {
    if (request.resourceType() !== 'image') return;
    const path = new URL(request.url()).pathname;
    counts.set(path, (counts.get(path) ?? 0) + 1);
  });
  return counts;
}

async function open(page, route) {
  await page.goto(`${base}${route}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
  await page.waitForTimeout(500);
}

async function shots(page) {
  return page.evaluate(() =>
    [...document.images]
      .map((img) => ({ src: new URL(img.currentSrc).pathname, width: img.naturalWidth }))
      .filter((img) => img.src && img.src !== '/'),
  );
}

function verdict(label, counts) {
  sessions.push({ label, counts });
  for (const [path, n] of counts) {
    if (n > 1) problems.push(`${label} fetched ${path} ${n} times across the resize`);
  }
}

try {
  // Phase 1: the route named in the plan, at desktop, phone, desktop.
  const first = `/work/${PROJECTS[0].slug}`;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const firstCounts = watch(page);
  await open(page, first);
  const start = await shots(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  const phone = await shots(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(600);
  const back = await shots(page);
  verdict(first, firstCounts);
  log.push(
    `${first} img currentSrc: 1440 ${start.map((i) => i.src).join(',') || 'none'} | ` +
      `390 ${phone.map((i) => i.src).join(',') || 'none'} | back ${back.map((i) => i.src).join(',') || 'none'}`,
  );
  await page.close();

  // Phase 2: the first project that ships a srcset screenshot, scrolled into view so the
  // lazy 1280w candidate is the one under test when the viewport shrinks to 390.
  const withShot = PROJECTS.find((p) => p.image);
  if (withShot) {
    const route = `/work/${withShot.slug}`;
    const shot = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const shotCounts = watch(shot);
    await open(shot, route);
    const image = shot.locator('img[src*="/work/"]').first();
    await image.scrollIntoViewIfNeeded();
    await shot.waitForFunction(() => {
      const img = document.querySelector('img[src*="/work/"]');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    const read = () => image.evaluate((img) => ({ src: new URL(img.currentSrc).pathname, width: img.naturalWidth }));
    const desktop = await read();
    await shot.setViewportSize({ width: 390, height: 844 });
    await shot.waitForTimeout(600);
    const smaller = await read();
    await shot.setViewportSize({ width: 1440, height: 900 });
    await shot.waitForTimeout(600);
    const again = await read();
    verdict(route, shotCounts);
    const picked = new Set([desktop.src, smaller.src, again.src]);
    if (picked.size > 1) {
      log.push(
        `${route} srcset re-picked across the resize: ${desktop.src} -> ${smaller.src} -> ${again.src}, ` +
          'one request per file',
      );
    } else {
      log.push(`${route} srcset kept ${desktop.src} at 1440/390/1440, one file, no re-selection`);
    }
    await shot.close();
  }
} finally {
  await browser.close();
  server.close();
}

const summary = sessions
  .map(({ label, counts }) => {
    const rows = [...counts]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, n]) => `${path} x${n}`)
      .join(', ');
    return `${label}: ${rows || 'no images'}`;
  })
  .join('; ');

assert.deepEqual(problems, [], `img:\n  ${problems.join('\n  ')}`);
for (const line of log) console.log(line);
console.log(`img ok (${files().length} files; ${summary}; no URL requested twice per page)`);
