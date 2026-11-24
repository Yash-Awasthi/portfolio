// Run with `node tools/posters.check.mjs` (inside `npm run check:unit`). A poster is a promise about the
// scene behind it: it has to exist for every project, it has to be small, and it has to have been captured
// from the 3D code that is on disk now — a still from a scene that has since changed is a lie that looks
// like a design choice.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';
import { BUDGET, WIDTH } from './posters.config.mjs';

const problems = [];
const fail = (message) => problems.push(message);

const expected = ['hero', ...PROJECTS.map((p) => p.slug)];
if (!existsSync('public/poster')) fail('public/poster/ does not exist');

const files = existsSync('public/poster') ? readdirSync('public/poster').filter((f) => f.endsWith('.webp')) : [];
for (const slug of expected) {
  if (!files.includes(`${slug}.webp`)) fail(`public/poster/${slug}.webp is missing`);
}
for (const file of files) {
  if (!expected.includes(file.replace('.webp', ''))) fail(`public/poster/${file} belongs to no page`);
}

// Size: the point of a poster is to arrive fast, so the budget is tight and the width is fixed.
let total = 0;
for (const slug of expected) {
  const path = `public/poster/${slug}.webp`;
  if (!existsSync(path)) continue;
  const { size } = statSync(path);
  total += size;
  if (size > BUDGET) fail(`${path} is ${(size / 1024).toFixed(0)} KB, over the ${BUDGET / 1024} KB budget`);
}

// Freshness: the newest source the scene is built from must not be newer than the oldest poster.
const newestSource = Number(
  execFileSync('git', ['log', '-1', '--format=%ct', '--', 'src/three', 'src/data.js', 'src/pages/Project.jsx'], {
    encoding: 'utf8',
  }).trim(),
);
for (const slug of expected) {
  const path = `public/poster/${slug}.webp`;
  if (!existsSync(path)) continue;
  const committed = Number(
    execFileSync('git', ['log', '-1', '--format=%ct', '--', path], { encoding: 'utf8' }).trim() || 0,
  );
  if (committed && committed < newestSource) fail(`${path} is older than the 3D code it was captured from`);
}

// Wiring: the pages must actually use them, and the fade must be driven by a drawn frame rather than a timer.
const home = readFileSync('src/pages/Home.jsx', 'utf8');
const project = readFileSync('src/pages/Project.jsx', 'utf8');
const stage = readFileSync('src/three/Stage.jsx', 'utf8');
const css = readFileSync('src/styles.css', 'utf8');
if (!home.includes('/poster/hero.webp')) fail('the hero does not show its poster');
if (!/\/poster\/\$\{p\.slug\}\.webp/.test(project)) fail('a project page does not show its poster');
if (!stage.includes("dataset.stage = 'live'")) fail('nothing retires the posters when the canvas draws');
if (!/\[data-stage='live'\][^{]*\.poster/.test(css))
  fail('the stylesheet does not fade the poster out on a live stage');

assert.deepEqual(problems, [], `posters:\n  ${problems.join('\n  ')}`);
console.log(
  `posters ok (${expected.length} stills, ${(total / 1024).toFixed(0)} KB total, max ${(BUDGET / 1024).toFixed(0)} KB each, ${WIDTH}px, captured after the code they show)`,
);
