// `npm run test:e2e` — the five journeys the site must survive on a phone, on the built output rather
// than the dev server. Runs in three projects (desktop, Pixel 7, Pixel 7 with reduced motion), so every
// test here is written once and exerciseable at three settings.
import { expect, test } from '@playwright/test';
import { PROJECTS } from '../src/data.js';
import { facetOf } from '../src/lib/facets.js';

const first = PROJECTS[0];

// The site treats four cores as a machine that would rather not draw three.js, and the CI runner
// reports exactly four: every test would then run in lite mode and the 3D assertions would measure
// the runner instead of the page. Say the machine can draw; the tests that want lite mode press the
// switch or ask for reduced motion.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  });
});

test('home renders the name, the claim and a link to work', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Yash');
  await expect(page.getByRole('link', { name: /view work/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: first.name, exact: false }).first()).toBeVisible();
});

test('a project page loads by its own URL, with its own title', async ({ page }) => {
  const response = await page.goto(`/work/${first.slug}`);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(new RegExp(first.name, 'i'));
  await expect(page.locator('h1')).toContainText(first.name);
  // the prerendered file, not the SPA fallback: the h1 is in the HTML a crawler gets
  expect(await page.content()).toContain(first.name);
});

test('every project URL answers 200 directly', async ({ request }) => {
  for (const project of PROJECTS) {
    const response = await request.get(`/work/${project.slug}`);
    expect(response.status(), `/work/${project.slug}`).toBe(200);
  }
});

test('an unknown route renders the 404 with working navigation', async ({ page }) => {
  const response = await page.goto('/not-a-route');
  expect(response?.status()).toBe(200); // the SPA fallback serves the shell, the client shows the 404
  await expect(page.getByRole('heading', { name: /nothing here/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /work|home|back/i }).first()).toBeVisible();
});

test('nav moves between sections and back to the top', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('link', { name: /skip/i }).first();
  await expect(skip).toHaveAttribute('href', '#main');
  // the nav slides with the scroll, so activate with the keyboard: no stability wait, and the same
  // path a keyboard user takes
  await page.getByRole('link', { name: /work/i }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeVisible();
});

test('a project page links back to all work and to the next project', async ({ page }) => {
  await page.goto(`/work/${first.slug}`);
  const next = PROJECTS[(PROJECTS.indexOf(first) + 1) % PROJECTS.length];
  await expect(page.getByRole('link', { name: new RegExp(next.name, 'i') }).first()).toBeVisible();
  // The HTML is prerendered, so the link is focusable before React has hydrated it; wait for the handover.
  await page.waitForSelector('html[data-hydrated="true"]');
  await page
    .getByRole('link', { name: /all work/i })
    .first()
    .focus();
  await page.keyboard.press('Enter');
  // The URL changes the moment the router takes the click; the page that replaces this one arrives
  // after the exit animation and the lazy chunk. On four slow cores that swap measured eight seconds,
  // so the text is given longer than the default five instead of the route being called broken.
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('h1')).toContainText('Yash', { timeout: 20_000 });
});

test('nothing depends on animation to be readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const statement = page.locator('.max-w-\\[26ch\\] > span');
  await expect(statement.first()).toBeVisible();
  const dimmed = () =>
    statement.evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).opacity)).filter((o) => o < 1));
  expect(await dimmed()).toEqual([]);
  // wheel events do not exist on a touch context, so scroll the way the page does
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(500);
  expect(await dimmed()).toEqual([]);
});

// The 3D layer is the only part of the site that can be killed by a response header rather than by code:
// the compressed model needs WebAssembly, which a `script-src 'self'` policy forbids. This test loads the
// home page, waits for the canvas, and fails on the exact console error that a too-strict CSP produces.
test('the 3D model loads under the deployed CSP', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
  // Reduced motion puts the site in lite mode on purpose, so there is no canvas to load a model into:
  // the assertion there is that nothing tried to, and that no WebGL/WASM error was logged either way.
  const still = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (still) {
    await expect(page.locator('canvas')).toHaveCount(0);
  } else {
    await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  }
  const wasm = errors.filter((text) => /WebAssembly|Content Security Policy/i.test(text));
  expect(wasm, `the CSP blocked the model: ${wasm.join(' | ')}`).toEqual([]);
});

