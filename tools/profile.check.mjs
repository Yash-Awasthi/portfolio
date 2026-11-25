// Run with `node tools/profile.check.mjs` from the repository root. The profile README on GitHub is built
// from `../Yash-Awasthi/projects.json` (its own generator does the table), and both it and this site
// describe the same nine repositories. Nothing links the two files, so they drift by hand: this site said
// "35 LLM providers" for months while the profile, with the source line that proves it, said 40. The check
// holds the three things a reader can compare - the names, the links, and the numbers each claim states -
// against `src/data.js`, which stays the only copy source here. Set PROFILE_PROJECTS to read a checkout
// somewhere else.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';

const source = process.env.PROFILE_PROJECTS || '../Yash-Awasthi/projects.json';
if (!existsSync(source)) {
  console.error(
    `profile: ${source} not found; check out the profile repository next to this one or set PROFILE_PROJECTS`,
  );
  process.exit(1);
}
const profile = JSON.parse(readFileSync(source, 'utf8'));

const problems = [];
const fail = (message) => problems.push(message);

// Everything a project entry can say, flattened: a number or a link that drifts anywhere in the copy drifts.
const words = (value) =>
  typeof value === 'string'
    ? value
    : Array.isArray(value)
      ? value.map(words).join(' ')
      : value && typeof value === 'object'
        ? Object.values(value).map(words).join(' ')
        : '';

const STOP = new Set(['with', 'from', 'that', 'this', 'your', 'their', 'into', 'over', 'then', 'when', 'what', 'each']);
const significant = (text) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9+.#-]+/)
      .filter((word) => word.length >= 5 && !STOP.has(word)),
  );

const byName = new Map(PROJECTS.map((project) => [project.name, project]));
const names = profile.projects.map((project) => project.name);
for (const name of names) if (!byName.has(name)) fail(`the profile lists ${name}, which this site does not`);
for (const project of PROJECTS)
  if (!names.includes(project.name)) fail(`this site lists ${project.name}, which the profile does not`);

for (const claim of profile.projects) {
  const project = byName.get(claim.name);
  if (!project) continue;
  const site = words(project);

  if (claim.repo !== project.github) {
    fail(`${project.name}: profile repo ${claim.repo} != site github ${project.github}`);
  }
  if (Boolean(claim.live) !== Boolean(project.live)) {
    fail(`${project.name}: profile live ${claim.live ?? 'none'} != site live ${project.live ?? 'none'}`);
  } else if (claim.live) {
    // The same deployment, not necessarily the same entry path: the profile links the root and this site
    // links the app route under it.
    const [long, short] = [claim.live, project.live].sort((a, b) => b.length - a.length);
    if (!long.startsWith(short.replace(/\/$/, ''))) {
      fail(`${project.name}: profile live ${claim.live} and site live ${project.live} are not the same deployment`);
    }
  }

  // A number in the claim is the part that goes stale first, and the only part a reader can falsify.
  for (const number of new Set(claim.claim.match(/\b\d{1,3}\b/g) ?? [])) {
    if (!new RegExp(`(^|[^\\d.])${number}([^\\d]|$)`).test(site)) {
      fail(`${project.name}: the profile claims ${number}, and this site never states it`);
    }
  }

  // The one-line claim on the site and the profile's longer claim have to be about the same thing.
  const shared = [...significant(claim.claim)].filter((word) => significant(site).has(word));
  if (!shared.length) fail(`${project.name}: the profile claim and the site copy share no significant word`);
}

assert.deepEqual(problems, [], `profile:\n  ${problems.join('\n  ')}`);
console.log(
  `profile ok (${PROJECTS.length} projects, names, repo and live links and every number in the profile claim ` +
    `agree with src/data.js, read from ${source})`,
);
