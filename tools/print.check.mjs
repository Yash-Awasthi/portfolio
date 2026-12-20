// Run with `node tools/print.check.mjs` after `npm run build` (inside `npm run check:browser`). Printing is
// the one rendering path nobody looks at: it is measured here in Chromium's print media, where the rules
// that matter are the ones a reader's Ctrl+P actually applies.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const PAGE_MM = 297; // A4 portrait
const MM_PER_PX = 25.4 / 96;
// The resume is four pages; the budget is what it prints, not a target to trim content to.
const LIMIT = Number(process.env.PRINT_PAGE_LIMIT ?? 4);

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (message) => problems.push(message);

// The resume is the page that has to print well; the project pages must at least not print
// a fixed header, a 3D canvas or grey-on-grey text.
for (const route of ['/resume', '/work/nexus']) {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } }); // A4 at 96 dpi
  await page.emulateMedia({ media: 'print' });
  await page.goto(`${base}${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const measured = await page.evaluate(() => {
    const style = (el) => (el ? getComputedStyle(el) : null);
    const hidden = (sel) => {
      const el = document.querySelector(sel);
      return el ? style(el).display === 'none' : true;
    };
    const transparent = [...document.querySelectorAll('p, li, h1, h2, h3, span')].filter((el) => {
      const s = style(el);
      return s.opacity !== '1' || (s.visibility !== 'visible' && s.visibility !== '');
    }).length;
    const translucent = [...document.querySelectorAll('*')].filter((el) => {
      const bg = style(el).backgroundColor;
      const match = bg.match(/rgba?\(([^)]+)\)/);
      if (!match) return false;
      const parts = match[1].split(',').map((n) => Number(n.trim()));
      return parts.length === 4 && parts[3] > 0 && parts[3] < 1 && el.textContent.trim().length > 40;
    }).length;
    return {
      nav: hidden('header'),
      grain: hidden('.grain'),
      canvas: hidden('canvas'),
      footer: hidden('footer'),
      transparent,
      translucent,
      heightPx: document.documentElement.scrollHeight,
      widthPx: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      // Only the links marked for expansion print their URL; the rest must stay bare, or the CV turns
      // into a page of addresses.
      linksExpanded: [...document.querySelectorAll("[data-print='expand-links'] a[href^='http']")].every((a) => {
        const after = getComputedStyle(a, '::after').content;
        return after !== 'none' && (after.includes(a.href.replace(/[/]$/, '')) || after.includes('attr(href)'));
      }),
      strayUrls: [...document.querySelectorAll("a[href^='http']")].filter((a) => {
        if (a.closest("[data-print='expand-links']")) return false;
        return getComputedStyle(a, '::after').content !== 'none';
      }).length,
      blackOnWhite: getComputedStyle(document.body).color === 'rgb(0, 0, 0)',
      fontSize: parseFloat(getComputedStyle(document.documentElement).fontSize),
    };
  });

  if (!measured.nav) fail(`${route}: the fixed header would print on every page`);
  if (!measured.grain) fail(`${route}: the grain overlay would print over the text`);
  if (!measured.canvas) fail(`${route}: the 3D canvas would print as a black rectangle`);
  if (!measured.footer) fail(`${route}: the footer with copy buttons would print`);
  if (measured.transparent > 0) fail(`${route}: ${measured.transparent} text elements are still transparent in print`);
  if (measured.translucent > 0) fail(`${route}: ${measured.translucent} blocks keep a translucent background`);
  if (measured.overflow) fail(`${route}: the printed layout overflows horizontally (${measured.widthPx}px wide)`);
  if (!measured.linksExpanded) fail(`${route}: a contact link prints without its URL after it`);
  if (measured.strayUrls > 0) fail(`${route}: ${measured.strayUrls} links print a full URL where they should not`);
  if (!measured.blackOnWhite) fail(`${route}: body text is not black on white in print`);
  if (measured.fontSize < 9) fail(`${route}: root font size is ${measured.fontSize}px in print, too small to be a CV`);

  const pages = (measured.heightPx * MM_PER_PX) / PAGE_MM;
  if (route === '/resume' && pages > LIMIT) fail(`${route}: prints ${pages.toFixed(1)} A4 pages (limit ${LIMIT})`);

  console.log(
    `${route.padEnd(12)} print  ${pages.toFixed(1)} A4 pages  ${measured.fontSize}px root  ${measured.linksExpanded ? 'urls after links' : 'links bare'}`,
  );
  if (route === '/resume') {
    // A page that is technically fine but a single column of 200 words is not a CV either.
    assert.ok(measured.heightPx > 600, '/resume prints almost nothing');
    // The estimate above is a height calculation; this is the document Chromium actually prints.
    const pdf = await page.pdf({ format: 'A4', printBackground: false });
    // `/Type /Pages` is the tree root, not a sheet, so the count has to exclude it.
    const sheets = (pdf.toString('latin1').match(/[/]Type.{0,4}[/]Page[^s]/g) ?? []).length;
    if (sheets > LIMIT) fail(`/resume prints as ${sheets} A4 sheets in Chromium (limit ${LIMIT})`);
    console.log(`/resume      pdf    ${sheets} A4 sheets  ${Math.round(pdf.length / 1024)} KB from Chromium's printer`);
  }
  await page.close();
}

await browser.close();
server.close();

assert.deepEqual(problems, [], `print:\n  ${problems.join('\n  ')}`);
console.log(
  'print ok (nav, grain, canvas and footer dropped; black on white; contact URLs printed; resume fits 4 A4 sheets)',
);
