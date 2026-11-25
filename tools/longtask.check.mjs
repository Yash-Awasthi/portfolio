// Run with `node tools/longtask.check.mjs` (inside `npm run check:browser`). Runs tools/longtask.mjs ?
// every main-thread task over 50 ms per route on Slow 4G at 4x CPU ? and fails when a route gets worse
// than the measured ceiling. The numbers are the post-prerender run; the empty-<div id="root"> build
// that came before it put 1131 ms of blocking time on / and 466 ms in one task.
//
// These ceilings are a tripwire, not a measurement of the improvement. Re-running one build on this
// shared box moved the worst task between 466 and 611 ms and total blocking time between 693 and
// 1376 ms, so the ceilings sit above that spread and catch a runaway load, not a 100 ms difference.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const BUDGET_TBT = 1500; // ms of total blocking time per route, sum of (task - 50)
const BUDGET_TASK = 800; // ms, the longest single task

const out = execFileSync('node', ['tools/longtask.mjs'], { encoding: 'utf8' });
const rows = out
  .split('\n')
  .map((line) => line.match(/^(\S+)\s+tasks>50ms\s+(\d+)\s+worst\s+(\d+) ms\s+TBT\s+(\d+) ms/))
  .filter(Boolean)
  .map((m) => ({ route: m[1], count: Number(m[2]), worst: Number(m[3]), tbt: Number(m[4]) }));

assert.ok(rows.length >= 15, `tools/longtask.mjs reported ${rows.length} routes, expected every built page`);

const problems = [];
for (const row of rows) {
  if (row.worst > BUDGET_TASK)
    problems.push(`${row.route} blocks the thread for ${row.worst} ms in one task (budget ${BUDGET_TASK})`);
  if (row.tbt > BUDGET_TBT)
    problems.push(`${row.route} spends ${row.tbt} ms blocking the main thread (budget ${BUDGET_TBT})`);
}
assert.deepEqual(problems, [], `longtasks:\n  ${problems.join('\n  ')}`);

const worstTbt = rows.reduce((a, b) => (b.tbt > a.tbt ? b : a));
const worstTask = rows.reduce((a, b) => (b.worst > a.worst ? b : a));
console.log(
  `longtasks ok (${rows.length} routes, worst task ${worstTask.worst} ms on ${worstTask.route}, worst TBT ${worstTbt.tbt} ms on ${worstTbt.route})`,
);
