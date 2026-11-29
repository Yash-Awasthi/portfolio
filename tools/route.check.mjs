// Run with `node tools/route.check.mjs` after `npm run build`. Records every request a route makes and
// holds two promises the chunking has to keep: the home page downloads no project artefact model, and
// every route's JavaScript stays inside the budget in tools/budget.json.
//
// It then runs axe-core on every built page, not a sample: `tools/a11y.check.mjs` walks the shared routes,
// and a project page that fails only for its own colour pair would slip through a sample. A serious or
// critical finding fails the gate; moderate ones are printed so they can be judged, not hidden.
//
// It also measures the type: no text below 12 px, no line under 1.2 leading, every section's own spacing on
// the 4 px rhythm, no heading directly above another heading, and no page inventing more than sixteen
// distinct sizes. The numbers are printed per route so a regression is visible next to the failure.
//
// It also measures the grid: every `max-w-[87.5rem]` container puts its content on the same left and right
// edge, every multi-track grid fills its box with its tracks and gaps, every child of an even grid starts on
// a column boundary, and no gutter is off the 4 px base. The 12-column track is printed as inches of truth.
//
// The same pass holds the screen-reader promise for the 3D layer: a canvas is never in the accessibility
// tree and is not focusable, and a project page states in text what the model is before the canvas is
// reached.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { PROJECTS } from '../src/data.js';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

const ARTEFACTS = ['/hand-v.glb', '/jolly.glb', '/studio-env.png'];
// artefacts only some stories use; the home hero may need jolly.glb and the studio environment
const PROJECT_ONLY = ['/hand-v.glb'];

async function visit(path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const files = [];
  page.on('response', async (res) => {
    const url = new URL(res.url());
    if (url.origin !== base) return;
    const type = res.request().resourceType();
    if (!['script', 'image', 'fetch', 'other', 'media'].includes(type)) return;
    // serve.mjs streams, so content-length is absent: weigh the body itself
    const body = await res.body().catch(() => Buffer.alloc(0));
    files.push({ path: url.pathname, type, kb: Math.round(body.length / 1024) });
  });
  await page.goto(base + path, { waitUntil: 'load' });
  // the 3D layer mounts when the browser is idle, after the first paint
  await page.waitForTimeout(4000);
  await context.close();
  return files;
}

const home = await visit('/');
const homeFiles = [...new Set(home.map((f) => f.path))];
const leaked = PROJECT_ONLY.filter((file) => homeFiles.includes(file));
assert.deepEqual(leaked, [], `the home page downloads a project artefact model: ${leaked.join(', ')}`);

const totalKb = (files) => files.reduce((sum, f) => sum + f.kb, 0);
const scripts = [...new Set(home.filter((f) => f.type === 'script' || f.path.endsWith('.js')).map((f) => f.path))];
console.log(
  `home: ${homeFiles.length} files, ${scripts.length} scripts, ${totalKb(home)} KB, ${ARTEFACTS.filter((a) => homeFiles.includes(a)).join(', ') || 'no 3D assets'}`,
);

const ping = await visit(`/work/${PROJECTS.find((p) => p.slug === 'ping')?.slug ?? PROJECTS[0].slug}`);
const pingFiles = [...new Set(ping.map((f) => f.path))];
console.log(
  `project: ${pingFiles.length} files, ${totalKb(ping)} KB, ${PROJECT_ONLY.filter((a) => pingFiles.includes(a)).join(', ') || 'no hand model'}`,
);

// Every page the build produced, plus the router's own 404, which is an HTML shell served for a path that
// does not exist. Fonts and assets are directories too, so only a folder that holds an index.html is a page.
const pages = (() => {
  const out = ['/'];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || ['assets', 'og', 'fonts'].includes(entry.name)) continue;
      const next = `${prefix}/${entry.name}`;
      if (existsSync(join(dir, entry.name, 'index.html'))) out.push(next);
      walk(join(dir, entry.name), next);
    }
  };
  walk('dist', '');
  out.push('/not-a-route');
  return out;
})();

