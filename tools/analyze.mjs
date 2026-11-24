// Run with `npm run analyze`. Builds once with rollup-plugin-visualizer and leaves a treemap plus the raw
// numbers, then names the five largest modules, so "the bundle is too big" is a module and a size.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

const run = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, ANALYZE: '1' },
});
if (run.status !== 0) process.exit(run.status ?? 1);

const html = 'reports/bundle/stats.html';
const json = 'reports/bundle/stats.json';
for (const file of [html, json]) {
  if (!existsSync(file)) {
    console.error(`no ${file} — is rollup-plugin-visualizer still wired into vite.config.js?`);
    process.exit(1);
  }
}

// raw-data is one tree: walk it to the leaves (metas have the module ids) and total the rendered bytes.
const raw = JSON.parse(readFileSync(json, 'utf8'));
const totals = new Map();
const walk = (node, path) => {
  const here = node.name ? [...path, node.name] : path;
  if (node.children?.length) node.children.forEach((child) => walk(child, here));
  else if (node.uid) {
    const key = here.filter((part) => !part.startsWith('assets/')).join('/');
    totals.set(key, (totals.get(key) ?? 0) + (raw.nodeParts[node.uid]?.renderedLength ?? 0));
  }
};
raw.tree.children.forEach((child) => walk(child, []));
const bySize = [...totals]
  .map(([name, bytes]) => ({ name, bytes }))
  .sort((a, b) => b.bytes - a.bytes)
  .slice(0, 5)
  .map(({ name, bytes }) => ({ name, bytes: Math.round(bytes / 1024) }));

console.log(
  `\n${html} ${(statSync(html).size / 1024).toFixed(0)} KB, ${json} ${(statSync(json).size / 1024).toFixed(0)} KB`,
);
for (const { name, bytes } of bySize) console.log(`  ${String(bytes).padStart(5)} KB  ${name}`);
