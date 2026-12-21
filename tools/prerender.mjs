// Run with `node tools/prerender.mjs` after `vite build` (the build script does both). A link to a
// project is read by chat clients and search crawlers that never run JavaScript, so each project route
// gets its own static HTML: the built index.html with that project's title, description, canonical URL
// and share card substituted in. Vercel serves the file before `vercel.json`'s rewrite, so the browser
// still boots the same single-page app from the same assets.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PERSON, PROJECTS } from '../src/data.js';
import { render } from '../.prerender/entry-server.js';
import { SITE_URL } from './site.config.mjs';

const shell = readFileSync('dist/index.html', 'utf8');
const HOME_TITLE = 'Yash Vaibhav Awasthi';
const HOME_DESCRIPTION = 'Software engineer building backends, AI systems and mobile apps. B.Tech CSE at NIT Raipur.';

// Every route also gets its real markup, rendered by the SSR build in .prerender/. Without it the
// shipped HTML is an empty <div id="root"> and the first contentful paint waits for the JS bundle: on
// Slow 4G with a 4x CPU slowdown that measured 3.8 s, against 1.2 s once the text is in the HTML.
const ROOT = '<div id="root"></div>';
async function markup(path) {
  if (!shell.includes(ROOT)) throw new Error('dist/index.html no longer has an empty <div id="root"></div>');
  const html = await render(path);
  if (html.trim().length < 400) throw new Error(`the prerenderer produced ${html.length} chars for ${path}`);
  return html;
}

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

// schema.org's SoftwareApplication subtypes. The shelf follows the stack: a Kotlin app is not described
// as a web app, and a trading toolkit is not described as a developer tool.
const CATEGORIES = [
  [/health connect|fitness/i, 'HealthApplication'],
  [/android|kotlin|jetpack/i, 'MobileApplication'],
  [/gdelt|nasdaq|trading/i, 'FinanceApplication'],
  [/cloudflare workers|gvisor|mcp|gcc|rust \(pyo3\)/i, 'DeveloperApplication'],
];
const categoryOf = (project) =>
  CATEGORIES.find(([pattern]) => pattern.test(project.stack.join(' ')))?.[1] ?? 'UtilitiesApplication';

// The block the head already carries (index.html) describes the person behind every route. A project
// route adds one SoftwareApplication that points back at that person. JSON.stringify does the escaping,
// so a quote in a project line cannot break out of the script; `</script` cannot appear inside it either.
function ldScript(blocks) {
  return blocks
    .map((block) => {
      const json = JSON.stringify(block);
      JSON.parse(json);
      if (json.includes('</script')) throw new Error(`${block['@type']} JSON-LD would close its own script tag`);
      return `    <script type="application/ld+json">${json}</script>\n`;
    })
    .join('');
}

function structured(html, blocks) {
  if (!blocks?.length) return html;
  if (!html.includes('</head>')) throw new Error('dist/index.html no longer has a </head> to hold the JSON-LD');
  return html.replace('</head>', () => `${ldScript(blocks)}  </head>`);
}

// Every page is the same shell with its own meta tags, its own rendered markup and its own JSON-LD.
const paths = [];
async function page(file, meta) {
  const html = structured(
    fill(shell, meta).replace(ROOT, () => '<div id="root">' + meta.markup + '</div>'),
    meta.jsonld,
  );
  // Read back what was assembled: the Person block must survive and every block must parse.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  );
  if (!blocks.some((block) => block['@type'] === 'Person')) throw new Error(`${meta.path} lost the Person JSON-LD`);
  if (meta.jsonld && blocks.length !== meta.jsonld.length + 1)
    throw new Error(`${meta.path} has ${blocks.length} JSON-LD blocks, expected ${meta.jsonld.length + 1}`);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, html);
  paths.push(meta.path);
}

for (const p of PROJECTS) {
  await page(join('dist', 'work', p.slug, 'index.html'), {
    title: `${p.name} | ${HOME_TITLE}`,
    description: p.line,
    path: `/work/${p.slug}`,
    image: `/og/${p.slug}.png`,
    markup: await markup(`/work/${p.slug}`),
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: p.name,
        description: p.line,
        url: `${SITE_URL}/work/${p.slug}`,
        codeRepository: p.github,
        image: `${SITE_URL}/og/${p.slug}.png`,
        author: { '@type': 'Person', name: PERSON.name, url: `${SITE_URL}/` },
        applicationCategory: categoryOf(p),
        keywords: p.stack.join(', '),
      },
    ],
  });
}

// The resume as a page: the same facts as the PDF, in text a crawler and a phone reader can use.
await page(join('dist', 'resume', 'index.html'), {
  title: `Resume | ${HOME_TITLE}`,
  description: `${PERSON.role}. ${PERSON.intro}`,
  path: '/resume',
  image: '/og.png',
  markup: await markup('/resume'),
});

// The internship on its own page: the dates and the verification link, both read from src/data.js.
await page(join('dist', 'experience', 'index.html'), {
  title: `Experience | ${HOME_TITLE}`,
  description: 'App development intern at Cloord Solutions: backend, API and React Native work on a school platform.',
  path: '/experience',
  image: '/og.png',
  markup: await markup('/experience'),
});

// The certifications on their own page, each with its issuer, date and verification link.
await page(join('dist', 'certifications', 'index.html'), {
  title: `Certifications | ${HOME_TITLE}`,
  description: 'Certifications from Oracle, Redis and The Hashgraph Association, each with its date and issuer link.',
  path: '/certifications',
  image: '/og.png',
  markup: await markup('/certifications'),
});

// Unknown URLs: Vercel serves dist/404.html with a 404 status instead of an empty body. It is the app's
// NotFound page, marked noindex and with no canonical because it is not a destination.
await page(join('dist', '404.html'), {
  title: `Page not found | ${HOME_TITLE}`,
  description: 'That page does not exist. Head back to the home page.',
  path: '/404',
  image: '/og.png',
  markup: await markup('/404'),
});
const notFoundFile = 'dist/404.html';
const notFoundHtml = readFileSync(notFoundFile, 'utf8')
  .replace(/<link rel="canonical" href="[^"]*" \/>/, '<meta name="robots" content="noindex" />')
  .replace(/<meta property="og:url" content="[^"]*" \/>/, '<meta property="og:url" content="' + SITE_URL + '/" />');
writeFileSync(notFoundFile, notFoundHtml);
paths.pop();

// The home copy lives in index.html itself; only make sure it names this origin.
await page('dist/index.html', {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: '/',
  image: '/og.png',
  markup: await markup('/'),
});

console.log(`prerendered ${paths.length} route(s) with markup and origin ${SITE_URL}`);
