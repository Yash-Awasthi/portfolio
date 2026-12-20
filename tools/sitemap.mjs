// Run with `npm run sitemap` (or `node tools/sitemap.mjs`). Writes `public/sitemap.xml` and
// `public/robots.txt` from the same two sources the router uses: the static routes in `src/App.jsx` and
// the project list in `src/data.js`. `lastmod` is the last commit that touched the site's source, not
// "today", so the file only changes when the site does. The robots `Sitemap:` line is absolute because
// some crawlers reject a relative one.
import { readFileSync, writeFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';
import { SITE_URL } from './site.config.mjs';
import { sourceDate } from './content-date.mjs';

// Kept in step with the <Route> table in src/App.jsx; `npm run check` compares them (m3.3.1).
export const ROUTES = ['/', '/experience', '/certifications', '/resume'];

const lastmod = sourceDate(
  ['src'],
  () => readFileSync('public/sitemap.xml', 'utf8').match(/<lastmod>(.*?)<\/lastmod>/)[1],
);

const urls = [
  ...ROUTES.map((path) => ({ path, priority: '1.0' })),
  ...PROJECTS.map((p) => ({ path: `/work/${p.slug}`, priority: '0.8' })),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ path, priority }) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

writeFileSync('public/sitemap.xml', xml);
writeFileSync(
  'public/robots.txt',
  `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml

# Machine-readable CV: /cv.json  (summary for LLMs: /llms.txt)
`,
);
console.log(`public/sitemap.xml: ${urls.length} urls, lastmod ${lastmod}, origin ${SITE_URL}`);
