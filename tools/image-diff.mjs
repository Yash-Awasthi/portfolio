// Run with `node tools/image-diff.mjs <a-dir> <b-dir>` (or behind `npm run diff`). Compares every PNG that
// exists in both directories and prints how much each changed, so "the render looks the same" is a number
// and a picture instead of memory. The 3D scenes animate, so a small difference is expected: what matters
// is which frames moved and by how much.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error('usage: node tools/image-diff.mjs design/screens/before design/screens/after');
  process.exit(2);
}

const common = readdirSync(a)
  .filter((f) => f.endsWith('.png') && readdirSync(b).includes(f))
  .sort();

const rows = [];
for (const file of common) {
  const [left, right] = await Promise.all([
    sharp(join(a, file)).raw().ensureAlpha().toBuffer({ resolveWithObject: true }),
    sharp(join(b, file)).raw().ensureAlpha().toBuffer({ resolveWithObject: true }),
  ]);
  if (left.info.width !== right.info.width || left.info.height !== right.info.height) {
    rows.push({
      file,
      note: `${left.info.width}x${left.info.height} → ${right.info.width}x${right.info.height}`,
      diff: 1,
    });
    continue;
  }
  let sum = 0;
  let moved = 0;
  for (let i = 0; i < left.data.length; i += 4) {
    const d =
      (Math.abs(left.data[i] - right.data[i]) +
        Math.abs(left.data[i + 1] - right.data[i + 1]) +
        Math.abs(left.data[i + 2] - right.data[i + 2])) /
      3;
    if (d > 6) moved += 1;
    sum += d;
  }
  rows.push({ file, diff: sum / (left.data.length / 4) / 255, moved: moved / (left.data.length / 4) });
}

rows.sort((x, y) => y.diff - x.diff);
for (const row of rows) {
  const pct = (n) => `${(n * 100).toFixed(2)}%`;
  console.log(
    `${pct(row.diff).padStart(7)} mean  ${pct(row.moved ?? 0).padStart(7)} pixels changed  ${row.file} ${row.note ?? ''}`,
  );
}

const worst = rows[0];
console.log(
  `\n${rows.length} frames compared, worst ${worst.file} at ${(worst.diff * 100).toFixed(2)}% mean difference`,
);
console.log('look at the worst two before believing any of it');
