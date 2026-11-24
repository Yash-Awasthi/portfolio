// Shrinks the Blender export in public/jolly.glb: quantize the vertex attributes, then re-apply
// EXT_meshopt_compression. Run after tools/jolly/rebuild.py, or npm run assets:jolly.
//
// Quantization is lossy: positions 14 bits, normals 10, weights 8, vertex colours 8. That is well
// under the visible threshold for a plush toy, and it is what the fur shells sample (COLOR_0 carries
// density/length/AO, WEIGHTS_0 places each bone's fur). Structure is preserved: same nodes, skins,
// joints, morph targets and clips — check with `npx gltf-transform inspect public/jolly.glb`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = join('node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
const SRC = 'public/jolly.glb';

const tmp = mkdtempSync(join(tmpdir(), 'jolly-'));
const quantized = join(tmp, 'jolly.quantized.glb');
const compressed = join(tmp, 'jolly.compressed.glb');

// run the installed CLI through this node binary: no shell, no .cmd shim, same output everywhere
const run = (...args) => execFileSync(process.execPath, [CLI, ...args], { stdio: 'inherit' });

// Quantizing an already-quantized file quantizes the error too, so run this on a fresh Blender export.
const required = (() => {
  const glb = readFileSync(SRC);
  return JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')).extensionsRequired ?? [];
})();
if (required.includes('KHR_mesh_quantization')) {
  console.error(`${SRC} is already quantized; re-export it from tools/jolly/rebuild.py first.`);
  process.exit(1);
}

try {
  const before = statSync(SRC).size;
  run(
    'quantize',
    SRC,
    quantized,
    '--quantize-position',
    '14',
    '--quantize-normal',
    '10',
    '--quantize-texcoord',
    '12',
    '--quantize-weight',
    '8',
    '--quantize-color',
    '8',
  );
  run('meshopt', quantized, compressed, '--level', 'medium');
  renameSync(compressed, SRC);
  const after = statSync(SRC).size;
  console.log(
    `${SRC}: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB (${Math.round((1 - after / before) * 100)}% smaller)`,
  );
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
