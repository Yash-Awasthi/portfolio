// Run with `node tools/shortcuts.check.mjs` after `npm run build` (inside `npm run check:browser`).
// A shortcut is only a feature if it is discoverable, works on the page it claims, wraps at the ends, and
// gets out of the way when the reader is typing.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (message) => problems.push(message);

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const slug = () => page.url().split('/work/')[1] ?? '';

// 1. The overlay opens from the button (no keyboard needed) and from `?`, and says what the keys do.
await page.goto(`${base}/work/${PROJECTS[0].slug}`, { waitUntil: 'load' });
await page.waitForTimeout(1500);

const dialog = page.locator('[role="dialog"]');
if (await dialog.count()) fail('the shortcut list is open before anyone asked for it');

await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
if (!(await dialog.isVisible())) fail('the nav button did not open the shortcut list');
await page.keyboard.press('Escape');
if (await dialog.count()) fail('Escape did not close the shortcut list');

await page.keyboard.press('?');
if (!(await dialog.isVisible())) fail('the ? key did not open the shortcut list');
const listed = await dialog.locator('dd').allInnerTexts();
for (const wanted of ['Next project', 'Previous project']) {
  if (!listed.some((text) => text.includes(wanted))) fail(`the list does not mention "${wanted}"`);
}
const focused = await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null);
if (!focused) fail('focus did not move into the dialog');
await page.keyboard.press('Escape');
if (await dialog.count()) fail('Escape did not close the list opened with ?');

// 2. j and k walk the projects, in order, and wrap at both ends.
const order = PROJECTS.map((p) => p.slug);
const start = order[0];
await page.goto(`${base}/work/${start}`, { waitUntil: 'load' });
await page.waitForTimeout(1200);

await page.keyboard.press('j');
await page.waitForTimeout(900);
if (slug() !== order[1]) fail(`j went to "${slug()}", expected "${order[1]}"`);
await page.keyboard.press('k');
await page.waitForTimeout(900);
if (slug() !== order[0]) fail(`k went to "${slug()}", expected "${order[0]}"`);
await page.keyboard.press('k');
await page.waitForTimeout(900);
if (slug() !== order[order.length - 1]) fail(`k from the first project went to "${slug()}", expected to wrap`);

// 3. On a page with no project, j does nothing at all.
await page.goto(`${base}/notes`, { waitUntil: 'load' });
await page.waitForTimeout(800);
const before = page.url();
await page.keyboard.press('j');
await page.waitForTimeout(600);
if (page.url() !== before) fail('j navigated away from a page that is not a project');

// 4. A shortcut must not fire while the reader is typing, and must not steal a browser combination.
await page.goto(`${base}/work/${PROJECTS[0].slug}`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const input = document.createElement('input');
  input.id = 'typing-probe';
  document.body.append(input);
  input.focus();
});
await page.keyboard.type('jk?');
await page.waitForTimeout(500);
if (slug() !== PROJECTS[0].slug) fail('a shortcut fired while the reader was typing in a field');
if (await dialog.count()) fail('? opened the list while the reader was typing in a field');
await page.evaluate(() => document.getElementById('typing-probe')?.remove());
await page.keyboard.press('Control+j');
await page.waitForTimeout(400);
if (slug() !== PROJECTS[0].slug) fail('Control+J navigated: the site swallowed a browser shortcut');

await page.close();
await browser.close();
server.close();

assert.deepEqual(problems, [], `shortcuts:\n  ${problems.join('\n  ')}`);
console.log('shortcuts ok (overlay opens from button and ?, Escape closes, j/k walk and wrap, quiet while typing)');
