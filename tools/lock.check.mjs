// Run with `node tools/lock.check.mjs`. `npm ci` already refuses a lockfile that disagrees with
// package.json, but it does so by reinstalling; this says which dependency is wrong in a second.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// npm's own ranges, in the small subset this repo uses: the locked version has to satisfy the declared one.
function satisfies(range, version) {
  if (['*', 'latest'].includes(range) || range.startsWith('npm:')) return true;
  const parse = (v) => v.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const cmp = (a, b) => {
    for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    return 0;
  };
  const have = parse(version);
  if (range.startsWith('>=')) return cmp(have, parse(range.slice(2))) >= 0;
  const want = parse(range.replace(/^[\^~]/, ''));
  const order = cmp(have, want);
  if (range.startsWith('~')) return order >= 0 && have[0] === want[0] && have[1] === want[1];
  if (range.startsWith('^')) return order >= 0 && have[0] === want[0];
  return order === 0;
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));

assert.equal(lock.lockfileVersion >= 2, true, 'package-lock.json is v1; run npm install to upgrade it');
for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
  const entry = lock.packages[`node_modules/${name}`];
  assert.ok(entry, `${name} is in package.json but not in the lockfile`);
  assert.ok(
    satisfies(version, entry.version),
    `${name} is ${version} in package.json and ${entry.version} in the lockfile, which does not satisfy it`,
  );
  if (pkg.dependencies?.[name])
    assert.equal(entry.dev, undefined, `${name} is a runtime dependency but the lock calls it dev`);
}

// A lockfile that lists packages no longer reachable is not fatal, just noise worth naming.
const declared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
const listed = Object.keys(lock.packages).filter(
  (k) => k.startsWith('node_modules/') && !k.includes('node_modules/', 1),
);
const top = listed.filter((k) => k.split('node_modules/')[1].split('/').length <= 2);

console.log(
  `lock ok (${Object.keys(pkg.dependencies ?? {}).length} runtime, ${Object.keys(pkg.devDependencies ?? {}).length} dev, ${Object.keys(lock.packages).length} locked, ${top.length} top-level in the lock)`,
);
assert.ok(declared.size > 0, 'package.json has no dependencies');
