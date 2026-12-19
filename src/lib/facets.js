// The work index filters by what a project is, not by its stack. Each project lists its categories in
// `tags` in src/data.js, and the list is checked at import: an unknown tag fails the build instead of
// silently dropping a project from every filter. The index keeps the order of PROJECTS, which is curated.
import { PROJECTS } from '../data.js';

export const FACETS = [
  { id: 'ai', label: 'AI' },
  { id: 'finance', label: 'Finance' },
  { id: 'mobile', label: 'Mobile apps' },
  { id: 'web', label: 'Web apps' },
  { id: 'low-level', label: 'C / low level' },
  { id: 'systems', label: 'Systems' },
  { id: 'tools', label: 'External tools' },
  { id: 'game', label: 'Game' },
];

const IDS = new Set(FACETS.map((entry) => entry.id));
for (const project of PROJECTS) {
  if (!project.tags?.length) throw new Error(`project "${project.slug}" has no tags in src/data.js`);
  const bad = project.tags.filter((tag) => !IDS.has(tag));
  if (bad.length) throw new Error(`project "${project.slug}" has unknown tags: ${bad.join(', ')}`);
}

export function facetFrom(value) {
  return IDS.has(value) ? value : '';
}

export function filterByFacet(projects, facet) {
  if (!facet) return projects;
  return projects.filter((project) => project.tags.includes(facet));
}

export function facetLabel(id) {
  return FACETS.find((entry) => entry.id === id)?.label ?? id;
}
