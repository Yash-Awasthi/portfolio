// Run with `node tools/frames.check.mjs` (inside `npm run check:browser`). Runs tools/frames.mjs
// twice: once as it is, and once with `--force-slow`. It fails if the canvas never draws, if no frame
// time is measured, or if forced slow frames do not move the tier below 1 while the canvas still draws.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const LINE =
  /^(\S+)\s+frames\s+(\d+)\s+median\s+([\d.]+) ms\s+p90\s+([\d.]+) ms\s+tier\s+([\d.]+)\s+canvas\s+(yes|no)\s+live\s+(yes|no)\s+saw\s+(.+)$/;

const parse = (out) =>
  out
    .split('\n')
    .map((line) => line.match(LINE))
    .filter(Boolean)
    .map((m) => ({
      route: m[1],
      frames: Number(m[2]),
      median: Number(m[3]),
      p90: Number(m[4]),
      tier: Number(m[5]),
      canvas: m[6] === 'yes',
      live: m[7] === 'yes',
    }));

const run = (...args) => parse(execFileSync('node', ['tools/frames.mjs', ...args], { encoding: 'utf8' }));

const normal = run();
assert.ok(normal.length >= 2, `tools/frames.mjs reported ${normal.length} routes, expected / and a project page`);

const problems = [];
for (const row of normal) {
  if (!row.canvas) problems.push(`${row.route} mounted no canvas`);
  if (!row.live) problems.push(`${row.route} never reported a drawn frame (data-stage)`);
  if (row.frames <= 0) problems.push(`${row.route} measured no frames`);
  if (row.median <= 0) problems.push(`${row.route} measured a zero median frame time`);
  if (row.p90 <= 0) problems.push(`${row.route} measured a zero p90 frame time`);
}
assert.deepEqual(problems, [], `frames:\n  ${problems.join('\n  ')}`);

const forced = run('--force-slow');
assert.equal(forced.length, normal.length, 'forced slow run covered a different set of routes');

const slowProblems = [];
for (const row of forced) {
  if (!row.canvas) slowProblems.push(`${row.route} dropped the canvas under forced slow frames`);
  if (!row.live) slowProblems.push(`${row.route} stopped reporting a drawn frame under forced slow frames`);
  if (row.frames <= 0) slowProblems.push(`${row.route} measured no frames under forced slow frames`);
  if (row.median <= 0) slowProblems.push(`${row.route} measured a zero median under forced slow frames`);
  if (!(row.tier < 1)) slowProblems.push(`${row.route} stayed at tier ${row.tier} under forced slow frames`);
}
assert.deepEqual(slowProblems, [], `frames (forced slow):\n  ${slowProblems.join('\n  ')}`);

const first = normal[0];
const slow = forced[0];
assert.ok(
  slow.median > first.median,
  `forced slow frames (${slow.median} ms) were not slower than normal (${first.median} ms)`,
);

console.log(
  `frames ok (${normal.length} routes, median ${first.median} ms, p90 ${first.p90} ms; forced slow tier ${slow.tier} with canvas live)`,
);
