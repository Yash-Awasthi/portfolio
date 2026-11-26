// Run with `node tools/facets.check.mjs` after `npm run build`. The work index promises a shareable
// filter: the chips narrow the list, the URL carries the choice, a reload restores it, and the sort
// control orders the same rows by year. A missing query param must fail here, not silently pass.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';
import { FACETS, RAW_LABELS, facetOf, filterByFacet, sortByYear } from '../src/lib/facets.js';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const rows = page.locator('#work li[data-slug]');
const chips = page.locator('#work button[aria-pressed]');

const ready = () => page.waitForSelector('html[data-hydrated="true"]');

try {
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await ready();
  assert.equal(await rows.count(), PROJECTS.length, `the unfiltered index shows ${await rows.count()} of 9 projects`);
  const pressed = await chips.evaluateAll((els) => els.map((el) => el.getAttribute('aria-pressed')));
  assert.equal(
    pressed.length,
    FACETS.length,
    `the index renders ${pressed.length} facet chips, expected ${FACETS.length}`,
  );
  assert.equal(pressed.filter((value) => value === 'true').length, 0, 'a facet chip is pressed with no filter chosen');

  assert.equal(RAW_LABELS.length, new Set(PROJECTS.flatMap((project) => project.stack)).size);
  for (const label of RAW_LABELS) assert.ok(facetOf(label), `stack label "${label}" has no facet`);
  for (const facet of FACETS) {
    assert.ok(filterByFacet(PROJECTS, facet.id).length > 0, `facet "${facet.id}" matches no project`);
  }

  const backend = filterByFacet(PROJECTS, 'backend');
  const backendChip = page.locator('#work').getByRole('button', { name: 'Backend', exact: true });
  assert.equal(await backendChip.getAttribute('aria-pressed'), 'false');
  await backendChip.click();
  await page.waitForURL(/[?&]stack=backend(?:&|$)/);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#work button[aria-pressed="true"]')].some(
      (el) => el.textContent.trim() === 'Backend',
    ),
  );
  assert.equal(await backendChip.getAttribute('aria-pressed'), 'true', 'the clicked chip is not pressed');
  assert.equal(new URL(page.url()).searchParams.get('stack'), 'backend', 'the URL dropped stack=backend');
  const expected = sortByYear(backend, 'newest').map((project) => project.slug);
  assert.deepEqual(await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-slug'))), expected);

  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(
    (count) => document.querySelectorAll('#work li[data-slug]').length === count,
    backend.length,
  );
  assert.equal(
    new URL(page.url()).searchParams.get('stack'),
    'backend',
    'reloading lost stack=backend; the filter is not in the URL',
  );
  assert.equal(
    await page.locator('#work').getByRole('button', { name: 'Backend', exact: true }).getAttribute('aria-pressed'),
    'true',
    'the reloaded filter is not shown as pressed',
  );
  assert.deepEqual(await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-slug'))), expected);

  await page.goto(`${base}/?sort=oldest`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#work-sort')?.value === 'oldest');
  const years = await rows.evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-year'))));
  assert.equal(years.length, PROJECTS.length, `sort=oldest shows ${years.length} projects`);
  for (let i = 1; i < years.length; i += 1) {
    assert.ok(years[i] >= years[i - 1], `sort=oldest puts ${years[i]} after ${years[i - 1]}`);
  }
  assert.equal(new URL(page.url()).searchParams.get('sort'), 'oldest', 'the URL dropped sort=oldest');

  await page.goto(`${base}/?stack=backend&sort=oldest`, { waitUntil: 'load' });
  await page.waitForFunction(
    (count) => document.querySelectorAll('#work li[data-slug]').length === count,
    backend.length,
  );
  const backendYears = await rows.evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-year'))));
  assert.deepEqual(
    backendYears,
    [...backendYears].sort((a, b) => a - b),
  );
  assert.deepEqual(
    await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-slug'))),
    sortByYear(backend, 'oldest').map((project) => project.slug),
  );

  console.log(
    `facets ok (${PROJECTS.length} projects, ${RAW_LABELS.length} labels mapped to ${FACETS.length} facets, ` +
      `backend ${backend.length}, oldest ${years[0]}-${years.at(-1)}, reload restored stack=backend and sort=oldest)`,
  );
} finally {
  await context.close();
  await browser.close();
  server.close();
}
