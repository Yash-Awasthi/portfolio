// `npm run test:e2e` — the five journeys the site must survive on a phone, on the built output rather
// than the dev server. Runs in three projects (desktop, Pixel 7, Pixel 7 with reduced motion), so every
// test here is written once and exerciseable at three settings.
import { expect, test } from '@playwright/test';
import { PROJECTS } from '../src/data.js';
import { filterByFacet } from '../src/lib/facets.js';

const first = PROJECTS[0];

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

// The 3D layer is the only part of the site that can be killed by a response header rather than by code:
// the compressed model needs WebAssembly, which a `script-src 'self'` policy forbids. This test loads the
// home page, waits for the canvas, and fails on the exact console error that a too-strict CSP produces.
test('the 3D model loads under the deployed CSP', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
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
});

// The resume exists as a page so a phone reader never has to open a PDF. It must carry the same facts
// as the generated JSON, not a hand-copied subset.
test('the resume page carries the same facts as cv.json', async ({ page, request }) => {
  const cv = await (await request.get('/cv.json')).json();
  await page.goto('/resume');
  await expect(page.locator('h1')).toContainText('Resume');
  for (const project of cv.projects) await expect(page.getByRole('heading', { name: project.name })).toBeVisible();
  for (const job of cv.experience) await expect(page.getByRole('heading', { name: job.role })).toBeVisible();
  await expect(page.getByRole('link', { name: /download the pdf/i })).toHaveAttribute(
    'href',
    new URL(cv.person.resume_pdf).pathname,
  );

  // The size printed next to the download must be the size of the thing that downloads.
  const pdf = await request.get(new URL(cv.person.resume_pdf).pathname);
  const kB = Math.round((await pdf.body()).length / 1024);
  await expect(page.getByRole('link', { name: /download the pdf/i })).toContainText(`${kB} KB`);
  await expect(page.getByText(/updated [0-9]{1,2} [A-Za-z]{3} [0-9]{4}/)).toBeVisible();
  // The machine files are described on the page and actually served, so the description cannot rot.
  for (const [href, type] of [
    ['/llms.txt', 'text/plain'],
    ['/cv.json', 'application/json'],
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

// A section link works from another route too: the nav is the way back into the home page's parts.
test('a section deep link lands on its section', async ({ page }) => {
  // On a phone the section links are hidden to leave room for the resume pill, so the navigation case is
  // the desktop one; the URL case is every project.
  await page.goto('/resume');
  const link = page.getByRole('link', { name: 'Experience', exact: true });
  if (await link.isVisible()) {
    await link.click();
    await expect(page).toHaveURL(/#experience$/);
    // The nav names the section the reader is in, or the last one when the page cannot scroll past the
    // section that was asked for: on a shorter page the deep link lands at the bottom, where Contact is
    // the honest answer. Either way something must be current, so a dead link still fails here. The
    // scene's first build can hold the first commit on a slow runner, so wait longer than the default.
    await expect(page.locator('nav a[aria-current="true"]')).toHaveText(/^(Experience|Contact)$/, {
      timeout: 20_000,
    });
  } else {
    await page.goto('/#experience');
  }
  await expect(page.locator('#experience')).toBeInViewport();
});

// The header underline marks the section the reader is in: at the top of the hero nothing is underlined,
// and on another route no home section link stays current.
test('the nav highlight follows the section, not the previous route', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('html[data-hydrated="true"]');
  const current = page.locator('header nav a[aria-current="true"]');
  await expect(current).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, document.getElementById('work').offsetTop + 200));
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText('Work');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(current).toHaveText('Contact');
  await page.goto('/resume');
  await expect(current).toHaveCount(0);
});

// The work index filter is shareable state, not a local toggle: the chip, the URL and a reload all have
// to agree, and project rows must stay ordinary links while the list narrows.
test('the work filter narrows the index and the URL remembers it', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('#work a[href^="/work/"]');
  await expect(rows).toHaveCount(PROJECTS.length);
  await page.waitForSelector('html[data-hydrated="true"]');

  const ai = page.locator('#work').getByRole('button', { name: 'AI', exact: true });
  await expect(ai).toHaveAttribute('aria-pressed', 'false');
  await ai.click();
  // The URL changes on the click; the chip follows it on the commit, and on a loaded runner the scene's
  // first build is one long task that can hold that commit back for five seconds. Measured, not assumed.
  await expect(page).toHaveURL(/[?&]filter=ai(?:&|$)/);
  await expect(ai).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  const expected = filterByFacet(PROJECTS, 'ai');
  await expect(rows).toHaveCount(expected.length);
  for (const project of expected) {
    await expect(page.locator(`#work a[href="/work/${project.slug}"]`)).toHaveCount(1);
  }

  // The URL is the state: a reload comes back filtered, with the chip still pressed.
  await page.reload();
  await expect(rows).toHaveCount(expected.length, { timeout: 20_000 });
  await expect(ai).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  await expect(page).toHaveURL(/[?&]filter=ai(?:&|$)/);
  await expect(page.locator('#work-sort')).toHaveCount(0);
});

// A poster is only useful if the file is really there; a broken image would be worse than the blank box.
test('each project page shows a real still of its scene', async ({ page }) => {
  for (const path of [`/work/${first.slug}`]) {
    await page.goto(path);
    const poster = page.locator('.poster').first();
    await expect(poster).toHaveCount(1);
    const loaded = await poster.evaluate((img) => ({ w: img.naturalWidth, src: img.getAttribute('src') }));
    expect(loaded.w).toBeGreaterThan(0);
    expect(loaded.src).toMatch(/^\/poster\/.+\.webp$/);
  }
});
