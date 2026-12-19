// Run with `node tools/facets.check.mjs` after `npm run build`. The work index promises a shareable
// filter: the chips narrow the list, the URL carries the choice, a reload restores it, and the list keeps
// the curated order of PROJECTS. A missing query param must fail here, not silently pass.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';
import { FACETS, facetFrom, filterByFacet } from '../src/lib/facets.js';

for (const facet of FACETS) {
  assert.ok(filterByFacet(PROJECTS, facet.id).length > 0, `facet "${facet.id}" matches no project`);
}
assert.equal(facetFrom('nonsense'), '', 'an unknown filter value is not ignored');
assert.deepEqual(filterByFacet(PROJECTS, ''), PROJECTS, 'no filter does not return every project in order');

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const rows = page.locator('#work li[data-slug]');
const chips = page.locator('#work button[aria-pressed]');
const slugs = () => rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-slug')));
const ready = () => page.waitForSelector('html[data-hydrated="true"]');

try {
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await ready();
  assert.deepEqual(
    await slugs(),
    PROJECTS.map((p) => p.slug),
    'the unfiltered index is not in PROJECTS order',
  );
  const pressed = await chips.evaluateAll((els) => els.map((el) => el.getAttribute('aria-pressed')));
  assert.equal(
    pressed.length,
    FACETS.length + 1,
    `the index renders ${pressed.length} chips, expected All + ${FACETS.length}`,
  );
  assert.equal(pressed.filter((value) => value === 'true').length, 1, 'with no filter only "All" is pressed');
  assert.equal(await page.locator('#work-sort').count(), 0, 'the sort control is back');

  const mobile = filterByFacet(PROJECTS, 'mobile');
  const chip = page.locator('#work').getByRole('button', { name: 'Mobile apps', exact: true });
  await chip.click();
  await page.waitForURL(/[?&]filter=mobile(?:&|$)/);
  await page.waitForFunction((n) => document.querySelectorAll('#work li[data-slug]').length === n, mobile.length);
  assert.equal(await chip.getAttribute('aria-pressed'), 'true', 'the clicked chip is not pressed');
  assert.deepEqual(
    await slugs(),
    mobile.map((p) => p.slug),
  );

  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction((n) => document.querySelectorAll('#work li[data-slug]').length === n, mobile.length);
  assert.equal(new URL(page.url()).searchParams.get('filter'), 'mobile', 'reloading lost filter=mobile');
  assert.equal(
    await page.locator('#work').getByRole('button', { name: 'Mobile apps', exact: true }).getAttribute('aria-pressed'),
    'true',
    'the reloaded filter is not shown as pressed',
  );

  await page.locator('#work').getByRole('button', { name: 'All', exact: true }).click();
  await page.waitForFunction((n) => document.querySelectorAll('#work li[data-slug]').length === n, PROJECTS.length);
  assert.equal(new URL(page.url()).searchParams.get('filter'), null, '"All" left a filter in the URL');

  console.log(
    `facets ok (${PROJECTS.length} projects, ${FACETS.length} filters, mobile ${mobile.length}, reload kept it)`,
  );
} finally {
  await context.close();
  await browser.close();
  server.close();
}