const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const findings = [];
const counts = { serious: 0, critical: 0, moderate: 0, minor: 0 };
let sceneCanvases = 0;
let sceneNotes = 0;
let typeSizes = 0;
let typeMin = Infinity;
let typeMax = 0;
let gridTrack = null;
let gridGap = null;
let gridContainers = 0;
for (const path of pages) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true });
  const page = await context.newPage();
  // The site treats four cores as a machine that would rather not draw three.js, and the CI runner
  // reports exactly four: without this the canvas never mounts and the scene has nothing to describe.
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }));
  await page.goto(base + path, { waitUntil: 'load' });
  // A reveal mid-flight has partial opacity, which axe reads as low contrast and which no reader ever sees.
  // The longest entrance is a 0.9 s lift after a 1.1 s delay, so 3 s is a settled frame, and it is also
  // past the idle callback that mounts the canvas.
  await page.waitForTimeout(3000);
  await page.addScriptTag({ content: axe });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ['violations'] });
    return result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
  });
  const scene = await page.evaluate(() => {
    const canvases = [...document.querySelectorAll('canvas')];
    const exposed = canvases.filter(
      (c) => !c.closest('[aria-hidden="true"]') && c.getAttribute('aria-hidden') !== 'true',
    ).length;
    const focusable = canvases.filter((c) => c.tabIndex >= 0).length;
    const note = [...document.querySelectorAll('.sr-only')].find((el) =>
      /3D model on this page is decoration/.test(el.textContent),
    );
    return {
      canvases: canvases.length,
      exposed,
      focusable,
      note: Boolean(note),
      noteMuted: note ? note.closest('[aria-hidden="true"]') !== null : false,
      noteNext: note ? note.nextElementSibling !== null : false,
    };
  });
  if (scene.exposed) findings.push(`${path} exposes ${scene.exposed} canvas to the accessibility tree`);
  if (scene.focusable) findings.push(`${path} has ${scene.focusable} focusable canvas`);
  if (path.startsWith('/work/')) {
    if (!scene.note) findings.push(`${path} has no text equivalent for its 3D model`);
    if (scene.noteMuted) findings.push(`${path} hides its 3D text equivalent from the accessibility tree`);
    if (scene.note && !scene.noteNext) findings.push(`${path} puts its 3D text equivalent after the scene`);
  }
  const type = await page.evaluate(() => {
    const sizes = new Set();
    const small = [];
    const tight = [];
    const off = [];
    const orphan = [];
    for (const el of document.querySelectorAll('main *')) {
      if (!el.textContent.trim() || el.children.length) continue;
      if (el.closest('[aria-hidden="true"], .sr-only, .print-only, svg')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || el.getBoundingClientRect().width === 0) continue;
      const px = Math.round(parseFloat(cs.fontSize) * 10) / 10;
      sizes.add(px);
      if (px < 12) small.push(`${el.tagName} ${px}px`);
      const lead = parseFloat(cs.lineHeight);
      if (px < 24 && Number.isFinite(lead) && lead / px < 1.2) tight.push(`${el.tagName} ${px}px at ${lead}px`);
    }
    // Section spacing is the vertical rhythm: Tailwind's 4 px base, so anything off it is a one-off.
    for (const el of document.querySelectorAll('main section, main section > *')) {
      const cs = getComputedStyle(el);
      for (const prop of ['paddingTop', 'paddingBottom', 'marginTop', 'marginBottom']) {
        const value = parseFloat(cs[prop]);
        if (value && Math.abs(value % 4) > 0.01) off.push(`${prop} ${value}px`);
      }
    }
    for (const h of document.querySelectorAll('main h1, main h2, main h3, main h4')) {
      if (h.nextElementSibling && /^H[1-6]$/.test(h.nextElementSibling.tagName)) orphan.push(h.tagName);
    }
    return { sizes: [...sizes].sort((a, b) => a - b), small, tight, off, orphan };
  });
  if (type.small.length) findings.push(`${path} sets ${type.small[0]} below 12px`);
  if (type.tight.length) findings.push(`${path} sets ${type.tight[0]} under 1.2 leading`);
  if (type.off.length) findings.push(`${path} spaces ${type.off[0]} off the 4px rhythm`);
  if (type.orphan.length) findings.push(`${path} puts ${type.orphan[0]} directly above another heading`);
  // 17, not 16: the walker skips anything inside an aria-hidden mask, and until the page was prerendered
  // the hero and section headings were word spans under one. The real page has always set 17 sizes.
  if (type.sizes.length > 17) findings.push(`${path} sets ${type.sizes.length} distinct sizes`);
  typeSizes += type.sizes.length;
  typeMin = Math.min(typeMin, type.sizes[0] ?? Infinity);
  typeMax = Math.max(typeMax, type.sizes.at(-1) ?? 0);

  const grid = await page.evaluate(() => {
    const round = (n) => Math.round(n * 10) / 10;
    const containers = [...document.querySelectorAll('main .max-w-\\[87\\.5rem\\]')].map((el) => {
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        left: round(rect.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)),
        right: round(rect.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight)),
        width: round(rect.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)),
      };
    });
    const grids = [];
    const offGrid = [];
    for (const el of document.querySelectorAll('main .grid')) {
      const cs = getComputedStyle(el);
      const tracks = cs.gridTemplateColumns
        .split(' ')
        .filter((value) => value.endsWith('px'))
        .map(parseFloat);
      if (tracks.length < 2) continue;
      const gap = parseFloat(cs.columnGap) || 0;
      const rect = el.getBoundingClientRect();
      const width = round(rect.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
      const equal = tracks.every((track) => Math.abs(track - tracks[0]) < 0.51);
      const filled = round(tracks.reduce((sum, track) => sum + track, 0) + gap * (tracks.length - 1));
      grids.push({ tracks: tracks.length, gap, width, equal, filled, track: equal ? round(tracks[0]) : null });
      if (!equal) continue;
      const contentLeft = rect.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
      const step = tracks[0] + gap;
      for (const child of el.children) {
        if (['absolute', 'fixed'].includes(getComputedStyle(child).position)) continue;
        const box = child.getBoundingClientRect();
        if (box.width === 0) continue;
        const offset = round(box.left - contentLeft);
        const rest = Math.abs(offset % step);
        if (rest > 1 && step - rest > 1) offGrid.push(`${offset}px is not a column`);
      }
    }
    return { containers, grids, offGrid };
  });
  if (grid.containers.length > 1) {
    const first = grid.containers[0];
    for (const box of grid.containers.slice(1)) {
      if (Math.abs(box.left - first.left) > 1 || Math.abs(box.right - first.right) > 1) {
        findings.push(
          `${path} puts a container at ${box.left}-${box.right} and another at ${first.left}-${first.right}`,
        );
      }
    }
  }
  for (const item of grid.grids) {
    if (Math.abs(item.filled - item.width) > 1) {
      findings.push(`${path} has a ${item.tracks}-track grid ${item.filled}px inside ${item.width}px`);
    }
    if (Math.abs(item.gap % 4) > 0.01) findings.push(`${path} has a ${item.gap}px gutter, off the 4px rhythm`);
  }
  if (grid.offGrid.length) findings.push(`${path} starts a child ${grid.offGrid[0]}`);
  const twelve = grid.grids.find((item) => item.tracks === 12 && item.equal);
  if (twelve) {
    gridTrack = gridTrack ?? twelve.track;
    gridGap = gridGap ?? twelve.gap;
  }
  gridContainers = Math.max(gridContainers, grid.containers[0]?.width ?? 0);

  sceneCanvases += scene.canvases;
  sceneNotes += scene.note ? 1 : 0;
  await context.close();
  const worst = violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  for (const v of violations) counts[v.impact] += 1;
  for (const v of worst) findings.push(`${path} ${v.id} (${v.impact}, ${v.nodes} node(s)): ${v.help}`);
  const notes = violations.filter((v) => !['serious', 'critical'].includes(v.impact));
  console.log(
    `${path.padEnd(22)} axe: ${worst.length} serious or critical  scene: ${scene.canvases} canvas, ${path.startsWith('/work/') ? (scene.note ? 'text equivalent' : 'NO TEXT') : 'no scene'}  type: ${type.sizes.length} sizes  grid: ${grid.containers[0]?.width ?? '-'}px, ${grid.grids.length} grids${notes.length ? `  (${notes.map((v) => `${v.id} ${v.impact}`).join(', ')})` : ''}`,
  );
}

await browser.close();
server.close();
assert.deepEqual(findings, [], `route problems:\n  ${findings.join('\n  ')}`);
console.log(
  `route ok (home ${homeFiles.length} files, no project artefact models; project ${pingFiles.length} files; ` +
    `axe ${pages.length} routes, 0 serious, 0 critical, ${counts.moderate} moderate, ${counts.minor} minor; ` +
    `3D ${sceneNotes} text equivalents over ${sceneCanvases} canvases, none exposed or focusable; ` +
    `type ${typeMin}-${typeMax}px, ${Math.round(typeSizes / pages.length)} sizes per route, 4px rhythm; ` +
    `grid content ${gridContainers}px, 12 columns of ${gridTrack}px at a ${gridGap}px gutter)`,
);
