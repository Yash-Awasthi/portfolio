// Run with `node tools/data.check.mjs`. `src/data.js` is the site: every page, card and meta tag is a
// projection of it, so a typo there is a typo on nine pages. This is the schema it has to satisfy, and the
// rule that a number in a project line or bullet must point at the file that proves it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CERTS, COURSES, JOURNEY, PERSON, PROJECTS, SOCIAL } from '../src/data.js';
import { WIDTHS } from './images.config.mjs';

const problems = [];
const assert = {
  ok: (condition, message) => condition || problems.push(message),
  equal: (a, b, message) => a === b || problems.push(message),
  match: (value, pattern, message) => (typeof value === 'string' && pattern.test(value)) || problems.push(message),
};
const isText = (v, min = 1) => typeof v === 'string' && v.trim().length >= min;
const isHttps = (v) => typeof v === 'string' && v.startsWith('https://');
const HEX = /^#[0-9a-f]{6}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// A measurement, not an identifier: R4-type, P-256 and AES-256-GCM are names, "17 providers" is a claim.
const NUMBER =
  /\d[\d,.]*\s?(?:\w+[\s-]){0,2}(%|×|fps|ms\b|µs\b|ns\b|s\b|K\b|M\b|G\b|messages|landmarks|calls|tickers|providers|feeds|tests|lines|line\b|challenges|challenge\b|poses|agents)/;

assert.ok(isText(PERSON.name, 3), 'PERSON.name');
assert.ok(isText(PERSON.role, 3), 'PERSON.role');
assert.ok(isText(PERSON.intro, 40), 'PERSON.intro reads like a sentence');
assert.match(PERSON.email, /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, 'PERSON.email');
assert.match(PERSON.resume, /^\/.*\.pdf$/, 'PERSON.resume is a root-relative PDF');
assert.ok(existsSync(join('public', PERSON.resume)), `${PERSON.resume} is not in public/`);

for (const social of SOCIAL) {
  assert.ok(isText(social.label, 2), 'SOCIAL.label');
  assert.ok(isHttps(social.href), `${social.label} is not https`);
}

const slugs = new Set();
for (const p of PROJECTS) {
  const where = `project ${p.slug ?? '(no slug)'}`;
  assert.match(p.slug, SLUG, `${where}: slug must be kebab-case`);
  assert.ok(!slugs.has(p.slug), `${where}: duplicate slug`);
  slugs.add(p.slug);

  assert.ok(isText(p.name, 2), `${where}: name`);
  assert.ok(isText(p.line, 12), `${where}: line is the one-line claim`);
  assert.ok(p.line.length <= 80, `${where}: line is ${p.line.length} chars, too long for the list`);
  assert.match(p.year, /^\d{4}$/, `${where}: year`);
  assert.ok(Array.isArray(p.tags) && p.tags.length >= 1, `${where}: at least one tag for the work filter`);
  assert.ok(isText(p.stat, 12) && p.stat.length <= 50, `${where}: stat is the one headline result, 12-50 chars`);

  assert.ok(Array.isArray(p.stack) && p.stack.length >= 4, `${where}: at least four stack entries`);
  for (const s of p.stack) assert.ok(isText(s, 1), `${where}: empty stack entry`);

  assert.ok(
    isHttps(p.github) && (p.github.includes('/Yash-Awasthi/') || p.github.includes('/CiValidator/')),
    `${where}: github must be one of this account's repos`,
  );
  if (p.live !== undefined) assert.ok(isHttps(p.live), `${where}: live URL must be https`);

  assert.match(p.color, HEX, `${where}: color`);
  assert.match(p.tint, HEX, `${where}: tint`);

  assert.ok(isText(p.overview, 80), `${where}: overview is the project page's opening paragraph`);

  assert.ok(Array.isArray(p.points) && p.points.length >= 3, `${where}: at least three bullets`);
  for (const point of p.points) {
    assert.ok(isText(point, 30), `${where}: a bullet is empty`);
    assert.ok(point.length <= 220, `${where}: a bullet is ${point.length} chars`);
    assert.ok(/[.!]$/.test(point), `${where}: a bullet does not end in a full stop`);
  }

  // The integrity rule: a bullet with a number in it must cite the file that proves it.
  p.points.forEach((point, i) => {
    if (!NUMBER.test(point)) return;
    const source = p.claimSources?.[i];
    if (!source) {
      problems.push(
        `${where}: bullet ${i} claims a number with no claimSource — "${point.slice(0, 60)}…" (add claimSources.${i}: '<file>#L<line>' from ${p.github})`,
      );
      return;
    }
    assert.match(
      source,
      /^[\w./-]+#L\d+(-L?\d+)?$/,
      `${where}: claimSources.${i} should look like path/to/file.md#L12-L14, got "${source}"`,
    );
  });
  for (const key of Object.keys(p.claimSources ?? {})) {
    assert.ok(Number(key) >= 0 && Number(key) < p.points.length, `${where}: claimSources.${key} points at no bullet`);
  }

  // The case study: four sentences a reader can hold, one measured number that carries a source.
  assert.equal(
    typeof p.story,
    'object',
    `${where}: every project needs a story { problem, approach, result, source, tradeoff }`,
  );
  for (const field of ['problem', 'approach', 'result', 'tradeoff']) {
    assert.ok(isText(p.story[field], 40), `${where}: story.${field} should be a sentence, got "${p.story[field]}"`);
  }
  assert.ok(
    p.story.result.length <= 220,
    `${where}: story.result is ${p.story.result.length} characters, too long to scan`,
  );
  assert.ok(
    /\d/.test(p.story.result),
    `${where}: story.result states no number — a case study without a measurement is an opinion`,
  );
  assert.match(
    p.story.source,
    /^[\w./-]+#L\d+(-L?\d+)?$/,
    `${where}: story.source should look like path/to/file.md#L12, got "${p.story.source}"`,
  );

  if (p.image) {
    assert.match(p.image, /^\/work\/[a-z0-9-]+$/, `${where}: image is a /work/<name> path without an extension`);
    assert.ok(isText(p.imageAlt, 10), `${where}: every image needs a meaningful alt`);
    for (const width of WIDTHS) {
      const file = join('public', `${p.image}-${width}.webp`);
      assert.ok(existsSync(file), `${where}: ${file} is missing — run npm run assets:images`);
    }
  } else {
    assert.equal(p.imageAlt, undefined, `${where}: imageAlt without an image`);
  }
}

