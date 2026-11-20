// Shared by `tools/images.mjs` (writes) and `tools/images.check.mjs` (verifies).
import { readFileSync } from 'node:fs';

// 640 for a phone at 2x, 1280 for a laptop at 2x. Wider needs are met by `sizes` in the markup, not by a
// third file.
export const WIDTHS = [640, 1280];
// Originals are kept out of `public/`: whatever is in there is copied into the build and shipped.
export const SRC = 'assets/work';
export const OUT = 'public/work';
export const MANIFEST = 'src/work-images.json';
export const BUDGET = 250 * 1024;

// The image names the site asks for, read from the single copy source. `image: '/work/worldfin'` means
// `/work/worldfin-640.webp` and `/work/worldfin-1280.webp`.
export function referencedImages() {
  const data = readFileSync('src/data.js', 'utf8');
  return [...new Set([...data.matchAll(/\/work\/([^'"`\s]+)/g)].map((m) => m[1]))];
}
