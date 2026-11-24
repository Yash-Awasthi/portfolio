// Run with `node tools/design.check.mjs` (inside `npm run check:unit`). design/DESIGN.md is only worth
// reading if it is true: each row below says what the document claims and what the code should contain.
// Comparison ignores spaces, because CSS is written `clamp(3.4rem,8.6vw,10.5rem)` and prose is not.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const md = readFileSync('design/DESIGN.md', 'utf8');
const read = (file) => readFileSync(file, 'utf8');
const code = {
  home: read('src/pages/Home.jsx'),
  styles: read('src/styles.css'),
  app: read('src/App.jsx'),
  ease: read('src/three/ease.js'),
  motion: read('src/components/Motion.jsx'),
  nav: read('src/components/Nav.jsx'),
  jolly: read('src/three/Jolly.jsx'),
};
const flat = (text) => text.replace(/\s+/g, '');

const problems = [];
const claim = (doc, snippet, where) => {
  if (!flat(md).includes(flat(doc))) problems.push(`design/DESIGN.md no longer says "${doc}"`);
  else if (!flat(code[where]).includes(flat(snippet)))
    problems.push(`design/DESIGN.md says "${doc}", but ${where} does not contain "${snippet}"`);
};

claim('clamp(3.4rem, 8.6vw, 10.5rem)', 'clamp(3.4rem,8.6vw,10.5rem)', 'home');
claim('clamp(2.8rem, 7vw, 6.5rem)', 'clamp(2.8rem,7vw,6.5rem)', 'home');
claim('max-w-[87.5rem]', 'max-w-[87.5rem]', 'home');
claim('grid-cols-12', 'md:grid-cols-12', 'home');
claim('weight 540', 'font-weight: 540;', 'styles');
claim('tracking -0.045em', 'letter-spacing: -0.045em;', 'styles');
claim('leading 0.9', 'line-height: 0.9;', 'styles');
claim('cubic-bezier(0.16, 1, 0.3, 1)', 'cubic-bezier(0.16, 1, 0.3, 1)', 'styles');
claim('cubic-bezier(0.23, 1, 0.32, 1)', '0.23, 1, 0.32, 1', 'ease');
claim('cubic-bezier(0.77, 0, 0.175, 1)', '0.77, 0, 0.175, 1', 'ease');
claim('lerp 0.1', 'lerp: 0.1', 'app');

// Structural promises that are not numbers.
if (!/rounded-full/.test(code.nav)) problems.push('the nav is no longer pills, which the shape rule requires');
if (!/useReducedMotion/.test(code.home + code.motion + code.jolly)) {
  problems.push('no component asks for reduced motion, but the document promises it is honoured');
}
// The load budget names the commands that produce its numbers, so a reader can re-measure.
for (const command of ['node tools/size.mjs', 'npm run check:a11y', 'npm run fonts', 'npm run check:route']) {
  if (!md.includes(command)) problems.push(`the load budget table no longer names ${command}`);
}

assert.deepEqual(problems, [], `design:\n  ${problems.join('\n  ')}`);
console.log('design ok (11 measurements and 3 structural promises in design/DESIGN.md match the code)');