for (const cert of CERTS) {
  assert.ok(isText(cert.name, 3), 'CERTS.name');
  assert.ok(isText(cert.issuer, 2), `${cert.name}: issuer`);
  assert.match(cert.when, /^[A-Z][a-z]{2} \d{4}$/, `${cert.name}: when reads like "Aug 2026"`);
  if (cert.href !== undefined) assert.ok(isHttps(cert.href), `${cert.name}: href must be https`);
}

for (const group of COURSES) {
  assert.ok(isText(group.group, 3), 'COURSES.group');
  assert.match(group.when, /^[A-Z][a-z]{2,3} \d{4}$/, `${group.group}: when reads like "Sept 2026"`);
  assert.ok(Array.isArray(group.items) && group.items.length > 0, `${group.group}: items`);
  for (const [name, href] of group.items) {
    assert.ok(isText(name, 3), `${group.group}: course name`);
    if (href) assert.ok(isHttps(href), `${name}: href must be https`);
  }
}

assert.ok(Array.isArray(JOURNEY) && JOURNEY.length >= 3, 'JOURNEY needs the story beats');
for (const beat of JOURNEY) assert.ok(isText(beat.year ?? beat.when ?? '', 2), 'every JOURNEY beat needs a year');

// Structured data: one Person for the whole site, sourced from the same data the pages print. The block
// lives in index.html because it is the same on every route; __SITE_URL__ is filled by the build.
const html = readFileSync('index.html', 'utf8');
const ldBlock = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!ldBlock) {
  problems.push('index.html has no JSON-LD block');
} else {
  let ld = null;
  try {
    ld = JSON.parse(ldBlock[1]);
  } catch {
    problems.push('the JSON-LD block is not valid JSON');
  }
  if (ld) {
    assert.equal(ld['@context'], 'https://schema.org', 'JSON-LD @context is schema.org');
    assert.equal(ld['@type'], 'Person', 'JSON-LD @type is Person');
    assert.equal(ld.name, PERSON.name, 'JSON-LD name does not match PERSON.name');
    assert.equal(ld.jobTitle, PERSON.role, 'JSON-LD jobTitle does not match PERSON.role');
    assert.equal(ld.email, `mailto:${PERSON.email}`, 'JSON-LD email does not match PERSON.email');
    assert.equal(ld.url, '__SITE_URL__/', 'JSON-LD url must hold the build placeholder');
    assert.equal(ld.alumniOf?.['@type'], 'CollegeOrUniversity', 'JSON-LD alumniOf is not a college');
    assert.ok(
      /NIT Raipur|National Institute of Technology/.test(ld.alumniOf?.name ?? ''),
      'JSON-LD alumniOf does not name NIT Raipur',
    );
    assert.ok(Array.isArray(ld.knowsAbout) && ld.knowsAbout.length >= 5, 'JSON-LD knowsAbout needs five topics');
    for (const topic of ld.knowsAbout ?? []) assert.ok(isText(topic, 3), `JSON-LD knowsAbout entry "${topic}"`);
    assert.equal(
      [...(ld.sameAs ?? [])].sort().join(' '),
      SOCIAL.map((social) => social.href)
        .sort()
        .join(' '),
      'JSON-LD sameAs must be exactly the links the site prints',
    );
  }
}

if (problems.length) {
  console.error(`data FAILED (${problems.length}):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

const withNumbers = PROJECTS.flatMap((p) => p.points.filter((point) => NUMBER.test(point))).length;
console.log(
  `data ok (${PROJECTS.length} projects, ${PROJECTS.reduce((n, p) => n + p.points.length, 0)} bullets, ${withNumbers} sourced numbers, 1 Person schema)`,
);
