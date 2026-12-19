// Run with `node src/three/jolly.check.mjs`. Guards the shipped model, not the code around it: the
// rig, the fur attributes, the morph targets and the clips that Jolly.jsx and jollyMind.js name
// directly. A Blender re-export or a `tools/jolly/compress.mjs` pass that loses one of them fails here
// instead of leaving a blank hero in the browser.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CLIPS } from './jollyMind.js';

const FILE = new URL('../../public/jolly.glb', import.meta.url);
// The uncompressed export ships: the quantized one darkened the fur, so the budget is the Blender size.
const BUDGET = 1.5 * 1024 * 1024;

// `pose()` in Jolly.jsx and the fur rig read these bone names.
const BONES = ['root', 'spine', 'head', 'arm_R', 'hand_R', 'arm_L', 'hand_L', 'leg_R', 'leg_L'];
// FURRY in Jolly.jsx: the meshes that get the shell material and feed the fur rig.
const FURRY = ['Body', 'ArmL', 'ArmR', 'LegL', 'LegR'];
// `setMorph()` calls in Jolly.jsx.
const MORPHS = {
  EyeL: ['blink', 'sleepy', 'wide', 'shy'],
  EyeR: ['blink', 'sleepy', 'wide', 'shy'],
  GlintL: ['hide'],
  GlintR: ['hide'],
  LashL: ['show'],
  LashR: ['show'],
  Mouth: ['open', 'ooh', 'pout', 'shy'],
  Tongue: ['open'],
};

const bytes = statSync(FILE).size;
assert.ok(bytes < BUDGET, `jolly.glb is ${(bytes / 1024).toFixed(0)} KB, over the ${BUDGET / 1024} KB budget`);

const glb = readFileSync(FILE);
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');

const meshes = new Map();
const bones = new Set();
gltf.scene.traverse((o) => {
  if (o.isBone) bones.add(o.name);
  if (o.isMesh) meshes.set(o.name, o);
});

for (const name of BONES) assert.ok(bones.has(name), `missing bone ${name}`);
for (const name of FURRY) {
  const m = meshes.get(name);
  assert.ok(m, `missing fur mesh ${name}`);
  for (const attr of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) {
    assert.ok(m.geometry.attributes[attr], `${name} lost geometry attribute ${attr}`);
  }
  assert.ok(m.isSkinnedMesh, `${name} is no longer skinned`);
}
for (const [name, names] of Object.entries(MORPHS)) {
  const dict = meshes.get(name)?.morphTargetDictionary;
  assert.ok(dict, `missing mesh ${name}`);
  for (const morph of names) assert.ok(morph in dict, `${name} lost morph target ${morph}`);
}

const clips = new Map(gltf.animations.map((c) => [c.name, c]));
for (const [name, length] of Object.entries(CLIPS)) {
  const clip = clips.get(name);
  assert.ok(clip, `missing clip ${name}`);
  // the player syncs a clip to wall-clock time, so a changed length must be caught here
  assert.ok(
    Math.abs(clip.duration - length) < 0.02,
    `clip ${name} is ${clip.duration.toFixed(3)}s, jollyMind says ${length.toFixed(3)}s`,
  );
}

console.log(`jolly ok (${(bytes / 1024).toFixed(0)} KB, ${clips.size} clips, ${meshes.size} meshes)`);
