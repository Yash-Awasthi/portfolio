// Run with `node tools/provenance.check.mjs`. Every image and model under `public` names where it came
// from and under what licence in `content/provenance.json`: a shipped asset with no entry, an entry with
// no file, a placeholder or too-short source/licence, a path that is not repo-relative, or a second entry
// for the same asset fails the gate. The HAND model's CC BY 4.0 credit is checked by name.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, sep } from 'node:path';

const PUBLIC = 'public';
const MANIFEST = 'content/provenance.json';
const EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.glb', '.svg']);
const PLACEHOLDER = /\b(tbd|todo|unknown|n\/a)\b/i;
const HAND = 'public/hand-v.glb';
const MIN_LENGTH = 3;

const shipped = readdirSync(PUBLIC, { recursive: true })
  .map((file) => join(PUBLIC, file).split(sep).join('/'))
  .filter((file) => EXTENSIONS.has(extname(file).toLowerCase()))
  .sort();

const raw = readFileSync(MANIFEST, 'utf8');
const manifest = JSON.parse(raw).files;
const entries = Object.entries(manifest);
const keyed = [...raw.matchAll(/"(public\/[^"]+)":/g)].map((match) => match[1]);
const shippedSet = new Set(shipped);
const cited = new Set(Object.keys(manifest));
const problems = [];

const seen = new Map();
for (const path of keyed) {
  if (seen.has(path)) problems.push(`${MANIFEST} gives ${path} a second entry`);
  seen.set(path, (seen.get(path) ?? 0) + 1);
}

for (const path of shipped) {
  if (!cited.has(path)) problems.push(`${path} ships without a source and a licence in ${MANIFEST}`);
}

for (const [path, entry] of entries) {
  if (!path.startsWith('public/') || path.split('/').includes('..') || path.includes('\\')) {
    problems.push(`${path} is not a repo-relative path starting "${PUBLIC}/"`);
  }
  if (!shippedSet.has(path)) problems.push(`${MANIFEST} names ${path}, which is not on disk`);

  const shape = entry && typeof entry === 'object' && !Array.isArray(entry) ? Object.keys(entry).sort() : [];
  if (shape.join() !== 'licence,source') {
    problems.push(`${path} must be exactly { source, licence }, not { ${Object.keys(entry ?? {}).join(', ')} }`);
    continue;
  }

  for (const field of ['source', 'licence']) {
    const value = entry[field];
    if (typeof value !== 'string' || value.trim().length < MIN_LENGTH || PLACEHOLDER.test(value)) {
      problems.push(`${path} has no usable ${field} ("${value}")`);
    }
  }
}

if (!manifest[HAND]?.licence?.includes('CC BY 4.0')) problems.push(`${HAND} must carry its CC BY 4.0 credit`);

assert.deepEqual(problems, []);
console.log(`provenance ok (${shipped.length} images and models, every one names a source and a licence)`);
