// Run with `node tools/contrast.check.mjs`. WCAG AA for the palette: body text on every stop and tint,
// and each project's accent on its own tint. No dependencies; the luminance math lives here.
import assert from 'node:assert/strict';
import { INK, MUTED, PAPER, ACCENT, STOPS, PROJECT_COLOURS } from '../src/tokens.js';

const problems = [];
const fail = (message) => problems.push(message);

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const rows = [];
let minBody = Infinity;
let minBodyName = '';
let minAccent = Infinity;
let minAccentSlug = '';

const noteBody = (name, ratio) => {
  if (ratio < minBody) {
    minBody = ratio;
    minBodyName = name;
  }
};

for (const [name, hex] of Object.entries(STOPS)) {
  const bodyRatio = contrast(INK, hex);
  const mutedRatio = contrast(MUTED, hex);
  if (bodyRatio < 4.5) fail(`stop ${name}: body text on ${hex} is ${bodyRatio.toFixed(2)}:1, needs 4.5:1`);
  if (mutedRatio < 4.5) fail(`stop ${name}: muted text on ${hex} is ${mutedRatio.toFixed(2)}:1, needs 4.5:1`);
  noteBody(name, bodyRatio);
  rows.push({ name, hex, bodyRatio, accentRatio: null });
}

const paperBody = contrast(INK, PAPER);
const paperMuted = contrast(MUTED, PAPER);
if (paperBody < 4.5) fail(`paper: body text on ${PAPER} is ${paperBody.toFixed(2)}:1, needs 4.5:1`);
if (paperMuted < 4.5) fail(`paper: muted text on ${PAPER} is ${paperMuted.toFixed(2)}:1, needs 4.5:1`);
noteBody('paper', paperBody);
rows.push({ name: 'paper', hex: PAPER, bodyRatio: paperBody, accentRatio: contrast(ACCENT, PAPER) });

for (const [slug, { accent, tint }] of Object.entries(PROJECT_COLOURS)) {
  const bodyRatio = contrast(INK, tint);
  const accentRatio = contrast(accent, tint);
  if (bodyRatio < 4.5) fail(`tint ${slug}: body text on ${tint} is ${bodyRatio.toFixed(2)}:1, needs 4.5:1`);
  if (accentRatio < 3.0) fail(`tint ${slug}: accent ${accent} on ${tint} is ${accentRatio.toFixed(2)}:1, needs 3:1`);
  noteBody(slug, bodyRatio);
  if (accentRatio < minAccent) {
    minAccent = accentRatio;
    minAccentSlug = slug;
  }
  rows.push({ name: slug, hex: tint, bodyRatio, accentRatio });
}

console.log(`${'name'.padEnd(20)}${'hex'.padEnd(8)}${'body'.padEnd(7)}accent`);
for (const row of rows) {
  const accent = row.accentRatio === null ? '-' : row.accentRatio.toFixed(2);
  console.log(`${row.name.padEnd(20)}${row.hex.padEnd(8)}${row.bodyRatio.toFixed(2).padEnd(7)}${accent}`);
}

assert.deepEqual(problems, [], `contrast:\n  ${problems.join('\n  ')}`);
console.log(
  `contrast ok (${Object.keys(STOPS).length} stops, ${Object.keys(PROJECT_COLOURS).length} tints, ` +
    `min body ${minBody.toFixed(1)}:1 at ${minBodyName}, min accent ${minAccent.toFixed(1)}:1 at ${minAccentSlug})`,
);
