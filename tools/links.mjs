// Run with `node tools/links.mjs` (or in the weekly workflow). Every outbound link the site ships — each
// project's live URL and repository, the socials, the certification verification pages — plus the resume
// PDF and every internal route, checked with a real request. Exit code 1 if anything is broken, so a dead
// demo on the home page is a red build instead of something a visitor finds first.
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CERTS, PERSON, PROJECTS, SOCIAL } from '../src/data.js';
import { serve } from './serve.mjs';

const TIMEOUT = 25_000;
const UA = 'Mozilla/5.0 (compatible; portfolio-link-check/1.0)';
// Hosts that answer a bot with a status instead of a page: LinkedIn returns 999, and 429 when it
// decides the runner is asking too often.
const BLOCKED = { 'https://www.linkedin.com': [429, 999] };
// Hosts that sleep when idle and need a first request to wake up (Render's free tier, ~50 s).
const COLD = ['onrender.com'];
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

const outbound = [
  ...PROJECTS.flatMap((p) => [
    p.live && { label: `${p.slug} live`, href: p.live },
    p.github && { label: `${p.slug} repo`, href: p.github },
  ]),
  ...SOCIAL.map((s) => ({ label: s.label, href: s.href })),
  // a certificate with no verification URL ships no link, so there is nothing to check
  ...CERTS.filter((c) => c.href).map((c) => ({ label: `cert ${c.name}`, href: c.href })),
].filter(Boolean);

async function once(url, method) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(TIMEOUT),
  }).catch(() => null);
  res?.body?.cancel?.();
  return res?.status ?? 0;
}

async function check(url) {
  const first = (await once(url, 'HEAD')) || (await once(url, 'GET'));
  if (first && first !== 405 && first !== 403 && first !== 501) return first;
  // a transient failure and a sleeping instance look the same; a second try tells them apart
  await sleep(2000);
  const second = (await once(url, 'GET')) || (await once(url, 'HEAD'));
  if (second || !COLD.some((host) => url.includes(host))) return second;
  await sleep(20_000);
  return (await once(url, 'GET')) || (await once(url, 'HEAD'));
}

const broken = [];
const blocked = (href, status) =>
  Object.entries(BLOCKED).some(([host, codes]) => href.startsWith(host) && codes.includes(status));

// Local files first: cheap, and a missing resume is a broken link that no request would find.
const resume = join('public', PERSON.resume);
if (!existsSync(resume)) broken.push(`resume: ${resume} is missing`);
else console.log(`ok   resume  ${PERSON.resume} (${Math.round(statSync(resume).size / 1024)} KB)`);

const results = await Promise.all(
  outbound.map(async ({ label, href }) => ({ label, href, status: await check(href) })),
);
for (const { label, href, status } of results) {
  if (blocked(href, status)) {
    console.log(`skip ${label}  ${status} (blocks scrapers by design)  ${href}`);
    continue;
  }
  const ok = status >= 200 && status < 400;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}  ${status || 'no response'}  ${href}`);
  if (!ok) broken.push(`${label}: ${status || 'no response'} from ${href}`);
}

// The internal routes, against the build this repo just produced, served the way Vercel serves it, so a
// rename that forgets the prerender fails here and not for a visitor.
if (!existsSync('dist')) {
  broken.push('no dist/ — run npm run build first');
} else {
  const server = await serve(0);
  const SITE = `http://127.0.0.1:${server.address().port}`;
  for (const route of ['/', ...PROJECTS.map((p) => `/work/${p.slug}`)]) {
    const status = await once(`${SITE}${route}`, 'GET');
    const ok = status >= 200 && status < 400;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${route}  ${status || 'no response'}`);
    if (!ok) broken.push(`${route}: ${status || 'no response'}`);
  }
  server.close();
}

if (broken.length) {
  console.error(`\nlinks FAILED (${broken.length}):\n  ${broken.join('\n  ')}`);
  process.exit(1);
}
console.log(`\nlinks ok (${outbound.length} external, ${PROJECTS.length + 2} internal, 1 local)`);