// A project page is a case study, not a feature list: the four parts have to be on the page and the
// measured result has to carry a number. Guarded here because the text lives in src/data.js.
test('a project page tells the case with its four parts', async ({ page }) => {
  await page.goto(`/work/${first.slug}`);
  for (const label of ['Problem', 'Approach', 'What it proved', 'What it cost']) {
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
  }
  const proved = await page
    .getByRole('heading', { name: 'What it proved', exact: true })
    .evaluate((h) => h.parentElement?.querySelector('p')?.textContent ?? '');
  expect(proved).toMatch(/\d/);
  expect(proved.length).toBeGreaterThan(40);
});

test('the notes page lists every note and offers the feed', async ({ page }) => {
  await page.goto('/notes');
  await expect(page.locator('h1')).toContainText('Notes');
  const count = await page.locator('article[data-wash]').count();
  expect(count).toBeGreaterThanOrEqual(3);
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', '/feed.xml');
  const feed = await page.request.get('/feed.xml');
  expect(feed.status()).toBe(200);
  expect(await feed.text()).toContain('<rss version="2.0"');
});

// Copy buttons have to say they copied: a button that silently fails is worse than no button.
test('the copy buttons confirm what they copied', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are only granted in Chromium here');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const email = page.getByRole('button', { name: /copy email/i });
  await email.scrollIntoViewIfNeeded();
  await email.click();
  await expect(page.getByRole('button', { name: /copied/i }).first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/@/);

  const link = page.getByRole('button', { name: /copy link/i });
  await link.click();
  await expect(page.getByRole('button', { name: /copied/i }).first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/');
});

// The resume exists as a page so a phone reader never has to open a PDF. It must carry the same facts
// as the generated JSON, not a hand-copied subset.
test('the resume page carries the same facts as cv.json', async ({ page, request }) => {
  const cv = await (await request.get('/cv.json')).json();
  await page.goto('/resume');
  await expect(page.locator('h1')).toContainText('Resume');
  for (const project of cv.projects) await expect(page.getByRole('heading', { name: project.name })).toBeVisible();
  for (const job of cv.experience) await expect(page.getByRole('heading', { name: job.role })).toBeVisible();
  await expect(page.getByRole('link', { name: /download the pdf/i })).toHaveAttribute('href', cv.person.resume_pdf);

  // The size printed next to the download must be the size of the thing that downloads.
  const pdf = await request.get(new URL(cv.person.resume_pdf).pathname);
  const kB = Math.round((await pdf.body()).length / 1024);
  await expect(page.locator('a[href*="Resume.pdf"]')).toContainText(`${kB} KB`);
  await expect(page.getByText(/updated [0-9]{1,2} [A-Za-z]{3} [0-9]{4}/)).toBeVisible();
  // The machine files are described on the page and actually served, so the description cannot rot.
  for (const [href, type] of [
    ['/llms.txt', 'text/plain'],
    ['/cv.json', 'application/json'],
    ['/feed.xml', 'application/rss+xml'],
  ]) {
    const link = page.locator(`a[href="${href}"]`).first();
    await expect(link).toBeVisible();
    const res = await request.get(href);
    expect(res.status(), `${href} should be served`).toBe(200);
    expect(res.headers()['content-type']).toContain(type);
    expect((await res.body()).length).toBeGreaterThan(300);
  }

  // every printed highlight is a sentence from the JSON, not a rewrite
  const text = await page.locator('body').innerText();
  for (const line of cv.projects[0].highlights) expect(text).toContain(line);
});

// The machine files are named on the page with the right names, not shouted in caps.
test('the resume explains the machine files by name', async ({ page }) => {
  await page.goto('/resume');
  const terms = page.locator('section[aria-labelledby="for-machines"] dt');
  await expect(terms.first()).toContainText('/llms.txt');
  await expect(terms.nth(1)).toContainText('/cv.json');
  const rendered = await terms.first().evaluate((el) => el.innerText);
  expect(rendered).toBe('/llms.txt');
});

