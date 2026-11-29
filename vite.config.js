import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { mkdirSync } from 'node:fs';
import { SITE_NAME, SITE_URL } from './tools/site.config.mjs';

// The origin is not in the HTML: `index.html` holds __SITE_URL__ / __SITE_NAME__ and this fills them in,
// so the one place a domain is written is tools/site.config.mjs. Project pages get the same treatment
// after the build, in tools/prerender.mjs.
function siteOrigin() {
  return {
    name: 'site-origin',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL).replaceAll('__SITE_NAME__', SITE_NAME),
  };
}

// The dev server keeps Vite's default host check. Disabling it (allowedHosts:
// 'all') lets a page on any domain reach 127.0.0.1 through DNS rebinding.
// `npm run analyze` writes reports/bundle/stats.html: which module owns the bytes, so the answer to "the
// bundle is too big" is a name and a number rather than a guess. Off unless asked, because it costs time.
const analyze = process.env.ANALYZE === '1';
if (analyze) mkdirSync('reports/bundle', { recursive: true });

export default defineConfig(({ isSsrBuild }) => ({
  // The prerenderer renders in Node, where motion's scroll hooks have no server snapshot; the SSR build
  // swaps in a stand-in that emits the same markup with nothing animated (src/lib/motion-static.jsx).
  resolve: isSsrBuild
    ? { alias: { 'motion/react': new URL('./src/lib/motion-static.jsx', import.meta.url).pathname } }
    : {},
  plugins: [
    react(),
    tailwindcss(),
    siteOrigin(),
    ...(analyze
      ? [
          visualizer({ filename: 'reports/bundle/stats.html', gzipSize: true, template: 'treemap' }),
          // the same numbers as data, so a script can name the largest modules without parsing HTML
          visualizer({ filename: 'reports/bundle/stats.json', template: 'raw-data' }),
        ]
      : []),
  ],
  // The SSR build externalises dependencies by default, and Node then loads drei's CJS entry,
  // which requires three.cjs; three.cjs requires the ES module build, and Node 22 aborts with
  // ERR_INTERNAL_ASSERTION when that module is still being imported by the SSR bundle. Bundling
  // the three family keeps the prerender graph on one module system.
  ssr: { noExternal: [/^three$/, /^@react-three\//, 'maath'] },
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        // Rolldown splits vendor code itself; `codeSplitting.groups` names the pieces. Vendor is declared
        // first so React and ReactDOM stay in the eager chunk, and three's family gets a file of its own
        // that is only fetched when the 3D layer renders. Before this the two shared one 1,030 KB chunk, so
        // every reader paid for three.js whether or not a canvas ever mounted, and lite mode saved 56 KB
        // instead of 900. `tools/lite.check.mjs` fails when that regresses.
        codeSplitting: {
          groups: [
            // Priority decides which group owns a module: React is pinned highest so the eager graph never
            // has to reach into the 3D chunk for it, and three's family sits above the catch-all vendor.
            { name: 'react', test: /node_modules[\/](react|react-dom|scheduler)[\/]/, priority: 20 },
            { name: 'three', test: /node_modules[\/](three|@react-three|animejs)/, priority: 10 },
            { name: 'vendor', test: /node_modules/, priority: 1 },
          ],
        },
      },
    },
  },
}));
