// Run with `node tools/cv.mjs` (the build does it). /cv.json and /llms.txt are generated from `src/data.js`
// plus the parts no dataset holds (education, skills, experience) in `content/cv.base.json`, so the CV a bot
// reads cannot disagree with the page a person reads. `tools/cv.check.mjs` fails if the committed output
// differs from what this writes.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { sourceDate } from './content-date.mjs';
import { SITE_URL } from './site.config.mjs';

const { CERTS, COURSES, PERSON, PROJECTS, SOCIAL } = await import('../src/data.js');

const base = JSON.parse(readFileSync('content/cv.base.json', 'utf8'));

// The date the CV content last changed, not the date of the build: a deploy should not rewrite it.
const updated = sourceDate(
  ['src/data.js', 'content/cv.base.json'],
  () => JSON.parse(readFileSync('public/cv.json', 'utf8')).updated,
);

const profiles = Object.fromEntries(SOCIAL.map((s) => [s.label.toLowerCase(), s.href]));
if (profiles.telegram && base.person.profiles.telegram === profiles.telegram) delete base.person.profiles.telegram;

export const cv = {
  about_this_file: base.about_this_file,
  updated,
  person: {
    name: PERSON.name,
    headline: `${PERSON.role}. ${PERSON.intro}`,
    location: base.person.location,
    email: PERSON.email,
    website: SITE_URL,
    resume_pdf: `${SITE_URL}${PERSON.resume}`,
    // The size a reader is about to spend, measured rather than guessed, so the page never says 80 KB
    // for a 58 KB file. `tools/cv.check.mjs` re-stats the PDF and fails when this goes stale.
    resume_pdf_bytes: statSync(`public${PERSON.resume}`).size,
    profiles: { ...base.person.profiles, ...profiles },
  },
  education: base.education,
  skills: base.skills,
  experience: base.experience,
  projects: PROJECTS.map((p) => ({
    name: p.name,
    slug: p.slug,
    tagline: p.line,
    year: p.year,
    url: `${SITE_URL}/work/${p.slug}`,
    repo: p.github,
    ...(p.live ? { live: p.live } : {}),
    stack: p.stack,
    highlights: p.points,
    ...(p.claimSources ? { highlight_sources: p.claimSources } : {}),
  })),
  certifications: CERTS.map((c) => ({
    name: c.name,
    issuer: c.issuer,
    date: c.when,
    ...(c.href ? { verify: c.href } : {}),
  })),
  courses: COURSES.map((group) => ({
    provider: group.group,
    date: group.when,
    items: group.items.map(([name, verify]) => ({ name, ...(verify ? { verify } : {}) })),
  })),
  projects_count: PROJECTS.length,
  achievements: base.achievements,
  positions_of_responsibility: base.positions_of_responsibility,
};

export const llms = `# ${PERSON.name}

> ${PERSON.role}. ${PERSON.intro}

The complete, structured CV is one JSON document: ${SITE_URL}/cv.json
It covers education, skills, experience, projects with sourced numbers, certifications, achievements and
positions, with links to source code.

- Site: ${SITE_URL}
- Resume (PDF): ${SITE_URL}${PERSON.resume}
- GitHub: ${profiles.github ?? `https://github.com/${PERSON.name.replace(/ /g, '-')}`}
- Email: ${PERSON.email}

## Projects

${PROJECTS.map((p) => `- [${p.name}](${SITE_URL}/work/${p.slug}) — ${p.line} (${p.year}). Code: ${p.github}${p.live ? `, live: ${p.live}` : ''}`).join('\n')}

## Elsewhere

${SOCIAL.map((s) => `- ${s.label}: ${s.href}`).join('\n')}
`;

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/cv.mjs')) {
  const json = `${JSON.stringify(cv, null, 2)}\n`;
  writeFileSync('public/cv.json', json);
  // The resume page imports the same document from src/, so it cannot be a hand-kept copy that drifts.
  writeFileSync('src/cv.json', json);
  writeFileSync('public/llms.txt', llms);
  console.log(
    `public/cv.json ${(JSON.stringify(cv).length / 1024).toFixed(0)} KB, public/llms.txt ${llms.length} chars, updated ${updated}`,
  );
}
