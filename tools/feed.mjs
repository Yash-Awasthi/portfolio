// Run with `npm run feed` (the build runs it after the sitemap). Writes public/feed.xml from src/data.js
// `NOTES`, so the three things a reader can find — the page, the feed, the sitemap — come from one list.
// `tools/feed.check.mjs` fails when this file is stale or the dates stop making sense.
import { readFileSync, writeFileSync } from 'node:fs';
import { NOTES } from '../src/data.js';
import { SITE_URL, SITE_NAME } from './site.config.mjs';
import { sourceDate } from './content-date.mjs';

const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Sorted newest first, because a feed reader shows the top item as the latest thing you wrote.
const notes = [...NOTES].sort((a, b) => b.date.localeCompare(a.date));
const buildDate = sourceDate(['src'], () => {
  const recorded = readFileSync('public/feed.xml', 'utf8').match(/<lastBuildDate>(.*?)<\/lastBuildDate>/);
  return new Date(recorded[1]).toISOString().slice(0, 10);
});

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} — notes</title>
    <link>${SITE_URL}/notes</link>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <description>What broke, why it broke, and the measurement that proved the fix.</description>
    <language>en</language>
    <lastBuildDate>${new Date(`${buildDate}T00:00:00Z`).toUTCString()}</lastBuildDate>
${notes
  .map(
    (note) => `    <item>
      <title>${escape(note.title)}</title>
      <link>${SITE_URL}/notes#${note.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/notes#${note.slug}</guid>
      <pubDate>${new Date(`${note.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escape(note.body[0])}</description>
    </item>`,
  )
  .join('\n')}
  </channel>
</rss>
`;

writeFileSync('public/feed.xml', xml);
console.log(`public/feed.xml: ${notes.length} notes, newest ${notes[0].date}, origin ${SITE_URL}`);
