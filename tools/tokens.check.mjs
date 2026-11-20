// Run with `node tools/tokens.check.mjs` (inside `npm run check:unit`). Two promises: the generated
// tokens match design/DESIGN.md, and no component hard-codes a colour that belongs in a token.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';
import * as tokens from '../src/tokens.js';

const md = readFileSync('design/DESIGN.md', 'utf8');
const problems = [];
const fail = (message) => problems.push(message);

// Each token in the design document must equal the generated constant of the same name.
for (const [, name, value] of md.matchAll(/^\| `([a-z]+)` \| `(#[0-9a-f]{6})` \|/gm)) {
  const actual = tokens[name.toUpperCase()];
  if (actual !== value) fail(`design/DESIGN.md says ${name} is ${value}, src/tokens.js says ${actual}`);
}

for (const [name, value] of Object.entries(tokens.STOPS)) {
  if (!new RegExp(`${name} \`${value}\``).test(md)) fail(`stop ${name} = ${value} is not in design/DESIGN.md`);
}

for (const project of PROJECTS) {
  const pair = tokens.PROJECT_COLOURS[project.slug];
  if (!pair) fail(`${project.name} has no colour pair in the tokens`);
  else if (pair.accent !== project.color || pair.tint !== project.tint) {
    fail(`${project.name}: tokens say ${pair.accent}/${pair.tint}, src/data.js says ${project.color}/${project.tint}`);
  }
}

// The generated files must be what the generator produces right now: a stale copy is the failure mode
// that makes a "single source" a lie.
const before = ['src/tokens.js', 'src/tokens.css'].map((file) => readFileSync(file, 'utf8'));
const { execFileSync } = await import('node:child_process');
execFileSync(process.execPath, ['tools/tokens.mjs'], { stdio: 'pipe' });
const after = ['src/tokens.js', 'src/tokens.css'].map((file) => readFileSync(file, 'utf8'));
if (before.join('\n') !== after.join('\n')) fail('src/tokens.js or src/tokens.css was stale; run `npm run tokens`');

// Colours in components come from the tokens. The 3D scene files are exempt and say why: material
// colours are part of each story's art, and they are checked by the shot diff rather than by a token.
const HEX = /#[0-9a-fA-F]{6}\b/g;
const files = [
  'src/App.jsx',
  'src/components/Motion.jsx',
  'src/components/Nav.jsx',
  'src/pages/Home.jsx',
  'src/pages/Project.jsx',
  'src/pages/NotFound.jsx',
  'src/lib/tint.js',
  'src/lib/colour.js',
];
for (const file of files) {
  for (const match of readFileSync(file, 'utf8').matchAll(HEX)) {
    fail(`${file} hard-codes ${match[0]}; it belongs in design/DESIGN.md and src/tokens.js`);
  }
}

assert.deepEqual(problems, [], `tokens:\n  ${problems.join('\n  ')}`);
console.log(
  `tokens ok (${Object.keys(tokens.STOPS).length} stops, ${PROJECTS.length} project pairs, no raw hex in ${files.length} component files)`,
);
