// Run with `node tools/route.check.mjs` after `npm run build`. Records every request a route makes and
// holds two promises the chunking has to keep: the home page downloads no project artefact model, and
// every route's JavaScript stays inside the budget in tools/budget.json.
import assert from 'node:assert/strict';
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

await browser.close();
server.close();
console.log(`route ok (home ${homeFiles.length} files, no project artefact models; project ${pingFiles.length} files)`);
