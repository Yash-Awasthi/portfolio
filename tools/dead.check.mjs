// Run with `node tools/dead.check.mjs` (inside `npm run check:unit`). A file nothing imports, or an
// export nothing references, is either dead or a sign the wiring broke — both worth knowing before a
// reader finds them. `src/three/*.check.mjs` count as users: they test the behaviour on purpose.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(jsx?|mjs)$/.test(path)) files.push(path.replaceAll('\\', '/'));
  }
};
walk('src');

const source = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]));
const uses = (name) => {
  // word-ish boundaries without regex escapes that a shell or a linter can mangle
  const pattern = new RegExp(`(^|[^A-Za-z0-9_$])${name}([^A-Za-z0-9_$]|$)`, 'g');
  let count = 0;
  for (const text of source.values()) count += [...text.matchAll(pattern)].length;
  return count;
};

const problems = [];

// 1. Every module is imported by something (or is an entry point / a check script).
// main.jsx boots the app; entry-server.jsx and motion-static.jsx are the SSR pair, named by the SSR build
// in vite.config.js and imported only by the generated .prerender/ bundle, so nothing in src/ names them.
const entry = new Set(['src/main.jsx', 'src/entry-server.jsx', 'src/lib/motion-static.jsx']);
for (const file of files) {
  if (entry.has(file) || file.endsWith('.check.mjs')) continue;
  const name = file
    .split('/')
    .pop()
    .replace(/\.[^.]+$/, '');
  // static import, dynamic import (the lazy routes) or a re-export
  const imported = [...source.entries()].some(
    ([other, text]) =>
      other !== file &&
      (new RegExp(`from '[^']*${name}(\\.[a-z]+)?'`).test(text) ||
        new RegExp(`import\\('[^']*${name}(\\.[a-z]+)?'`).test(text)),
  );
  if (!imported) problems.push(`${file} is not imported anywhere`);
}

// 2. Every export is used somewhere other than its own declaration. Generated files are exempt: a
// token can be used by the stylesheet alone (`muted` is a Tailwind class, never a JS constant).
const generated = new Set(['src/tokens.js']);
for (const [file, text] of source) {
  if (generated.has(file)) continue;
  for (const match of text.matchAll(/^export (?:async )?(?:const|function|class) ([A-Za-z0-9_$]+)/gm)) {
    if (uses(match[1]) <= 1) problems.push(`${file}: export ${match[1]} is never used`);
  }
}

assert.deepEqual(problems, [], `dead code:\n  ${problems.join('\n  ')}`);
console.log(`dead ok (${files.length} files, every module imported and every export used)`);
