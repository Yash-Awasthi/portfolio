// Run with `node src/three/support.check.mjs`. The hero must render without WebGL, so the guard that
// decides whether to mount the canvas is checked against the three cases a browser can present.
import assert from 'node:assert/strict';

const els = { webgl2: { getContext: (kind) => (kind === 'webgl2' ? {} : null) } };

globalThis.document = { createElement: () => els.now };

const { canRender3D } = await import('./support.js');

els.now = { getContext: () => null };
assert.equal(canRender3D(), false, 'no context at all means no 3D');

els.now = { getContext: (kind) => (kind === 'webgl' ? {} : null) };
assert.equal(canRender3D(), true, 'WebGL 1 alone still gets the scene');

els.now = els.webgl2;
assert.equal(canRender3D(), true, 'WebGL 2 gets the scene');

els.now = {
  getContext: () => {
    throw new Error('context creation refused');
  },
};
assert.equal(canRender3D(), false, 'a throwing driver means no 3D');

console.log('support ok');
