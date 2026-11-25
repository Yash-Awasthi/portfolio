// Run with `node tools/prerender.mjs` after `vite build` (the build script does both). A link to a
// project is read by chat clients and search crawlers that never run JavaScript, so each project route
// gets its own static HTML: the built index.html with that project's title, description, canonical URL
// and share card substituted in. Vercel serves the file before `vercel.json`'s rewrite, so the browser
// still boots the same single-page app from the same assets.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PERSON, PROJECTS } from '../src/data.js';
import { SITE_URL } from './site.config.mjs';

const shell = readFileSync('dist/index.html', 'utf8');
const HOME_TITLE = 'Yash Vaibhav Awasthi';
const HOME_DESCRIPTION = 'Software engineer building backends, AI systems and mobile apps. B.Tech CSE at NIT Raipur.';

// Each replacement is asserted: a renamed tag would otherwise pass silently and ship a blank card.
function fill(html, { title, description, path, image }) {
  const url = `${SITE_URL}${path}`;
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, `$1${description}$2`],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${description}$2`],
    [/(<meta property="og:image" content=")[^"]*(")/, `$1${SITE_URL}${image}$2`],
    [/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${title}$2`],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${description}$2`],
    [/(<meta name="twitter:image" content=")[^"]*(")/, `$1${SITE_URL}${image}$2`],
  ];
  let out = html;
  for (const [pattern, value] of swaps) {
    if (!pattern.test(out))
      throw new Error(`dist/index.html no longer has the tag ${pattern} — fix tools/prerender.mjs`);
    out = out.replace(pattern, value);
  }
  return out;
}

let written = 1;
for (const p of PROJECTS) {
  const dir = join('dist', 'work', p.slug);
  mkdirSync(dir, { recursive: true });
  const html = fill(shell, {
    title: `${p.name} | ${HOME_TITLE}`,
    description: p.line,
    path: `/work/${p.slug}`,
    image: `/og/${p.slug}.png`,
  });
  writeFileSync(join(dir, 'index.html'), html);
  written += 1;
}

// The notes page: one static page for the whole set, so a crawler gets the titles without the app.
const notesDir = join('dist', 'notes');
mkdirSync(notesDir, { recursive: true });
writeFileSync(
  join(notesDir, 'index.html'),
  fill(shell, {
    title: `Notes | ${HOME_TITLE}`,
    description:
      'Short write-ups of bugs worth remembering: what broke, why it broke, and the measurement that proved the fix.',
    path: '/notes',
    image: '/og.png',
  }),
);
written += 1;

// The resume as a page: the same facts as the PDF, in text a crawler and a phone reader can use.
const resumeDir = join('dist', 'resume');
mkdirSync(resumeDir, { recursive: true });
writeFileSync(
  join(resumeDir, 'index.html'),
  fill(shell, {
    title: `Resume | ${HOME_TITLE}`,
    description: PERSON.headline,
    path: '/resume',
    image: '/og.png',
  }),
);
written += 1;

// The internship on its own page: the dates and the verification link, both read from src/data.js.
const experienceDir = join('dist', 'experience');
mkdirSync(experienceDir, { recursive: true });
writeFileSync(
  join(experienceDir, 'index.html'),
  fill(shell, {
    title: `Experience | ${HOME_TITLE}`,
    description: 'App development intern at Cloord Solutions: backend, API and React Native work on a school platform.',
    path: '/experience',
    image: '/og.png',
  }),
);
written += 1;

// The certifications on their own page, each with its issuer, date and verification link.
const certificationsDir = join('dist', 'certifications');
mkdirSync(certificationsDir, { recursive: true });
writeFileSync(
  join(certificationsDir, 'index.html'),
  fill(shell, {
    title: `Certifications | ${HOME_TITLE}`,
    description: 'Certifications from Oracle, Redis and The Hashgraph Association, each with its date and issuer link.',
    path: '/certifications',
    image: '/og.png',
  }),
);
written += 1;

// The home copy lives in index.html itself; only make sure it names this origin.
writeFileSync(
  'dist/index.html',
  fill(shell, { title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/', image: '/og.png' }),
);
console.log(`prerendered ${written} route(s) with origin ${SITE_URL}`);