// Lite mode is a switch a reader can reach, and the page still works after it is pressed.
test('the lite switch turns the 3D off and the page still reads', async ({ page }) => {
  await page.goto('/');
  // Reduced motion already means "no motion", so the switch starts pressed in that project.
  const still = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  await expect(page.getByRole('button', { name: /lite/i })).toHaveAttribute('aria-pressed', still ? 'true' : 'false');
  if (still) return;
  await page.getByRole('button', { name: /^lite$/i }).click();
  await expect(page.getByRole('button', { name: /lite on/i })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas')).toHaveCount(0);
  // the hero sentence and the project rows are the page; they must survive the switch
  await expect(page.locator('a[href^="/work/"]')).toHaveCount(PROJECTS.length);
  await expect(page.locator('h1')).toBeVisible();
});

// A section link works from another route too: the nav is the way back into the home page's parts.
test('a section deep link lands on its section', async ({ page }) => {
  // On a phone the section links are hidden to leave room for the resume pill, so the navigation case is
  // the desktop one; the URL case is every project.
  await page.goto('/notes');
  const link = page.getByRole('link', { name: 'Experience', exact: true });
  if (await link.isVisible()) {
    await link.click();
    await expect(page).toHaveURL(/#experience$/);
    // The nav names the section the reader is in, or the last one when the page cannot scroll past the
    // section that was asked for: on a shorter page the deep link lands at the bottom, where Contact is
    // the honest answer. Either way something must be current, so a dead link still fails here.
    await expect(page.locator('nav a[aria-current="true"]')).toHaveText(/^(Experience|Contact)$/);
  } else {
    await page.goto('/#experience');
  }
  await expect(page.locator('#experience')).toBeInViewport();
});

// The shortcut list is a dialog: it must be reachable, dismissable, and gone afterwards.
test('the keyboard list opens, closes and matches what the keys do', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the shortcut button is hidden on a phone, where there is no keyboard');
  await page.goto(`/work/${first.slug}`);
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Next project');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  // and the key it advertises really moves to the next project
  await page.keyboard.press('j');
  await expect(page).not.toHaveURL(new RegExp(`${first.slug}$`));
});

// The work index filter is shareable state, not a local toggle: the chip, the URL, a reload and the sort
// control all have to agree, and project rows must stay ordinary links while the list narrows.
test('the work filter narrows the index and the URL remembers it', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('#work a[href^="/work/"]');
  await expect(rows).toHaveCount(PROJECTS.length);
  await page.waitForSelector('html[data-hydrated="true"]');

  const backend = page.locator('#work').getByRole('button', { name: 'Backend', exact: true });
  await expect(backend).toHaveAttribute('aria-pressed', 'false');
  await backend.click();
  // The URL changes on the click; the chip follows it on the commit, and on a loaded runner the scene's
  // first build is one long task that can hold that commit back for five seconds. Measured, not assumed.
  await expect(page).toHaveURL(/[?&]stack=backend(?:&|$)/);
  await expect(backend).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  const expected = PROJECTS.filter((project) => project.stack.some((label) => facetOf(label) === 'backend'));
  await expect(rows).toHaveCount(expected.length);
  for (const project of expected) {
    await expect(page.locator(`#work a[href="/work/${project.slug}"]`)).toHaveCount(1);
  }

  // The URL is the state: a reload comes back filtered, with the chip still pressed.
  await page.reload();
  await expect(rows).toHaveCount(expected.length, { timeout: 20_000 });
  await expect(backend).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  await expect(page).toHaveURL(/[?&]stack=backend(?:&|$)/);

  await page.goto('/?sort=oldest');
  await expect(page.locator('#work-sort')).toHaveValue('oldest');
  await expect(page).toHaveURL(/[?&]sort=oldest(?:&|$)/);
  const years = await page
    .locator('#work li[data-year]')
    .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-year'))));
  expect(years).toHaveLength(PROJECTS.length);
  expect(years).toEqual([...years].sort((a, b) => a - b));
});

// A poster is only useful if the file is really there; a broken image would be worse than the blank box.
test('each 3D page shows a real still of its scene', async ({ page }) => {
  for (const path of ['/', `/work/${first.slug}`]) {
    await page.goto(path);
    const poster = page.locator('.poster').first();
    await expect(poster).toHaveCount(1);
    const loaded = await poster.evaluate((img) => ({ w: img.naturalWidth, src: img.getAttribute('src') }));
    expect(loaded.w).toBeGreaterThan(0);
    expect(loaded.src).toMatch(/^\/poster\/.+\.webp$/);
  }
});
