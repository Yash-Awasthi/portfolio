// Run with `node tools/workflow.check.mjs`. It keeps `docs/add-project.md` honest: every command it tells a
// second person to run exists in this checkout, the steps stay in order, and the example block carries every
// field `tools/data.check.mjs` requires, so the document cannot drift away from the schema it describes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const fail = (message) => problems.push(message);
const exists = (path) => existsSync(join(root, path));

// Normalize line endings first: a Windows checkout hands back CRLF, and the fence and ASCII rules below
// would then fail on bytes that are not in the file on the branch.
const doc = readFileSync(join(root, 'docs/add-project.md'), 'utf8').replace(/\r\n/g, '\n');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {};

if (!/^[\t\n\x20-\x7e]*$/.test(doc)) fail('docs/add-project.md: contains non-ASCII characters');

const npmRefs = new Set([...doc.matchAll(/`npm run ([a-z][\w:-]*)`/g)].map((match) => match[1]));
const nodeRefs = new Set([...doc.matchAll(/`node ([\w./-]+\.mjs)`/g)].map((match) => match[1]));

for (const name of npmRefs) {
  if (!Object.hasOwn(scripts, name)) fail(`npm run ${name}: no script with that name in package.json`);
}
for (const path of nodeRefs) {
  if (!exists(path)) fail(`node ${path}: no such file in the repository`);
}

const steps = [...doc.matchAll(/^### (\d+)\. /gm)].map((match) => Number(match[1]));
if (steps.length !== 7) fail(`docs/add-project.md: found ${steps.length} numbered steps, expected 7`);
steps.forEach((number, index) => {
  if (number !== index + 1) fail(`docs/add-project.md: step ${number} appears in position ${index + 1}`);
});

const phases = ['src/data.js', 'node tools/data.check.mjs', 'npm run build', 'node tools/shots.mjs', 'pr checklist'];
const lower = doc.toLowerCase();
let seen = -1;
for (const phase of phases) {
  const at = lower.indexOf(phase);
  if (at === -1) fail(`docs/add-project.md: never mentions "${phase}"`);
  else if (at < seen) fail(`docs/add-project.md: "${phase}" appears before an earlier phase`);
  if (at > seen) seen = at;
}

const blocks = [...doc.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((match) => match[1]);
const example = blocks.find((block) => block.includes('slug:'));
const required = [
  'slug',
  'name',
  'line',
  'year',
  'stack',
  'github',
  'overview',
  'points',
  'story',
  'color',
  'tint',
  'shape',
  'source',
];

if (!example) {
  fail('docs/add-project.md: no example project object inside a code block');
} else {
  for (const field of required) {
    if (!new RegExp(`\\b${field}\\s*:`).test(example)) fail(`example block: no ${field} field`);
  }
}

assert.deepEqual(problems, [], `docs/add-project.md problems:\n${problems.join('\n')}`);
console.log(`workflow ok (${steps.length} steps, ${npmRefs.size} commands exist, ${nodeRefs.size} paths exist)`);

// The quarterly review is a checklist of commands, so it is checked the same way: every command it names
// exists, and it still covers the subjects the plan asked for. A review that points at a dead script is
// worse than no review, because the reader trusts it.
const review = readFileSync(join(root, 'docs/REVIEW.md'), 'utf8').replace(/\r\n/g, '\n');
const reviewProblems = [];
const reviewSubjects = ['Claims', 'Budgets', 'Links', 'Dependencies', 'Gate', 'Content'];
if (!/^[\t\n\x20-\x7e]*$/.test(review)) reviewProblems.push('docs/REVIEW.md: contains non-ASCII characters');
for (const subject of reviewSubjects) {
  if (!review.includes(`| ${subject}`)) reviewProblems.push(`docs/REVIEW.md: no ${subject} row`);
}
const reviewNpm = new Set([...review.matchAll(/`npm run ([a-z][\w:-]*)`/g)].map((match) => match[1]));
const reviewNode = new Set([...review.matchAll(/`node ([\w./-]+\.mjs)`/g)].map((match) => match[1]));
for (const name of reviewNpm) {
  if (!Object.hasOwn(scripts, name)) reviewProblems.push(`docs/REVIEW.md: npm run ${name} has no script`);
}
for (const path of reviewNode) {
  if (!exists(path)) reviewProblems.push(`docs/REVIEW.md: node ${path} does not exist`);
}
assert.deepEqual(reviewProblems, [], `docs/REVIEW.md problems:\n${reviewProblems.join('\n')}`);
console.log(
  `review ok (${reviewSubjects.length} subjects, ${reviewNpm.size} commands exist, ${reviewNode.size} file named)`,
);
