// Run with `npm run fonts` (the build runs it first). Geist ships eleven subsets and this site is English:
// the CJK-sized cyrillic and vietnamese files would never be requested, but they are still built, hashed
// and listed in the CSS. This keeps the Latin face only, cut down to the characters the site actually
// prints, and writes `src/fonts.css` plus `public/fonts/subset.json` (the character set, so the check can
// tell when the content and the font have drifted apart).
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

// Everything a reader can see, plus the code files whose string literals end up on screen. Reading the
// files as text over-collects (braces, arrows from operators) and that is the safe direction.
const SOURCES = [
  'src/data.js',
  'src/pages/Home.jsx',
  'src/pages/Project.jsx',
  'src/pages/NotFound.jsx',
  'src/components/Nav.jsx',
  'src/components/Motion.jsx',
  'src/three/Jolly.jsx',
  'src/three/journey.js',
  'content/cv.base.json',
  'index.html',
];

const chars = new Set();
// printable ASCII, always: punctuation and digits appear in strings the scan cannot attribute
for (let code = 0x20; code <= 0x7e; code++) chars.add(String.fromCharCode(code));
for (const file of SOURCES) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue; // a file that does not exist yet cannot contribute text
  }
  for (const char of text) if (char.codePointAt(0) > 0x7e) chars.add(char);
}
// the arrows, dashes and quotes that come from data rather than from a literal
for (const char of '→←·–—×⋯…“”‘’•°µ±') chars.add(char);
const text = [...chars].sort().join('');

const FACES = [
  {
    family: 'Geist Variable',
    pkg: 'geist',
    file: 'geist-latin-wght-normal.woff2',
    out: 'geist-latin.woff2',
    weight: '100 900',
  },
  {
    family: 'Geist Mono Variable',
    pkg: 'geist-mono',
    file: 'geist-mono-latin-wght-normal.woff2',
    out: 'geist-mono-latin.woff2',
    weight: '100 900',
  },
];

const range =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

mkdirSync('public/fonts', { recursive: true });
const report = [];
for (const face of FACES) {
  const source = readFileSync(`node_modules/@fontsource-variable/${face.pkg}/files/${face.file}`);
  const subset = await subsetFont(source, text, { targetFormat: 'woff2' });
  writeFileSync(`public/fonts/${face.out}`, subset);
  report.push(`${face.out} ${Math.round(source.length / 1024)} KB → ${Math.round(subset.length / 1024)} KB`);
}

const css = `/* Generated from the text in the site by tools/fonts.mjs. Do not edit: run \`npm run fonts\`.
   The full Geist families ship as eleven subsets each; this is the Latin face, cut to the glyphs the
   site prints. font-display stays swap so a slow font never hides the text that is already there. */
${FACES.map(
  (face) => `@font-face {
  font-family: '${face.family}';
  font-style: normal;
  font-display: swap;
  font-weight: ${face.weight};
  src: url('/fonts/${face.out}') format('woff2-variations');
  unicode-range: ${range};
}`,
).join('\n\n')}
`;
writeFileSync('src/fonts.css', css);
writeFileSync('public/fonts/subset.json', `${JSON.stringify({ text, faces: FACES.map((f) => f.out) }, null, 0)}\n`);
console.log(`fonts: ${chars.size} glyphs — ${report.join(', ')}`);
