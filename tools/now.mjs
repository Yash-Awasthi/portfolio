// Run with `npm run now` (not part of the build: it asks GitHub, and a deploy needs no token). Writes
// src/now.json from the newest public commit in each project repository, so the home page can say what
// changed most recently. `tools/now.check.mjs` refuses a file whose line disagrees with its own list.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';

const GITHUB = 'https://github.com/';

const newest = (project) => {
  const repo = new URL(project.github).pathname.slice(1); // owner/name
  const out = execFileSync('gh', ['api', `repos/${repo}/commits?per_page=1`], { encoding: 'utf8' });
  const [commit] = JSON.parse(out);
  if (!commit) throw new Error(`${repo} has no public commits`);
  return {
    slug: project.slug,
    repo: repo.split('/')[1],
    sha: commit.sha,
    date: commit.commit.committer.date.slice(0, 10),
    subject: commit.commit.message.split('\n')[0].trim(),
    url: `${GITHUB}${repo}/commit/${commit.sha}`,
  };
};

const repos = PROJECTS.map(newest);
// Newest first, then by name, so two commits on one day still produce the same file every run.
const latest = [...repos].sort((a, b) => b.date.localeCompare(a.date) || a.repo.localeCompare(b.repo))[0];

writeFileSync('src/now.json', `${JSON.stringify({ latest, repos }, null, 2)}\n`);
console.log(`now: ${latest.repo} ${latest.sha.slice(0, 7)} on ${latest.date}, ${repos.length} repositories`);
