// Run with `node tools/size.mjs` after `npm run build`. Prints what a visitor actually downloads: the
// built JS and CSS, and every tracked file under public/. No dependencies, no network.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const sum = (files) => files.reduce((n, f) => n + statSync(f).size, 0);
const gzip = (files) => files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;
const mb = (bytes) => `${(bytes / 1048576).toFixed(2)} MB`;

const budget = JSON.parse(readFileSync('tools/budget.json', 'utf8'));
const assertMode = process.argv.includes('--assert');
const assets = walk('dist/assets');
const js = assets.filter((f) => f.endsWith('.js'));
const css = assets.filter((f) => f.endsWith('.css'));
const tracked = execFileSync('git', ['ls-files', 'public'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const largest = tracked.sort((a, b) => statSync(b).size - statSync(a).size).slice(0, 5);

console.log(`JS   ${kb(sum(js))} raw / ${kb(gzip(js))} gzip  (${js.length} chunks)`);
for (const f of js.sort((a, b) => statSync(b).size - statSync(a).size))
  console.log(`  ${f}  ${kb(statSync(f).size)} / ${kb(gzipSync(readFileSync(f)).length)} gzip`);
console.log(`CSS  ${kb(sum(css))} raw / ${kb(gzip(css))} gzip`);
console.log(`public/ (tracked) ${mb(sum(tracked))}`);
for (const f of largest) console.log(`  ${f}  ${kb(statSync(f).size)}`);
// The two budgets a visitor pays for on the first load. `npm run size --assert` is the gate; without the
// flag this stays a report so the numbers can be read while they are still being fixed.
const failures = [];
if (gzip(js) > budget.jsGzip) failures.push(`JS gzip ${kb(gzip(js))} > budget ${kb(budget.jsGzip)}`);
if (sum(tracked) > budget.publicBytes) failures.push(`public/ ${mb(sum(tracked))} > budget ${mb(budget.publicBytes)}`);
if (!assertMode) process.exit(0);
for (const line of failures) console.error(`over budget: ${line}`);
console.log(failures.length ? `size FAILED (${failures.length} budget(s) exceeded)` : 'size ok (within budget)');
process.exit(failures.length ? 1 : 0);
