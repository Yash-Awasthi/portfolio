// The work index filters by a small set of facets, not by the 59 raw labels in src/data.js. Each raw label
// belongs to exactly one facet, and the map is checked against the data at import: a stack added later
// without a facet fails the build instead of silently disappearing from every filter.
import { PROJECTS } from '../data.js';

export const FACETS = [
  { id: 'language', label: 'Language' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'data', label: 'Data / AI' },
  { id: 'infra', label: 'Infra' },
  { id: 'mobile', label: 'Mobile' },
];

const GROUPS = {
  language: [
    'TypeScript',
    'JavaScript',
    'Python',
    'Kotlin',
    'Kotlin / Compose',
    'C',
    'C++',
    'C++23',
    'Bash',
    'PowerShell',
    'SystemVerilog',
    'RISC-V ISA extension',
    'Go',
  ],
  frontend: [
    'React',
    'React Native',
    'Expo',
    'Astro',
    'Jetpack Compose',
    'WebCodecs',
    'three.js / VRM',
    'HTML5 Canvas',
  ],
  backend: [
    'Fastify',
    'FastAPI',
    'Python / FastAPI',
    'PostgreSQL',
    'Redis',
    'BullMQ',
    'Node.js',
    'node-pty',
    'MCP',
    'Drizzle ORM',
    'D1',
    'Room',
    'SSH',
    'Cloudflare Workers',
    'SQLite WAL',
    'SQLCipher',
    'SSE',
    'WebSockets',
    'PokéAPI',
    'OpenCode Plugin',
  ],
  data: [
    'pgvector + BM25',
    'Laya (ModernBERT-large)',
    'Gemma 3 1B (llama.cpp)',
    'trafilatura',
    'spaCy',
    'GDELT',
    'MediaPipe',
    'MediaPipe Hands',
    'Nasdaq ITCH 5.0',
    'Procedural Generation',
  ],
  infra: [
    'gVisor / Kata',
    'Docker',
    'Workers KV',
    'Web Crypto',
    'iroh (QUIC)',
    'NVENC H.264',
    'AVX2 SIMD',
    'Lock-free SPSC rings',
    'Verilator',
    'OpenSSL',
    'zstd / LZ4',
    'CMake',
    'ngrok',
    'Cloudflare Tunnel',
    'Cloudflare R2',
    'Cloudflare WARP',
    'HTTP/CONNECT Proxy',
    'GCC 15.2 (GIMPLE, RTL)',
    'Binutils 2.46',
    'Playwright',
    'Vitest',
    'node:test',
  ],
  mobile: ['Android', 'Health Connect', 'Nearby Connections', 'BLE', 'Wi-Fi Direct'],
};

export const RAW_LABELS = [...new Set(PROJECTS.flatMap((project) => project.stack))].sort();
export const LABEL_FACET = new Map();
for (const [facet, labels] of Object.entries(GROUPS)) {
  if (!FACETS.some((entry) => entry.id === facet)) throw new Error(`unknown facet "${facet}" in facets.js`);
  for (const label of labels) {
    if (LABEL_FACET.has(label)) throw new Error(`stack label "${label}" is mapped to two facets`);
    LABEL_FACET.set(label, facet);
  }
}
const unmapped = RAW_LABELS.filter((label) => !LABEL_FACET.has(label));
if (unmapped.length) throw new Error(`stack labels with no facet in src/lib/facets.js: ${unmapped.join(', ')}`);
const unknown = [...LABEL_FACET.keys()].filter((label) => !RAW_LABELS.includes(label));
if (unknown.length) throw new Error(`src/lib/facets.js maps labels no project uses: ${unknown.join(', ')}`);

export const SORTS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function facetOf(label) {
  return LABEL_FACET.get(label);
}

export function facetFrom(value) {
  return FACETS.some((entry) => entry.id === value) ? value : '';
}

export function filterByFacet(projects, facet) {
  if (!facet) return projects;
  return projects.filter((project) => project.stack.some((label) => facetOf(label) === facet));
}

export function sortByYear(projects, sort) {
  const direction = sort === 'oldest' ? 1 : -1;
  return [...projects].sort((a, b) => {
    const years = Number(a.year) - Number(b.year);
    if (years) return years * direction;
    return a.name.localeCompare(b.name);
  });
}
