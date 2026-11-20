// Run with `npm run tokens` (the build runs it first). design/DESIGN.md is the single source for the
// site's colours and stops; this reads its tables and writes two files the code imports, so a colour
// that changes in the design document changes in the CSS and in the components together.
// `tools/tokens.check.mjs` fails the build if the generated pair is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import { PROJECTS } from '../src/data.js';

const md = readFileSync('design/DESIGN.md', 'utf8');

const table = (heading) => {
  const start = md.indexOf(`## ${heading}`);
  if (start < 0) throw new Error(`design/DESIGN.md has no "## ${heading}" section`);
  const body = md.slice(start + heading.length).split(/\n## /)[0];
  return body
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|\s*-/.test(line))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim().replace(/`/g, '')),
    )
    .filter((cells) => cells[0] !== 'Token' && cells[0] !== 'Project');
};

const section = table('Colour');
// The section holds two tables: the tokens (lower-case name, value, use) and the per-project pairs
// (project name, accent, tint). A lower-case first cell is a token.
const colours = section.filter(([name]) => /^[a-z]+$/.test(name));
const projectRows = section.filter(([name]) => !/^[a-z]+$/.test(name));
const hex = /^#[0-9a-f]{6}$/;
for (const [token, value] of colours) {
  if (!hex.test(value)) throw new Error(`design/DESIGN.md: token ${token} is "${value}", not a #rrggbb colour`);
}

// "Section stops: hero `#e3ecf2`, statement `#e0eee8`, …" — read them off the sentence, not a second table.
const stopsLine = md.match(/Section stops:\s*([\s\S]*?)Each work row/);
if (!stopsLine) throw new Error('design/DESIGN.md no longer has a "Section stops:" paragraph');
const stops = [...stopsLine[1].matchAll(/([a-z]+) `(#[0-9a-f]{6})`/g)].map(([, name, value]) => [name, value]);
if (stops.length < 5) throw new Error(`design/DESIGN.md: found ${stops.length} section stops, expected 5`);

// Matched to src/data.js by name, not by guessing a slug: the design document and the dataset have to
// agree about every project, and a rename in one of them fails here instead of shipping silently.
const key = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const projects = projectRows.map(([name, accent, tint]) => {
  if (!hex.test(accent) || !hex.test(tint)) throw new Error(`design/DESIGN.md: ${name} has a non-hex colour`);
  const project = PROJECTS.find((p) => key(p.name) === key(name));
  if (!project) throw new Error(`design/DESIGN.md lists ${name}, which is not in src/data.js`);
  if (project.color !== accent || project.tint !== tint) {
    throw new Error(
      `${project.name}: design/DESIGN.md says ${accent}/${tint}, src/data.js says ${project.color}/${project.tint}`,
    );
  }
  return [project.slug, accent, tint];
});
for (const project of PROJECTS) {
  if (!projects.some(([slug]) => slug === project.slug)) {
    throw new Error(`${project.name} is in src/data.js but missing from the design/DESIGN.md table`);
  }
}

const constName = (name) => name.replace(/-/g, '_').toUpperCase();
const js = `// Generated from design/DESIGN.md by tools/tokens.mjs. Do not edit: change the design document and run
// \`npm run tokens\` (the build does it), or the check fails.
${colours.map(([token, value]) => `export const ${constName(token)} = '${value}';`).join('\n')}

// Section stops for the scroll wash, in the order the page meets them.
export const STOPS = {
${stops.map(([name, value]) => `  ${name}: '${value}',`).join('\n')}
};

// Project accents and tints, by slug, as the design document lists them.
export const PROJECT_COLOURS = {
${projects.map(([slug, accent, tint]) => `  '${slug}': { accent: '${accent}', tint: '${tint}' },`).join('\n')}
};
`;

// Only the tokens the stylesheet itself references: the stops and the per-project pairs are values the
// components read from src/tokens.js, and a CSS variable nothing uses is dead output.
const css = `/* Generated from design/DESIGN.md by tools/tokens.mjs. Do not edit. */
@theme {
${colours.map(([token, value]) => `  --color-${token}: ${value};`).join('\n')}
}
`;

writeFileSync('src/tokens.js', js);
writeFileSync('src/tokens.css', css);
console.log(`tokens: ${colours.length} colours, ${stops.length} stops, ${projects.length} project pairs`);
