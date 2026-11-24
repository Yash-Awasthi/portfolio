// Run with `npm run og` (or `node tools/og.mjs`). Draws the share cards from `src/data.js`:
//
//   public/og.png              1200x630, name + role + the intro's first sentence
//   public/og/<slug>.png  1200x630 per project, name + one line + year + stack, in its accent colour
//
// The output is committed, so no deploy needs sharp. Text is rasterised by sharp's SVG renderer, which
// uses the fonts installed on this machine: the stack below is a sans-serif fallback chain rather than
// Geist, because a missing variable font silently becomes a serif.
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { PERSON, PROJECTS } from '../src/data.js';

const W = 1200;
const H = 630;
const INK = '#141a1f';
const MUTED = '#4a5560';
const SANS = 'Segoe UI, Arial, DejaVu Sans, Liberation Sans';
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

// Rough advance width for the fallback sans; good enough to keep a line inside the card.
const widthOf = (text, size) => text.length * size * 0.52;

function wrap(text, size, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (widthOf(next, size) > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;');

// One card: a pale wash, a hairline accent at the top, and left-aligned type on a 80px margin.
function card({ title, subtitle, body, accent }) {
  const titleSize = title.length > 22 ? 64 : 82;
  const titleLines = wrap(title, titleSize, W - 160);
  const bodySize = 34;
  const bodyLines = wrap(body, bodySize, W - 260).slice(0, 3);
  const bodyTop = H - 90 - bodyLines.length * (bodySize * 1.32);
  const parts = [
    `<rect width="${W}" height="${H}" fill="url(#wash)"/>`,
    `<rect x="80" y="88" width="72" height="6" rx="3" fill="${accent}"/>`,
    ...titleLines.map(
      (line, i) =>
        `<text x="80" y="${210 + i * titleSize * 1.06}" font-family="${SANS}" font-size="${titleSize}" font-weight="700" letter-spacing="-2" fill="${INK}">${esc(line)}</text>`,
    ),
    `<text x="80" y="${230 + titleLines.length * titleSize * 1.06}" font-family="${SANS}" font-size="30" font-weight="600" fill="${accent}">${esc(subtitle)}</text>`,
    ...bodyLines.map(
      (line, i) =>
        `<text x="80" y="${bodyTop + i * bodySize * 1.32}" font-family="${SANS}" font-size="${bodySize}" fill="${MUTED}">${esc(line)}</text>`,
    ),
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#eaf0f1"/><stop offset="0.55" stop-color="#e3ecf2"/><stop offset="1" stop-color="#e0eee8"/>
    </linearGradient></defs>
    ${parts.join('\n')}
  </svg>`;
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

const firstSentence = PERSON.intro.split(/(?<=\.)\s/)[0];

const home = await card({
  title: PERSON.name,
  subtitle: PERSON.role,
  body: firstSentence,
  accent: '#2a8f8a',
});
await sharp(home).toFile('public/og.png');
console.log(`public/og.png ${kb(statSync('public/og.png').size)}`);

mkdirSync('public/og', { recursive: true });
for (const p of PROJECTS) {
  const png = await card({
    title: p.name,
    subtitle: `${p.year} · ${p.stack.slice(0, 3).join(', ')}`,
    body: p.line,
    accent: p.color,
  });
  const file = `public/og/${p.slug}.png`;
  await sharp(png).toFile(file);
  console.log(`${file} ${kb(statSync(file).size)}`);
}
