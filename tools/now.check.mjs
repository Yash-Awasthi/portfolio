// Run with `node tools/now.check.mjs` (inside `npm run check:unit`). The "now" line is generated, not
// written: this refuses a file whose latest entry is not the newest in its own list, a malformed commit,
// or a home page that stopped reading the file.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';

const problems = [];
const fail = (message) => problems.push(message);

const { latest, repos } = JSON.parse(readFileSync('src/now.json', 'utf8'));

if (!Array.isArray(repos) || repos.length !== PROJECTS.length) {
  fail(`src/now.json lists ${repos?.length} repositories, src/data.js has ${PROJECTS.length} projects`);
}

const slugs = PROJECTS.map((p) => p.slug).sort();
const seen = (repos ?? []).map((r) => r.slug).sort();
if (JSON.stringify(seen) !== JSON.stringify(slugs)) {
  fail(`src/now.json covers ${seen.join(', ')}, expected ${slugs.join(', ')}`);
}

for (const repo of repos ?? []) {
  const label = repo.slug ?? '?';
  if (!/^[0-9a-f]{40}$/.test(repo.sha ?? '')) fail(`${label}: sha "${repo.sha}" is not a full commit sha`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(repo.date ?? '') || Number.isNaN(Date.parse(repo.date))) {
    fail(`${label}: date "${repo.date}" is not YYYY-MM-DD`);
  }
  if (!repo.subject || /[\r\n]/.test(repo.subject)) fail(`${label}: subject is empty or not one line`);
  const project = PROJECTS.find((p) => p.slug === repo.slug);
  if (project && !repo.url?.startsWith(`${project.github}/commit/`)) {
    fail(`${label}: url ${repo.url} is not a commit on ${project.github}`);
  }
}

// The line on the page must be the newest of the list it came from, not an entry someone liked better.
const top = (repos ?? []).reduce((best, repo) => (repo.date > best.date ? repo : best), repos?.[0] ?? {});
// Dates carry no time, so two repositories can share the newest day; now.mjs breaks that tie by the clock.
if (!latest || latest.date !== top.date || !(repos ?? []).some((repo) => repo.url === latest.url)) {
  fail(`latest is ${latest?.repo}, but ${top.repo} is the newest commit`);
}
if (latest && Date.parse(latest.date) > Date.now()) fail(`latest commit is dated ${latest.date}, in the future`);

// The home page reads the file, and the built page carries the line without JavaScript.
const page = readFileSync('src/pages/Home.jsx', 'utf8');
if (!page.includes("from '../now.json'") || !page.includes('now.latest.url')) {
  fail('Home.jsx no longer reads src/now.json for the "now" line');
}
if (process.env.SKIP_DIST !== '1' && latest && existsSync('dist/index.html')) {
  const html = readFileSync('dist/index.html', 'utf8');
  if (!html.includes(latest.url)) fail('dist/index.html does not carry the now line — run npm run build');
}

assert.deepEqual(problems, [], `now:\n  ${problems.join('\n  ')}`);
console.log(
  `now ok (${latest.repo} ${latest.sha.slice(0, 7)} on ${latest.date}, newest of ${repos.length} repositories)`,
);
