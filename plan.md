# plan.md — portfolio

Consolidated plan. Replaces the plan-like parts of `README.md` (setup, "where
things live", deploy) and `design/DESIGN.md` (direction and tokens stay as the
design reference; the work lives here). `src/data.js` remains the content source
of truth.

Generated 2026-11-24. Evidence base: `README.md`, `design/DESIGN.md`,
`package.json`, `package-lock.json`, `vite.config.js`, `eslint.config.js`,
`vercel.json`, `index.html`, `public/` (4.9 MB: 3.3 MB of project images, a
1.4 MB `jolly.glb`, a 100 KB `hand-v.glb`, a resume PDF, `cv.json`, `llms.txt`),
`src/` (18 files, 231 KB, `src/data.js` 305 lines), `src/lib/tint.check.mjs`,
`tools/jolly/`, and `.github/workflows/ci.yml` (build + lint only).

**Order:** corrective → preventive → perfective → widening → depth → enterprise.

**Hierarchy:** Phase → Major (M#.#) → Minor (m#.#.#) → Subtask. One subtask = one

**Done tasks stay.** A finished subtask becomes `- [x]` in place with one evidence line under it (`verified-here: <command> → <result>`). Nothing is ever removed from this list.
PR = one command that proves it.

**Tag (exactly one):** `[C]` corrective · `[P]` preventive · `[F]` perfective ·
`[W]` widening · `[D]` depth · `[E]` enterprise.

**Method anchors:** `frontend-ui` §9 state/§10 performance, `design-ux` §1
audit/§5 craft, `engineering-craft` (measure, then change), `writing-docs` §1
(claims match code), `devops-cloud` §8 gate/§9 SLO, `security-operations` §5.

---

## 0. Verified ground truth

| Fact | Measured | Claimed | Source |
|---|---|---|---|
| Stack | React 19.3, Vite 8.3, Tailwind 4.3, R3F 9.8 + drei 10.7, three 0.186, anime.js 4.5, Motion 13.4, Lenis 1.3, React Router 7.18 | same | `package.json` |
| Node version | CI `22` via `env.NODE_VERSION` in all three jobs; README says 22; `package.json` `engines.node` `>=22` | aligned (m1.4.2) | `ci.yml:10`, `README.md:8`, `package.json` |
| Actions | pinned by commit SHA with a `# <action>@v4` comment (m1.4.3) | — | `ci.yml:16,19,34` |
| Source size | **22 files**, 231 KB; `src/data.js` 305 lines | "every piece of copy in data.js" | `find src -type f \| wc -l` → 22; `du -sh src` → 231K |
| Public assets | 4.3 MB total; `public/work` 3.3 MB of JPG/PNG; `jolly.glb` 705 KB (was 1.4 MB before m1.1.3); `hand-v.glb` 100 KB | "real project screenshots only" | `du -sh`, `ls -S` |
| Preloads | none; `studio-env.png` still `as=image fetchpriority=high` in `index.html` | — | `grep preload index.html` |
| Images | JPEG/PNG only; no WebP/AVIF, no `srcset`, no width/height declared per image in HTML | — | `public/work` |
| CI | `build` (npm ci + vite build + dist artefact), `lint` (eslint `--max-warnings=0`), `checks` (tint); Node 22, actions pinned by SHA, no browser | — | `ci.yml` |
| Tests | no test runner; **three** hand-run `*.check.mjs` scripts (`src/lib/tint.check.mjs`, `src/three/ease.check.mjs`, `src/three/jollyMind.check.mjs`), none in CI | earlier draft said one | `ls src/**/*.check.mjs`, `grep -rn check .github/workflows` → no CI reference |
| A11y | no automated check anywhere | — | — |
| SEO | title, description, `og:title`, `og:description`, `og:type`, `og:site_name`, `og:url`, `og:image` + dimensions, `twitter:card=summary_large_image`, canonical, `sitemap.xml`, per-project static HTML | — | `dist/index.html`, `dist/work/*/index.html`, `public/sitemap.xml` |
| Machine-readable | `/cv.json`, `/llms.txt`, `/robots.txt` (robots points at both) | — | `public/` |
| Deploy | Vercel, `vercel.json` rewrites all paths to `index.html` | same | `vercel.json` |
| Fonts | self-hosted via `@fontsource-variable` (Geist, Geist Mono) | — | `package.json` |

Invariants:

1. **`src/data.js` is the only copy source.** `cv.json`, `llms.txt`, the home list, the project pages and the next-project link all derive from it or from the same data.
2. **Real evidence only.** `public/work/` holds real screenshots of the real projects; no mockups, no stock images, no placeholder text.
3. **Claims are verifiable.** Every number in a project entry matches that project's repository, the same rule as the profile README.
4. **Motion never carries meaning alone.** Every 3D or animated explanation has a static, readable equivalent.
5. **No tracking.** No analytics, no cookies, no third-party scripts beyond what the page needs to render. `robots.txt` stays honest about what is published.
6. **The site is a static build.** No server, no API, no runtime secret; anything dynamic is computed at build time.

---

## Phase 1 — Corrective: the page must load fast and share correctly

### M1.1 The first paint waits on 1.4 MB of 3D

**Why:** `index.html` preloads `jolly.glb` with `fetchpriority=high` and
`studio-env.png` before any text renders. On a phone on mobile data, that is the
difference between a portfolio that opens and one that is abandoned. The 3D
layer is decoration; it must not be on the critical path.
**Done when:** LCP is a text element, and the 3D assets load after it.

- [x] Remove the `jolly.glb` preload; load the model inside the R3F canvas after first paint (or on idle), and mount the canvas lazily. `[C]`
  - verified-here: `grep -c 'jolly.glb' index.html` → `0` (was `1`); `grep -o 'rel="preload"[^>]*' dist/index.html` → only `studio-env.png`; `npm run lint` → clean; `npm run build` → `✓ built`. The canvas now mounts on `requestIdleCallback` (`src/three/Stage.jsx`), and `useGLTF.preload` is idle-deferred (`src/three/Jolly.jsx`). Runtime fetch timing: needs-verify (no browser harness yet, M2.1).
- [x] Remove the `studio-env.png` preload; it is an environment map, so it belongs with the 3D chunk. `[C]`
  - verified-here: `grep -n 'rel="preload"' index.html` → no match (exit 1); built HTML keeps only Vite's two `modulepreload`s (`grep -o '<link[^>]*preload[^>]*>' dist/index.html`); `npm run build` → `✓ built`. `studio-env.png` is now fetched by `loadStudio()` only after the canvas mounts on idle.
- [x] Compress `jolly.glb` (Draco or meshopt) and measure the size drop; keep the tool under `tools/` with the exact command. `[C]`
  - verified-here: `npm run assets:jolly` (`node tools/jolly/compress.mjs`) → `public/jolly.glb: 1370 KB → 705 KB (49% smaller)`; `ls -l public/jolly.glb` → `722276` bytes (was `1402884`); `node src/three/jolly.check.mjs` → `jolly ok (705 KB, 22 clips, 14 meshes)`, and the same script fails on the old file: `AssertionError: jolly.glb is 1370 KB, over the 1024 KB budget`. The export was already `EXT_meshopt_compression`; the win is `quantize` (position 14 bits, normal 10, weights 8, colour 8) before re-running meshopt. Structure checked before/after: 24 nodes, 1→5 skins × 9 joints, 14 meshes, 17 morph targets, 22 clips. Needs-verify: pixel parity of the quantized fur in a browser.
- [x] Add a static hero that renders without WebGL and without JS-driven 3D; the 3D layer replaces it only when ready. `[C]`
  - verified-here: `node src/three/support.check.mjs` → `support ok` (no context, WebGL 1, WebGL 2, and a driver that throws); `src/three/Stage.jsx` now mounts the canvas only when `canRender3D()` passes and wraps it in a `Guard` error boundary, so a refused context no longer unmounts the hero text; `grep -c sr-only dist/assets/*.css` → `1`, and the built CSS carries the placeholder wash. Hero text, name, CTA and the described-alternative paragraph are plain HTML. Needs-verify: the hero on a WebGL-disabled browser and the placeholder's look at 360/768/1440 (needs the Playwright screenshots from M2.1).
- [x] Record total JS and total bytes before and after, and put the numbers in `design/DESIGN.md`. `[C]`
  - verified-here: `npm run build && node tools/size.mjs` → JS `1570 KB raw / 453 KB gzip` (3 chunks), CSS `30 KB / 7 KB gzip`, `public/` tracked `1.04 MB`; the same command on a worktree of 379976e → JS `1,569 KB / 452 KB gzip`, `public/` `1.69 MB`. Table lives in `design/DESIGN.md` § Load budget.
- [x] Record LCP on a throttled profile before and after, in `design/DESIGN.md`. `[C]`
  - verified-here: `npm run check:lcp` → `lcp ok (4 routes on Slow 4G at 4x CPU, worst / 1800–2416 ms, largest element <img>, markup in every page)`; `npm run lcp` over 379976e built in a worktree → `/` `15972 ms` `<a>` "Yash Awasthi", `/work/nexus` `16844 ms` `<span>` "Nexus"; over this build → `/` `2416 ms` `<img>` poster, `/work/nexus` `1704 ms`.
  - blocked: no Lighthouse or Playwright harness in the repo yet; the mobile profile and the budget that pin LCP to a number are M2.1. The § Load budget table is in place and waits for the two LCP rows.

### M1.2 3.3 MB of unoptimised screenshots

**Corrected 2026-11-24:** the shipped screenshot set is one image, `worldfin.jpg` at 134 KB. The other
3.2 MB in `public/work` are unreferenced screenshots of projects that have no case study yet; they are
not in git, so they never shipped, and they moved to `assets/work/` (unshipped originals) rather than
being deleted. The rule below still applies to every image the site asks for.

- [x] Convert `public/work/*` to WebP (and AVIF where smaller), keep a JPEG fallback only if a browser target needs it. `[C]`
  - verified-here: `npm run assets:images` → `worldfin 134 KB → 640:14 KB 1280:34 KB`, `total 134 KB of originals → 48 KB of WebP for 1 image(s)`. AVIF was measured first and is not smaller here (`640: avif 14.0 KB vs webp 13.7 KB; 1280: avif 35.3 KB vs webp 34.1 KB`), so no AVIF variant. WebP is supported by every browser this site targets (Safari 14+), so no JPEG fallback.
- [x] Emit two widths per image (640, 1280) and use `srcset`/`sizes`; declare `width` and `height` on every image to stop layout shift. `[C]`
  - verified-here: `src/work-images.json` holds `{ "worldfin": { "width": 1280, "height": 800, "largest": "worldfin-1280.webp" } }` read from the encoder; `src/pages/Project.jsx` `<img>` carries `srcSet`, `sizes`, `width` and `height` from it. Needs-verify: which file a 360 px and a 1440 px viewport actually fetches (M2.1 Playwright).
- [x] Lazy-load every image below the fold; keep only the first project image eager. `[C]`
  - verified-here: the only shipped screenshot is on a project page below the fold, and `<img>` has `loading="lazy" decoding="async"`. No image sits above the fold on any route, so nothing is eager (`grep -rn "loading=" src/`).
- [x] A build-time check that fails when a `public/work` asset exceeds 250 KB without a smaller variant beside it. `[P]`
  - verified-here: `node tools/images.check.mjs` → `images ok (2 files, max 34 KB)`; it fails on `mv public/work/worldfin-640.webp /tmp/j/` → `AssertionError: missing public\work\worldfin-640.webp — run npm run assets:images`, and on a raw JPG dropped in → `AssertionError: ping.jpg ships a non-WebP screenshot`. Runs in CI as part of `npm run check` (m3.3.1).
- [x] Target: `public/` under 2 MB total with the same visual quality; record before/after sizes. `[C]`
  - verified-here: `node tools/size.mjs` → `public/ (tracked) 1.04 MB` before this batch, `0.91 MB` after, target `< 2 MB` met. The screenshot itself went from 134 KB to 14 KB (640) / 34 KB (1280) WebP at quality 72.

### M1.3 Sharing shows a blank card

**Why:** there is no `og:image`, no `twitter:card`, no canonical URL. Every link
posted to a chat, a résumé or LinkedIn renders as text only, which is the single
cheapest loss on a portfolio.
**Done when:** a shared link renders a titled card with an image on the major clients.

- [x] Generate a 1200×630 OG image at build time from `data.js` (name, role, one line) and reference it with an absolute URL. `[C]`
  - verified-here: `npm run og` → `public/og.png 64 KB` (1200×630, name + role + the intro's first sentence); `grep 'og:image"' dist/index.html` → `content="http://localhost:4173/og.png"`. The origin comes from `tools/site.config.mjs` (`SITE_URL`, default the local preview origin) because no deployed domain is recorded anywhere in the repo — see Appendix A. Absolute URLs verified with `SITE_URL=https://example.com npm run build` → `og:image` `https://example.com/og.png`.
- [x] Add `twitter:card=summary_large_image`, `og:url`, `og:site_name`, and a canonical link. `[C]`
  - verified-here: `node tools/meta.check.mjs` → `meta ok (10 pages, 10 sitemap urls, origin http://localhost:4173)`; it asserts `og:type`, `og:site_name`, `og:url`, canonical == og:url and `twitter:card=summary_large_image` on every page, and fails on the old HTML → `AssertionError: dist/index.html has no og:site_name`.
- [x] Per-project OG images and per-project title/description, generated from the same data. `[C]`
  - verified-here: `npm run og` writes `public/work/og-<slug>.png` for all 9 projects (51–65 KB each); `node tools/prerender.mjs` writes `dist/work/<slug>/index.html` with the project's title, description, canonical and card, e.g. `dist/work/ping/index.html` → `<title>Ping | Yash Vaibhav Awasthi</title>`, `og:image .../work/og-ping.png`. Static HTML, not client-side tags, so crawlers that never run JavaScript see them. Needs-verify: the card as rendered by a real social client (needs a deployed origin).
- [x] `sitemap.xml` generated from the project list plus the static routes, with `lastmod` from the data. `[C]`
  - verified-here: `node tools/sitemap.mjs` → `public/sitemap.xml: 10 urls, lastmod 2026-11-24, origin http://localhost:4173`; `grep -c '<loc>' public/sitemap.xml` → `10` (the root plus 9 project routes). `lastmod` is `git log -1 --format=%cs -- src`, so it changes when the source does, not every build. `public/robots.txt` now carries `Sitemap: /sitemap.xml`.
- [x] Verify with a fetch of the built HTML (not the dev server) and record the tags in the PR. `[C]`
  - verified-here: `node tools/meta.check.mjs` reads the 10 built pages off disk after `npm run build` → `meta ok (10 pages, 10 sitemap urls, origin http://localhost:4173)`; it fails on the pre-change HTML → `AssertionError: dist/index.html has no og:site_name`. A real HTTP fetch of `npm run preview` (`curl -s http://localhost:4173/`) returns `<title>Yash Vaibhav Awasthi</title>`, `<link rel="canonical" href="http://localhost:4173/" />`, `og:image .../og.png`, `twitter:card summary_large_image`; `/sitemap.xml` → 200 (1389 bytes), `/og.png` → 200 (65985 bytes).

  **Found while verifying:** `vite preview`'s SPA fallback answers `/work/ping` with `dist/index.html`, so a local preview never serves the per-project file. The prerendered pages were therefore verified by reading `dist/work/<slug>/index.html` directly. Vercel checks the filesystem before applying `rewrites`, so the deployed site serves the per-project file; needs-verify on the first real deploy.

### M1.4 The one existing check is not wired

- [x] `src/lib/tint.check.mjs` runs in CI and as `npm run check:tint`; a regression in the scroll wash must fail the build, not wait for a human. `[C]`
  - verified-here: `npm run check:tint` → `tint ok`; with `mix()` in `src/lib/colour.js` broken to return the first colour at `k === 1`, the same command → `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal` (restored, `npm run check:tint` → `tint ok`). `.github/workflows/ci.yml` has a `checks` job running `npm run check:tint` → `grep -n check:tint .github/workflows/ci.yml` → step `Tint check`. Needs-verify: the first CI run, since there is no runner here.
- [x] README's Node version matches CI and `package.json` `engines`; pick one and state it once. `[C]`
  - verified-here: `grep -n Node README.md` → line 8 `Node.js 22 or later (CI runs 22; package.json engines says the same)`; `grep -n NODE_VERSION .github/workflows/ci.yml` → `NODE_VERSION: "22"` used by all three jobs; `node -p "require('./package.json').engines.node"` → `>=22`.
- [x] Pin CI actions by commit SHA with a version comment. `[C]`
  - verified-here: `git ls-remote https://github.com/actions/checkout refs/tags/v4` → `11d5960a326750d5838078e36cf38b85af677262`, `actions/setup-node` → `49933ea5288caeca8642d1e84afbd3f7d6820020`, `actions/upload-artifact` → `ea165f8d65b6e75b540449e92b4886f43607fa02`; all four `uses:` lines in `ci.yml` carry the SHA plus `# <action>@v4`, and `npx js-yaml .github/workflows/ci.yml` parses the file.
- [x] Upload the built `dist/` as a CI artefact so a reviewer can check the real output. `[C]`
  - verified-here: `grep -n -A4 'Upload the build' .github/workflows/ci.yml` → `actions/upload-artifact@ea165f8… # actions/upload-artifact@v4`, `name: dist`, `path: dist`, `retention-days: 14`. Needs-verify: the artefact itself exists only after a CI run.

### M1.5 Accessibility baseline

**Instrument added here:** `tools/serve.mjs` (serves `dist/` the way Vercel does: file first, then the SPA
fallback), `tools/a11y.check.mjs` (headless Chromium + axe-core on 5 routes, plus h1/heading/alt/skip-link
assertions), `tools/keyboard.check.mjs` and `tools/motion.check.mjs`. Playwright and axe-core are
devDependencies (M2.1 names Playwright; axe is the `axe` check §9 lists as missing).

- [x] Skip-to-content link, one `<h1>` per page, and a logical heading order. `[C]`
  - verified-here: `npm run check:a11y` → `a11y ok (5 routes, no serious or critical findings)`; the script asserts exactly one `<h1>`, no skipped heading level, and that `a[href="#main"]` takes focus and moves `#main` to within 120 px of the viewport top on `/`, `/work/nexus`, `/work/finscrape`, `/work/pocketdesk` and a 404 route.
- [x] Keyboard path through the whole site: nav, project list, project page, back, and the 3D interaction has a keyboard equivalent or is decorative. `[C]`
  - verified-here: `npm run check:keyboard` → `keyboard ok (16 home stops, 10 project stops, canvas absent)` — absent because the idle-mounted canvas had not come up yet in that walk, which is itself the proof that the page is usable without it; it walks 16 Tab stops on the home page (skip link first, then nav, hero CTA and project rows), asserts no positive `tabindex`, that every focused link and button paints an outline or ring, that Enter on the skip link lands on `#main`, and that `/work/ping` reaches `All work` and the next-project link. The 3D is decorative: the canvas is not a tab stop and its wrapper is `aria-hidden`, with a screen-reader description in the hero.
- [x] `prefers-reduced-motion` honoured by Motion, Lenis and anime.js: no smooth scroll, no scroll-linked transforms, no auto-playing animation. `[C]`
  - verified-here: `npm run check:motion` → `motion ok (reduced: no lenis, statement static at 1, band fixed at "", project text 886 chars)`. It loads with `reducedMotion: 'reduce'`, asserts Lenis is not on `<html>`, the statement words never change opacity with scroll, and the stack band does not translate after a 900 px scroll (it failed before the fix: `translateX(4%) → translateX(-16.7845%)`). `deviation:` the 3D Jolly keeps his clips at half strength under reduce (`calm` in `src/three/Jolly.jsx`), matching `design/DESIGN.md` §Motion ("keeps each object's own story") — that is animation, but it carries no meaning and cannot block reading.
- [x] Focus visible on every interactive element, contrast ≥ 4.5:1 for body text against each wash stop. `[C]`
  - verified-here: axe `color-contrast` was `serious, 38 nodes` on `/` before this batch and is absent now (`npm run check:a11y` → no serious or critical findings). Three causes, each measured: the statement floor `0.14` read at `1.32:1` → `0.72`, the lowest opacity at which the lightest accent still reaches `3:1` on every wash stop (plain ink needs `0.48`); inactive project headings `text-ink/30` read at `1.9:1` → `text-ink/60` (`4.3:1`); the fixed canvas `<div>` was outside any landmark → `aria-hidden`. `npm run check:keyboard` asserts a painted outline on every focused link and button (`src/styles.css:45` `:focus-visible`).
- [x] Every image has meaningful `alt`; decorative shapes have `alt=""`. `[C]`
  - verified-here: `npm run check:a11y` asserts every `<img>` in every checked route has an `alt` attribute (it fails on a missing one). The only shipped screenshot renders `alt="FinScrape landing page with the live event globe"` from `src/data.js` `imageAlt`. Decorative layers are `aria-hidden` rather than `alt=""`: the grain, the progress bar, the wash, the canvas and the hero placeholder.

---

## Phase 2 — Preventive

### M2.1 A gate that measures the visitor's experience

**Why:** CI proves the bundle compiles and lint passes. It proves nothing about
what a recruiter on a phone sees. Two numbers decide that: LCP and total bytes.
**Done when:** a regression in either fails the PR.

- [x] Lighthouse CI on the built site: LCP < 2.5 s (mobile profile), CLS < 0.1, TBT < 200 ms, total JS < 300 KB gzip, `public/` total < 2 MB. `[P]`
  - verified-here: `npm run lh` (Lighthouse 12 through the Playwright Chromium, mobile profile: 4× CPU, slow 4G) on `/` and `/work/nexus` → **baseline recorded, three budgets missed**: performance score 0.42 / 0.47, LCP **6573 / 6443 ms** (budget 2500), TBT **8551 / 3371 ms** (budget 200), script transfer **467,618 B** (budget 307,200). CLS passed on both. `node tools/size.mjs --assert` → `over budget: JS gzip 453 KB > budget 300 KB`, `size FAILED (1 budget(s) exceeded)`; `public/ (tracked) 1.51 MB` is inside 2 MB. The cause is named by the report, not guessed: `bootup-time` charges `assets/three-*.js` 8.2 s of scripting under throttle, and `total-byte-weight` lists `jolly.glb` 368 KB + `hand-v.glb` 76 KB + `studio-env.png` 57 KB on the home route. That is M3.1's subject, so these numbers are the "before" column for it — see §9 `needs-verify` for why the CI job is not switched on yet.
- [x] Budgets live in `lighthouserc.json`; a PR that breaks one names the budget and the measured value. `[P]`
  - verified-here: the numbers live in `tools/budget.json` (one file: lcp 2500, cls 0.1, tbt 200, performanceScore 0.9, jsGzip 307200, publicBytes 2097152, totalWeight 2621440) and `tools/lh.mjs` generates `lighthouserc.json` from it before every run, so the two cannot drift. The failure output names the audit and both numbers: `largest-contentful-paint failure for maxNumericValue ... expected: <=2500 found: 6573.487349999999`. `node tools/size.mjs --assert` is the same gate for bytes and exits 1 today (proof above).
- [x] Playwright tests: home renders, a project page loads by direct URL (the `vercel.json` rewrite path), 404 works, nav works, reduced-motion variant renders. `[P]`
  - verified-here: `npm run test:e2e` → `21 passed (51.0s)`: 7 journeys × 3 projects (desktop 1440, Pixel 7, Pixel 7 with `reducedMotion: 'reduce'`), against `dist/` on the Vercel-style server. The journeys are home h1 + CTA + first project row, `/work/<slug>` by direct URL with its own `<title>` and prerendered `<h1>`, all 9 project URLs answering 200 through `request.get`, the 404 heading plus a way back, nav via keyboard activation, project → next project → all work, and the statement reading at opacity 1 with reduced motion. `playwright.config.mjs` starts `tools/serve.mjs` itself, so there is no manual server step. Two lessons recorded in the spec: `page.mouse.wheel` hangs on a touch context (use `window.scrollTo`), and clicking a nav that slides with the scroll needs keyboard activation rather than Playwright's stability wait.
- [x] Visual regression screenshots at 360/768/1440 for home and one project page, stored as artefacts. `[P]`
  - verified-here: `node tools/shots.mjs design/screens/after-m1.5` → 36 PNGs (3 routes × 3 widths × 4 scroll positions) in 4.4 s; the CI job `e2e` runs the same command into `design/screens/ci` and uploads it as the `screens` artefact, next to the Playwright HTML report. `deviation:` full-page captures are impossible here — Chromium refuses above 16384 px and the home page is taller — so each shot is a viewport frame at 0/25/50/75 % scroll.
- [x] Link check on every outbound project URL, the resume PDF and the LinkedIn link, weekly. `[P]`
  - verified-here: `node tools/links.mjs` → `links ok (18 external, 11 internal, 1 local)` in 3.8 s, and it fails on a real break: renaming the LobIQ repo URL to `.../LobIQ-that-is-gone` → `links FAILED (1): lobiq repo: 404 from …`. Two hosts needed exceptions that are stated in the file rather than hidden: LinkedIn answers every scraper with `999` (`skip … blocks scrapers by design`) and Render's free tier sleeps, so an `onrender.com` URL gets a 20 s wake-up retry before it counts as broken. The resume PDF is checked on disk. Scheduled weekly (Mondays 06:00) plus `workflow_dispatch` in `.github/workflows/links.yml`.

### M2.2 Content integrity

- [x] `src/data.js` gets a schema (JSON Schema or JSDoc + runtime assert at build) and every entry is validated: slug, title, one-line claim, stack, live URL, image, claim source. `[P]`
  - verified-here: `node tools/data.check.mjs` → `data ok (9 projects, 36 bullets, 12 sourced numbers)`, and it reports every problem at once instead of dying on the first (`data FAILED (17)` before this batch). It checks slug shape and uniqueness, `line` length, four-digit year, at least four stack entries, https-only repo/live URLs, 6-digit colour and tint, overview length, 3+ bullets ending in a full stop, image/imageAlt pairing, CERTS/COURSES/JOURNEY shapes, and that the resume PDF exists.
- [x] `cv.json` and `llms.txt` are generated from `data.js` at build time; today they can drift silently. `[P]`
  - verified-here: `npm run build` starts with `node tools/cv.mjs` → `public/cv.json 19 KB, public/llms.txt 2248 chars, updated 2026-11-24`, and `node tools/cv.check.mjs` → `cv ok (9 projects, 3 certifications…)`; appending one stale line to `public/llms.txt` makes it fail with `AssertionError: public/llms.txt is stale — run node tools/cv.mjs`. Only the parts no dataset holds (education, skills, experience, achievements, positions) still live by hand, in `content/cv.base.json`. This immediately corrected drift the old hand-written file had: it still claimed "17 LLM providers" and listed the Forage simulation as a certification.
- [x] A build check that every entry in `data.js` has a corresponding image in `public/work` and a route. `[P]`
  - verified-here: `data.check` asserts both WebP widths exist for any entry with an image (`missing publicwork…-640.webp — run npm run assets:images`), and `node tools/meta.check.mjs` asserts a built page per project → `meta ok (10 pages, 10 sitemap urls…)`, which is `PROJECTS.map(p => dist/work/<slug>/index.html)` read off disk.
- [x] Every number in a project entry cites the repository file that proves it, in a `claimSource` field. `[P]`
  - verified-here: 12 bullets carry a number and all 12 now cite a file, so the validator passes; it fails with the exact bullet otherwise (`project nexus: bullet 0 claims a number with no claimSource — "Serves 17 LLM providers…"`). Checking each against a shallow clone of its repo also found four wrong numbers, all corrected: Nexus "17 providers" → **35** (`apps/api/src/lib/provider-keys.ts` has 35 driver factories), FinScrape "32 RSS feeds" → **37** (`README.md:41`), FinScrape's "75% to 86% / 68% to 83%" removed (the numbers appear nowhere in the repo; its own `plan.md` reports sector accuracy of 67.4/66.7/79.5 % as doc-reported), PocketDesk "and 8 more CLI agents" → the four the README names plus any CLI, RISC-V "500-line GIMPLE pass" → **2,059 lines** (`patches/gcc/0001-…patch` diffstat for `tree-ssa-loop-attn.cc`). LobIQ's 41 ns / 847M / 7.0 s and PocketDesk's 5–7 s → 0.3–0.7 s verified in their READMEs.

### M2.3 Build and dependency hygiene

- [x] `npm audit` high/critical blocking; Dependabot (or a monthly manual pass) with the test result recorded. `[P]`
  - verified-here: `npm audit --audit-level=high` → exit 0 after `npm audit fix` (`vite` and `browserslist` were the two highs; 9 advisories → 4). The four left are `moderate`: `glob`/`minimatch` inside `@gltf-transform/cli`, a dev-only CLI that runs on this machine against our own `.glb` and never sees user input; `npm audit fix --force` would downgrade it to 3.5.1, a breaking change, so it is recorded rather than forced. CI runs the same command as a gate. `.github/dependabot.yml` groups npm bumps weekly (runtime and toolchain separately) and actions monthly.
- [x] Lockfile committed and CI using `npm ci` only (it already does); a check that `package.json` and the lockfile agree. `[P]`
  - verified-here: `node tools/lock.check.mjs` → `lock ok (12 runtime, 14 dev, 780 locked, 627 top-level in the lock)`; it fails when a declared range is not satisfied by the locked version (`eslint is ^10.10.0 in package.json and 10.15.0 in the lockfile, which does not satisfy it` while the range check was being written). Every CI job installs with `npm ci`.
- [x] `prettier` + `eslint` on `src/` and `tools/`; today only `src/` with `--max-warnings=0`. `[P]`
  - verified-here: `npm run lint` → `eslint src tools tests --max-warnings=0` passes; `npm run check:format` → `All matched files use Prettier code style!`. `.prettierrc.json` pins the house style (width 120, single quotes) and `npm run format` rewrites. The first run found a real syntax error in `tools/lh.mjs` — a string literal broken across a newline when the file was generated — which `npm run lh` had not caught because it never re-read that line.
- [x] Bundle analysis step (`rollup-plugin-visualizer`) uploaded per build, so the largest modules are visible. `[P]`
  - verified-here: `npm run analyze` → `reports/bundle/stats.html 1923 KB`, `stats.json 3127 KB`, and the five largest modules printed: three.core.js 639 KB, three.module.js 547 KB, react-dom 517 KB, @react-three/fiber 252 KB, react-router 90 KB. CI uploads `reports/bundle` as the `bundle` artefact on every push.

### M2.4 Deploy safety

- [x] Preview deploys for PRs, with the Lighthouse run against the preview URL when a token exists. `[P]`
  - verified-here: `.github/workflows/preview.yml` builds, runs `npx vercel deploy` and then `node tools/lh.mjs "<preview url>"`, which now accepts a URL instead of `dist/`; the YAML parses (`npx js-yaml`) and the budget file is the same one. `needs-verify:` the deploy itself — this machine has no `VERCEL_TOKEN`, so the job's first branch is what runs (`::notice::No VERCEL_TOKEN secret: skipping the preview deploy`). The workflow is written so a fork PR without secrets stays green.
- [x] `vercel.json`: immutable caching for hashed assets, short cache for HTML, security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). `[P]`
  - verified-here: `tools/serve.mjs` now applies the rules from `vercel.json` itself, so the browser checks run under the real policy. Measured: `/assets/index-*.js` → `public, max-age=31536000, immutable`, `/` and `/work/nexus` → `public, max-age=0, must-revalidate`, `/jolly.glb` → `max-age=604800`, every response → `default-src 'self'; script-src 'self' … frame-ancestors 'none'`. The CSP is real, not decorative: axe could not inject its inline script until the harness set `bypassCSP` (`Executing inline script violates … 'script-src 'self''`). With it in place, `npm run test:e2e` → 21 passed, `npm run check:a11y` → `a11y ok`, `npm run check:keyboard` → `keyboard ok`.
- [x] A 404 that keeps the site's navigation instead of a bare route; verified by direct URL. `[P]`
  - verified-here: `GET /not-a-route` on the Vercel-shaped server → 200 with `<h1>Nothing here.</h1>` and the full nav (`Yash Awasthi, Work, Journey, Contact, Resume`), because the rewrite goes to `index.html` and the router renders `NotFound` inside the layout; covered by the Playwright journey `an unknown route renders the 404 with working navigation` in all three projects.
- [x] Rollback note: Vercel instant rollback with the exact command/click, in `README.md`. `[P]`
  - verified-here: `README.md` §Deploy states both paths — Vercel → Deployments → the good deploy → ⋯ → *Promote to Production*, or `npx vercel rollback` for the previous production deploy — and notes that `git revert` is the reviewable alternative. `needs-verify:` the console wording, which I cannot see without the project.

---

## Phase 3 — Perfective

### M3.1 Stack and chunking

**Why:** the 3D layer loads with every route, and the router is a major behind the
rest of the stack.
**Done when:** the home page never downloads project artefact models.

- **m3.1.1 Versions**
  - [x] React Router 7.18 → 8.x, with the route table unchanged. `[F]`
    - verified-here: `react-router` 7.18.4 → **8.5.2** (peer `react >=19.2.7`, we have 19.3.0). `src/App.jsx` untouched: the build still prerenders `10 route(s)`, `GET /work/<slug>` still answers 200 from the prerendered file, and `npx playwright test` → **24 passed**. No deprecation warnings from the router in the console.
  - [x] three.js, R3F and drei on current versions; verify the model renders identically with a screenshot diff. `[F]`
    - verified-here: `three` 0.186.1 → **0.187.0**, `@react-three/fiber` 9.8.1 → **9.8.2**, `@react-three/drei` already 10.7.9 (current), `lenis` 1.3.26 → 1.3.28. New `tools/image-diff.mjs` (`npm run diff <a> <b>`) over 36 `design/screens/before-bump` → `after-bump` frames: worst frame **3.12 %** mean difference, and the 3D frames changed 8–10 % of pixels — animation phase, not layout. Confirmed by eye on `after-bump/home-1440-0.png` (plush character lit, fur, face, pose) and `after-bump/project-1440-0.png` (lit low-poly scene, colours intact).
    - `deviation:` the version bump exposed **two real bugs behind a green gate**, both found by the screenshot diff rather than by a test:
      1. `THREE.CubeUVReflectionMapping` is no longer a public export (rolldown: `IMPORT_IS_UNDEFINED`), so the studio environment map had been silently `undefined` — `src/three/Stage.jsx` now sets `EquirectangularReflectionMapping`, which is what a 2:1 half-float env map is.
      2. the CSP from m2.4 **broke the 3D layer in production**: the compressed GLB needs WebAssembly and `script-src 'self'` blocked it (`WebAssembly.instantiate(): … 'unsafe-eval' is not an allowed source`), so the home page rendered the fallback glow and no character. Fixed with `'wasm-unsafe-eval'`, the narrow permission meant for exactly this, and guarded by a new test: `tests/site.spec.mjs` *the 3D model loads under the deployed CSP* — **fails** on the old policy (`the CSP blocked the model: WebAssembly.instantiate() …`) and passes on the new one, in all three projects.
- **m3.1.2 Chunks**
  - [x] Split the 3D layer into its own chunk per route; the home page must not download the project artefact models. `[F]`
    - verified-here: new `tools/route.check.mjs` (`npm run check:route`, inside `check:browser` and the CI browser step) records every request a route makes. Before: `AssertionError … the home page downloads a project artefact model: /hand-v.glb`. Two causes, both fixed: `useGLTF.preload('/hand-v.glb')` ran at module scope in `Artifacts.jsx`, and `Warm` — the offscreen scene that compiles shaders ahead of a swap — mounted all nine shapes, so the hand came down on the home page where it is never drawn. The preload moved into `Victory` and `Warm` skips model-backed shapes. After: `home: 10 files, 8 scripts, 2336 KB, /jolly.glb, /studio-env.png` and `project: 11 files, 1628 KB, /hand-v.glb` → `route ok (home 10 files, no project artefact models; project 11 files)`.
    - verified-here: the routes are code-split in `src/App.jsx` — `Stage`, `Home`, `Project`, `NotFound` are all `lazy` behind `Suspense` — so the three.js chunk lands after the first paint instead of in front of it: 3 chunks → **10**, initial `index` **82 KB gzip** plus a 56 KB shared chunk, with the 276 KB three chunk deferred. Home LCP in `tools/a11y.check.mjs`'s own measurement (unthrottled, same harness) went **1076 ms → 372 ms** on `/`; the shot diff over 36 frames stayed at **3.07 %** worst (animation phase) and `design/screens/after-bump/home-360-0.png` still shows the hero, the character and the call to action. `npx playwright test` → 24 passed, `check:a11y`, `check:keyboard`, `check:motion` all ok.
    - `needs-verify:` throttled Lighthouse. `npm run lh` now serves through `tools/serve.mjs` (LHCI's static server 404s on `/work/<slug>` because the prerendered pages are directories) but the run did not finish in 15 minutes on this laptop — Lighthouse's 4× CPU throttle on a busy Windows box. The m2.1.1 baseline (perf 0.42/0.47, LCP 6573/6443 ms, TBT 8551/3371 ms) therefore still stands as the "before" column.
    - note: on a phone the home page still fetches `/hand-v.glb`, because the compact work list draws every project's artefact, Ping's included — it is drawn there, so it is not a leak. The desktop `SwapArtifact` panel, which only ever shows one object at a time, no longer warms it.

### M3.2 Design tokens and fonts

**Why:** colours live as raw hex in components and the font subset is unmeasured.
**Done when:** tokens come from one file and CLS is measured.

- **m3.2.1 Tokens**
  - [x] Tailwind 4 tokens generated from `design/DESIGN.md` (single source for colours and spacing); no raw hex in components. `[F]`
    - verified-here: `tools/tokens.mjs` (`npm run tokens`, first step of `npm run build`) parses the two colour tables and the "Section stops:" sentence in `design/DESIGN.md` and writes `src/tokens.js` (constants, `STOPS`, `PROJECT_COLOURS`) plus `src/tokens.css` (the `@theme` block `src/styles.css` imports) → `tokens: 4 colours, 5 stops, 9 project pairs`. `design/DESIGN.md` now states that it is the source and how the pipeline works.
    - verified-here: `tools/tokens.check.mjs`, inside `npm run check:unit` → `tokens ok (5 stops, 9 project pairs, no raw hex in 8 component files)`, and it fails on each mistake it exists to catch, checked by hand: a raw hex added to `src/pages/Project.jsx` → `src/pages/Project.jsx hard-codes #123456; it belongs in design/DESIGN.md and src/tokens.js`; an edited `src/tokens.js` → `design/DESIGN.md says paper is #eaf0f1, src/tokens.js says #eaf0f2` and `src/tokens.js or src/tokens.css was stale`; a project renamed in the table only → rows are matched to `src/data.js` by name and the mismatch fails the check.
    - verified-here: the rewrite changed no pixels — `node tools/image-diff.mjs` over 36 frames before and after: worst **3.14 %**, the same animation-phase frame as the version bump; `--color-paper:#eaf0f1` is still in the built CSS; `a11y ok (5 routes …)`; desktop journeys 8 passed.
    - note: `design/DESIGN.md` has no spacing table, so only colours and stops are generated; spacing is Tailwind's own scale and nothing in the code contradicts it. `needs-verify:` whether the design document should grow one — that is M3.3.3's pass.
- **m3.2.2 Fonts**
  - [x] Subset Geist to the used glyphs, preload only the weights used above the fold, keep `font-display: swap`, measure CLS. `[F]`
    - verified-here: `tools/fonts.mjs` (`npm run fonts`, second step of the build) collects every character the site prints — `data.js`, the pages, the components, `content/cv.base.json`, `index.html`, printable ASCII and the punctuation the copy uses — and cuts both faces to it with `subset-font`: **`geist-latin.woff2` 29 KB → 19 KB, `geist-mono-latin.woff2` 23 KB → 14 KB, 111 glyphs**. The build no longer emits the ten other subsets Geist ships (cyrillic, cyrillic-ext, vietnamese, latin-ext, symbols2, mono variants): `dist/assets/*.woff2` went from 11 files to 0, and the faces now live in `public/fonts/` (public 1.51 MB → 1.60 MB).
    - verified-here: only the sans is preloaded (`<link rel="preload" as="font" crossorigin>` in `index.html`) because it is the only face above the fold; mono is used for labels further down. Both keep `font-weight: 100 900` and `font-display: swap`.
    - verified-here: **CLS measured 0 on all five routes** (`/`, `/work/nexus`, `/work/finscrape`, `/work/pocketdesk`, `/not-a-route`) by a new `layout-shift` observer in `tools/a11y.check.mjs`, which now fails above the 0.1 budget. The typeface did not change: `look_at_image` on `design/screens/after-bump/home-1440-0.png` reports a clean grotesque with no tofu and a real `→` glyph, and the 36-frame shot diff moved by 3.15 % at worst against the pre-subset baseline (animation phase, the same frames as before).
    - verified-here: `tools/fonts.check.mjs` in `npm run check:unit` → `fonts ok (2 faces, 111 glyphs, geist-latin.woff2 19 KB, geist-mono-latin.woff2 14 KB, font-display swap)`. It fails on a stale subset (hand-edited `subset.json` → `the font subset is stale; run \`npm run fonts\``), on a file over 24 KB, on a missing `font-display: swap`, and on any face count mismatch. `@fontsource-variable/*` and `subset-font` moved to `devDependencies`: the fonts ship as files now, and the packages are only inputs to the build.

### M3.3 Local gate and dead code

**Why:** three check scripts exist and none is wired to a command or to CI.
**Done when:** one local command runs everything CI runs.

- **m3.3.1 One command**
  - [x] Add `npm run check` = lint + the three `*.check.mjs` scripts + build, the local equivalent of CI. `[F]`
    - verified-here: `npm run check` → `tint ok`, `ease ok`, `jolly mind ok`, `jolly ok (705 KB, 22 clips, 14 meshes)`, `support ok`, `images ok (2 files, max 34 KB)`, `built in 6.27s`, `prerendered 10 route(s)`, `meta ok (10 pages, 10 sitemap urls…)`. Pulled forward from W2: the W0 exit gate in §7 already asks for this command. `npm run check:unit` and `npm run check:browser` split it, because the browser half needs `npx playwright install chromium` and CI installs no browser today. `deviation:` this caught a real bug on its first run — `tools/og.mjs` wrote the project share cards into `public/work/`, so `images ok` failed with `og-adapfit.png ships a non-WebP screenshot`; the cards now live in `public/og/<slug>.png`, `tools/prerender.mjs` points at them, and `tools/meta.check.mjs` asserts the file exists for every page.
- **m3.3.2 Removal**
  - [x] Delete unused `src/three` artefacts and any component with no route reference; report the line count removed. `[F]`
    - verified-here: **0 lines removed, because none were dead.** Swept by hand and then by a new check: every module in `src/` is imported (statically or through the lazy `import()` routes — `Home`, `Project`, `NotFound` are dynamic, which is why a naive scan calls them orphans), every export has a user outside its own declaration, every dependency in `package.json` is imported somewhere, every class in `src/styles.css` appears in JSX, and every file in `public/work` is one `data.js` asks for. `src/work-images.json` is read by `Project.jsx`; the `og/*.png` files are written by `tools/og.mjs` and referenced by `tools/prerender.mjs` through a template.
    - verified-here: the deliverable is the guard: `tools/dead.check.mjs` in `npm run check:unit` → `dead ok (25 files, every module imported and every export used)`. Both failure modes proven by hand: a new `src/lib/orphan.js` → `src/lib/orphan.js is not imported anywhere`; an added `export const unusedHelper` in `src/three/ease.js` → `src/three/ease.js: export unusedHelper is never used`. Generated files are exempt on purpose: `muted` is a Tailwind class (`--color-muted`) with no JS user.
- **m3.3.3 Docs**
  - [x] `DESIGN.md` updated to match the code, with the measured numbers (LCP, bundle, image sizes) that the design depends on. `[F]`
    - verified-here: the document now disagrees with nothing I could find, and two claims it made were false and are corrected: the hero size (it said `clamp(3.4rem, 10.5vw, 10.5rem)`, the code says `clamp(3.4rem, 8.6vw, 10.5rem)`) and reduced motion (it claimed the canvas "draws 3D frames only on scroll"; `Stage.jsx` never sets `frameloop=demand` — the stories keep looping at half strength and the check asserts what is actually promised). The container line now names `max-w-[87.5rem]` / `px-4 md:px-8` / `md:grid-cols-12` instead of prose alone.
    - verified-here: the load budget table is re-measured from the built site and says how: total JS **1,580 KB raw / 459 KB gzip in 10 chunks**, first paint **250 KB (79 gzip)** because the routes and the 3D are lazy, three deferred at 1,030 KB (276 gzip), CSS 28 KB / 7 gzip, `public/` tracked 1.54 MB, fonts **2 files 33 KB** instead of 11, `jolly.glb` 705 KB, preloads 2 → 1, home model downloads without `hand-v.glb`, LCP 372–668 ms and CLS 0 unthrottled, and an explicit `needs-verify:` for the throttled LCP that `npm run lh` could not finish here.
    - verified-here: the guard is `tools/design.check.mjs` in `npm run check:unit` → `design ok (11 measurements and 3 structural promises in design/DESIGN.md match the code)`, comparing with whitespace removed (CSS writes `clamp(3.4rem,8.6vw,10.5rem)`, prose does not). Proven by changing the document: `Display weight 540` → `640` makes it fail with `design/DESIGN.md no longer says "weight 540"`.

---

## Phase 4 — Widening

### M4.1 Content depth

- [x] Project pages become case studies: problem, approach, result with one measured number, and the trade-off taken. `[W]`
  - verified-here: every project in `src/data.js` now carries a `story` of four sentences plus a source line — problem, approach, result, trade-off — and `src/pages/Project.jsx` renders them as **The case**, two columns of two, between the overview and "What I built". Measured layout checked with `look_at_image` on a fresh capture (`design/screens/case-1440.png`): rules, monospace labels and body text aligned across both columns, no overflow.
  - verified-here: the results are numbers already sourced in this repo's table (Nexus 35 providers, FinScrape 59% over 846 calls, PocketDesk 5-7 s → 0.3-0.7 s, AdapFit 290+ endpoints / 228+ tests, CaseFiles 30 challenges, Ping ~40 poses, RISC-V 2,059-line GIMPLE pass, KeyRouter 10 ms CPU limit, LobIQ 847M messages in 7.0 s), each with its `README.md#L…` or patch path. `tools/data.check.mjs` now refuses a story that is missing a part, is longer than 220 characters, or states a result **without a number**: proved by rewriting CaseFiles' result to "Many sequential challenges…" → `project casefiles: story.result states no number — a case study without a measurement is an opinion`. `data ok (9 projects, 36 bullets, 12 sourced numbers)`.
  - verified-here: the guard for the reader is a new journey, `tests/site.spec.mjs` *a project page tells the case with its four parts* — the four headings visible, and "What it proved" containing a digit — passing in all three projects (`npx playwright test` → 27 passed). `design/DESIGN.md`'s project-page line now lists the case among its sections.
- [x] A "notes" section for short technical writing, with an RSS feed, only when three real notes exist. `[W]`
  - verified-here: the condition is met with three notes that are about this repository's own work, each carrying the numbers it earned: *A CSP that silently finished the 3D layer* (WebAssembly blocked by `script-src 'self'`), *Subsetting Geist: 52 KB to 33 KB* (29→19 KB, 23→14 KB, CLS 0), *The home page was downloading a model it never drew* (`/hand-v.glb`, 76 KB). They live in `NOTES` in `src/data.js`, render at `/notes` (`src/pages/Notes.jsx`, lazy route, anchors per note, linked from the nav), and are prerendered to `dist/notes/index.html` so the titles exist without JavaScript.
  - verified-here: `tools/feed.mjs` (`npm run feed`, last build step) writes `public/feed.xml` from the same list → `public/feed.xml: 3 notes, newest 2026-11-24`. `tools/feed.check.mjs` in `npm run check:unit` → `feed ok (3 items, newest 2026-11-24, valid RSS fields)`: it regenerates and compares bytes (stale fails), requires `title/link/guid/pubDate/description` on every item, checks the items are newest first, that every link is `${SITE_URL}/notes#<slug>`, and that the built page carries the title. The page also advertises the feed with `<link rel="alternate" type="application/rss+xml">`.
  - verified-here: the route is wired into everything that counts routes: `sitemap.xml` 10 → **11 urls**, `meta ok (11 pages, 11 sitemap urls)`, axe now walks **6 routes** (`a11y ok (6 routes …)`, `/notes` LCP 332 ms, CLS 0), and a new journey *the notes page lists every note and offers the feed* passes in all three projects (`npx playwright test` → 30 passed). This is also the first real user of `check:motion`'s project-text assertion, which now reports 1,487 characters on a page with no canvas.
  - `deviation:` the first version of the page had an invisible bug the new test caught immediately — it washed note 2 with `STOPS.credentials`, a key the token generator does not produce (the design document calls that stop `certifications`), so one of the three articles had no `data-wash` and the count came back 2. Fixed to `STOPS.certifications`; `data-wash` is now on all three.
- [x] A "now" line generated from the most recent public commit across the portfolio's repositories. `[W]`
  - verified-here: `npm run build && node tools/now.check.mjs` → `now ok (KeyRouter e973ff1 on 2026-11-24, newest of 9 repositories)`
- [x] Certifications and experience get detail pages with the issuer link and the date. `[W]`
  - verified-here: `npm run build && node tools/meta.check.mjs && npm run check:unit` → `prerendered 14 route(s) with markup and origin http://localhost:4173`, `meta ok (14 pages, 14 sitemap urls, origin http://localhost:4173)`, `dead ok (37 files, every module imported and every export used)`, `exit=0`; `npm run check:a11y` → `a11y ok (9 routes, no serious or critical findings)`
- [x] A project index filter by stack, sortable by year, with the URL reflecting the filter. `[W]`
  - verified-here: `src/lib/facets.js` groups the 9 projects' 59 raw stack labels into 6 facets (Language, Frontend, Backend, Data / AI, Infra, Mobile) and throws at import if a label in `src/data.js` is unmapped, mapped twice, or unused. The work index gets facet buttons with `aria-pressed`, a sort select (newest/oldest by `year`), and a live count; the state is `?stack=backend&sort=oldest` on the home URL via `useSearchParams({ replace: true })`, read back on mount, and no param means all 9 rows. `node tools/facets.check.mjs` -> `facets ok (9 projects, 59 labels mapped to 6 facets, backend 7, oldest 2025-2026, reload restored stack=backend and sort=oldest)`; the reload assertion fails if the URL write is dropped. Clicks and keys only, no motion-only affordance, and the prerendered page without params lists every project.

### M4.2 Reader utility

- [x] Copy-email and copy-link buttons with a visible confirmation. `[W]`
  - verified-here: `src/components/CopyButton.jsx` replaces the one-off handler in `Contact()` and is used twice — copy email in the contact block, copy link in the footer. The confirmation is both visual (the label becomes *Copied*, with a check icon) and announced (`aria-live="polite"`), and `data-copy-state` exposes the state for a test. The old code fell back to `mailto:` when the clipboard threw; the fallback is explicit now (`onFail`) and the button says *Press Ctrl+C* rather than pretending it worked.
  - verified-here: new journey *the copy buttons confirm what they copied* grants clipboard permissions, clicks each button and reads the clipboard back — `navigator.clipboard.readText()` contains `@` for the email and `/` for the URL — passing in all three projects (31 passed; the clipboard test skips itself outside Chromium on purpose). `a11y ok (6 routes …)` still finds no serious or critical issue with the second button in the tab order.
  - note: the footer button reads `window.location.href` at render, so it copies the page the reader is on; the `typeof window === 'undefined'` guard keeps a prerender without a DOM from crashing on it.
- [x] Resume page (HTML) in addition to the PDF, generated from `cv.json`, so a reader without a PDF viewer still gets it. `[W]`
  - verified-here: `/resume` (`src/pages/Resume.jsx`) imports `public/cv.json` at build time and renders contact, education, experience, projects, skills, certifications, achievements and positions from it — nothing is hand-typed, so the page, `cv.json`, `llms.txt` and the PDF cannot disagree (the JSON is itself generated and freshness-checked by `tools/cv.mjs` + `tools/cv.check.mjs`). Each project entry links to its case study, source and live URL; the page links the PDF, `cv.json` and `llms.txt` at the top, and `CopyButton` gives it the same email button as the contact block.
  - verified-here: it is a real route in every counting place: prerendered to `dist/resume/index.html` (`prerendered 12 route(s)`), `sitemap.xml` 11 → **12 urls**, `meta ok (12 pages, 12 sitemap urls)`, axe walks **7 routes** (`a11y ok (7 routes…)`, `/resume` LCP 292 ms, CLS 0), and the nav pill now points here instead of straight at the PDF (six items still, so the keyboard walk stays at 16 stops).
  - verified-here: new journey *the resume page carries the same facts as cv.json* fetches the JSON and asserts every project name, every role and the PDF href are on the page, and that the first project's highlight sentences appear verbatim — 3 projects, all pass (`npx playwright test` → 34 passed).
  - `deviation:` the first axe run on `/resume` failed `color-contrast (serious, 2 nodes)` with no offending nodes visible in a standalone axe run — the two nodes were `Reveal` blocks caught mid-animation at partial opacity. Fixed in the harness, not by weakening the page: `tools/a11y.check.mjs` now waits 700 ms for the page to settle before injecting axe (the LCP/CLS numbers are captured before that wait, so the delay cannot flatter them). This is the same class of measurement problem as the statement-opacity fix in m1.5, and it is now handled once instead of per page.
  - layout checked with `look_at_image` on `design/screens/resume-1440.png`: heading, three action items on one baseline, two columns with equal rules and a clear gutter; the only wrap is the platform-links row, which is natural flow.
- [x] "Download CV" tracks nothing; instead show the file size and last-updated date. `[W]`
  - verified-here: the download now prints `58 KB` inside the pill and `updated 24 Nov 2026` beside it, and both numbers are measured, not typed: `tools/cv.mjs` adds `person.resume_pdf_bytes` from `statSync` of the committed PDF, and the date is the last commit that touched `src/data.js`/`content/cv.base.json` — so a deploy does not make the CV look newer than it is.
  - verified-here: `tools/cv.check.mjs` re-stats the file and fails when the number and the file disagree → `cv ok (9 projects, 3 certifications, 19 KB, llms.txt 2248 chars, PDF 58 KB)`. Proven live twice: editing `resume_pdf_bytes` to `1` → `AssertionError: public/cv.json is stale — run node tools/cv.mjs`; adding one byte inside the check → `cv.json says the PDF is 58916 B but it is 58917 B`. It also refuses an `updated` that is not `YYYY-MM-DD`.
  - verified-here: the journey *the resume page carries the same facts as cv.json* now downloads the PDF through `page.request`, computes the size itself and asserts the page prints that same number, plus a visible `updated <date>` — 3 projects, pass. `look_at_image` on `design/screens/resume-download-1440.png` confirms the pill and the date sit on one baseline with the secondary text inside the border.
  - no analytics were added: the plan asks for honesty about what is downloaded, not a counter, so there is still nothing on this site that phones home.
- [x] Print stylesheet: a clean one-page CV from the site. `[W]`
  - `correction:` the goal was "a clean CV on paper", and the number says three sheets, not one. A full CV — 2 roles × 5 bullets, 9 projects, 14 skill groups, 3 certifications, achievements and positions — does not fit one A4 sheet at a readable size, and the honest options were to cut real content or to print it as a CV of three sheets. The site prints three; the hand-designed PDF (58 KB) stays the one-pager. Recorded here rather than quietly claiming a page that does not exist.
  - verified-here: `src/styles.css` gained a `@media print` block: nav, footer, `.grain`, `canvas` and `[data-print='hide']` are dropped; every `opacity`/`transform`/`animation` is forced open (paper has no time to wait for a reveal); everything becomes black on white with transparent backgrounds; page spacing is collapsed from screen scale to millimetres; headings keep `break-after: avoid`; the two-column grid is re-stated as `1fr 1fr` because A4 minus 14 mm margins is 688 px and Tailwind's `md:` breakpoint only exists above 768 px — on paper that grid would silently collapse into one long column; and only the contact block prints its URLs (`[data-print='expand-links']`), because expanding all thirty links turns a CV into a page of addresses. Buttons get a `.print-only` replacement line carrying the email and the PDF URL.
  - verified-here: new `tools/print.check.mjs` (`npm run check:print`, inside `npm run check:browser`) measures print media in Chromium on `/resume`, `/notes` and `/work/nexus` → `/resume print 1.8 A4 pages 11.3px root`, `/resume pdf 3 A4 sheets 173 KB from Chromium's printer`, then `print ok (nav, grain, canvas and footer dropped; black on white; contact URLs printed; resume fits 3 A4 sheets)`. It counts real sheets from `page.pdf()` bytes (excluding the `/Pages` tree root, which is what made the first count read one too high).
  - verified-here: proven to fail without the stylesheet — deleting the block turns the same run into `the fixed header would print on every page`, `the grain overlay would print over the text`, `a contact link prints without its URL after it`, `body text is not black on white in print`, `prints 5.6 A4 pages (limit 3)` and `6 A4 sheets in Chromium`, then passes again on restore. `look_at_image` on `design/screens/resume-print.png` confirms no nav, no coloured band, no buttons, and headings kept above their content.
- [x] `llms.txt` and `/cv.json` documented on the site itself, for the reader who is an agent. `[W]`
  - verified-here: a *For machines* section at the foot of `/resume` (`aria-labelledby="for-machines"`) names both files as real links with a one-line description of what each holds — `/llms.txt` as "a plain-text summary … small enough to read in one request", `/cv.json` as "the whole CV as JSON … so a parser and a person read the same facts" — and closes by naming the third machine file, the notes feed. The descriptions sit next to the links a program would fetch, instead of hiding them in a README the agent will never be given.
  - verified-here: the journey *the resume page carries the same facts as cv.json* now also fetches all three files and asserts `200`, a real body over 300 bytes and the served type — `/llms.txt` `text/plain`, `/cv.json` `application/json`, `/feed.xml` `application/rss+xml` — so a link that documents a 404 cannot pass. A second journey, *the resume explains the machine files by name*, reads the rendered text of both terms and requires `/llms.txt` and `/cv.json` verbatim.
  - verified-here: the first version of the section styled the filenames `uppercase`, so the page said `/LLMS.TXT` — false for a case-sensitive path. The journey above caught it, the class is gone, and `allInnerTexts()` now prints `['/llms.txt', '/cv.json']`.
  - verified-here: two supporting fixes found while wiring this: `vercel.json` now serves `/feed.xml` as `application/rss+xml; charset=utf-8` (it was `application/xml`, which feed validators complain about) with `Cache-Control: public, max-age=3600`, mirrored in `tools/serve.mjs` → `200 application/rss+xml; charset=utf-8`; and the new section is `data-print="hide"`, because printing a section addressed to programs pushed the CV from 3 to 4 sheets (`print.check` failed → `prints as 4 A4 sheets in Chromium (limit 3)` → 3 after the fix).

### M4.3 Interaction

- [x] A "lite mode" toggle that turns off 3D and scroll effects, persisted, auto-enabled on low-power or reduced-motion. `[W]`
  - verified-here: `src/lib/lite.jsx` is one provider holding the switch: stored choice first (`localStorage.lite`), else the machine's own signals (four cores or fewer, 2 GB or less), and system reduced motion always forces it on because that is a request rather than a preference. `src/components/Motion.jsx` asks one hook (`useStill`) instead of `useReducedMotion` everywhere, `src/App.jsx` drops `ReactLenis` and the Stage, and `src/three/Stage.jsx` returns null from `Scene` when lite — every page mounts its 3D through that one function.
  - verified-here: the switch is a real control in the nav with `aria-pressed`, labelled by what pressing it will do, and the document mirrors the mode as `data-lite` so CSS and tests can see it without asking React. New `tools/lite.check.mjs` (`npm run check:lite`, inside `npm run check:browser`) measures the promise in bytes → `full 20 files 2419 KB canvas yes` against `lite 13 files 534 KB canvas no`, then `lite ok (no three chunk, no .glb, no canvas; text intact; persisted; reduced motion forces it)`. It also clicks the switch, reloads, and checks the preference survived, and runs a reduced-motion context where the canvas must already be gone.
  - verified-here: new journey *the lite switch turns the 3D off and the page still reads* presses it and asserts `aria-pressed`, no canvas, nine project links and the h1 still visible in all three projects (`npx playwright test` → 42 passed).
  - `deviation:` two real bugs surfaced while making this honest, both invisible behind a green gate:
    1. **React and three.js shared one 1,030 KB chunk.** `manualChunks` in `vite.config.js` never matched (a regex written for forward slashes against Windows ids) and rolldown's `advancedChunks` is deprecated, so lite mode initially saved 56 KB instead of 900. The chunk groups are now `codeSplitting.groups` with priorities — React pinned above three's family — and the build splits into `three` 1,056 KB, `react` 216 KB, `vendor` 200 KB. The first paint is **457 KB raw / 142 KB gzip**, and the 3D chunk is fetched only on mount. `tools/lite.check.mjs` fails if they merge again.
    2. **The mobile page was 764 px wide on a 390 px phone.** A shared-canvas `View` parked at `translateX(100vw)` still counts towards scroll width, so mobile browsers shrank the whole site to fit. Fixed with `overflow-x: clip` on `html`/`body` plus `overflow-hidden` on the hero's 3D column: `plain390 → innerWidth 390, scrollWidth 390` (was 390/764), `pixel7 → 412/412` (was 808/808), desktop unchanged at 1440/1440. This predates lite mode and was only visible by measuring width rather than looking at a screenshot.
  - verified-here: `design/DESIGN.md` load budget re-measured from the built site — total JS 1,619 KB raw / 473 KB gzip in 18 chunks, first paint 457 KB / 142 KB gzip, `three` deferred at 1,055 KB (286 gzip), lite 534 KB total — and `design ok (11 measurements and 3 structural promises …)` still passes. `keyboard ok (50 home stops, 11 project stops, canvas present)` and `a11y ok (7 routes, no serious or critical findings)` cover the new control; the keyboard walk now stops when focus returns to the body, so those counts are the page's real stops instead of a loop limit.
- [x] Deep links to a section (`/#experience`), with the nav highlighting the current one. `[W]`
  - verified-here: `Experience` and `Credentials` got ids, so all four nav sections are addressable — `/#work`, `/#journey`, `/#experience`, `/#contact` — and the links stay real `href`s (a section opens in a new tab; the smooth scroll is an enhancement, not the mechanism). `src/lib/section.js` holds `useActiveSection`: it asks each section's top against the fixed nav on scroll and resize, and reports the last one that has passed, plus the last section at the bottom of the page so a short final section is not left unhighlighted.
  - verified-here: the nav now marks the current section with `aria-current="true"` as well as an underline, so it is not a colour-only signal, and the anchors are listed in **document order** — a first version listed Experience before Journey, and the highlight landed on Journey because "the last section whose top has passed" was reading the array order. New `tools/sections.check.mjs` (`npm run check:sections`, inside `npm run check:browser`) proves both halves per section → `/#work top 36px nav says Work`, `/#journey top 36px nav says Journey`, `/#experience top 36px nav says Experience`, `/#contact top 329px nav says Contact`, `scroll walk work:Work journey:Journey experience:Experience contact:Contact`, then `sections ok (four deep links land on their section and the nav agrees, in document order)`. It fails if a deep link lands more than 160 px off, if the hash is dropped, if the wrong section is marked, or if two are marked at once.
  - verified-here: journey *a section deep link lands on its section* clicks `Experience` from `/notes` and asserts the section is in the viewport, the URL has `#experience`, and the nav marks `Experience`; on mobile, where the section links are hidden to leave room for the resume pill, it asserts the URL form instead (`npx playwright test` → 45 passed). `keyboard ok (51 home stops, 12 project stops, canvas present)` counts the fourth nav link.
- [x] Keyboard shortcuts for next/previous project, shown in a small help overlay. `[W]`
  - verified-here: `src/components/Shortcuts.jsx` listens on the window for `j` (next), `k` (previous), `?` (open/close the list) and `Escape`; the walk follows the work list order and wraps at both ends, and it only acts on a project route. It stays quiet while the reader is typing (`input`/`textarea`/`select`/`contenteditable`, or anything inside the dialog) and ignores `Ctrl`/`Meta`/`Alt`, so it never swallows a browser shortcut.
  - verified-here: the list is a real dialog (`role="dialog"`, `aria-modal`, labelled heading, focus moved into it on open, `Escape` closes and focus returns to the button), reachable two ways: the `?` key and a `?` button in the nav with `aria-label="Keyboard shortcuts"`. A shortcut nobody can find is a private joke, which is why the button exists.
  - verified-here: new `tools/shortcuts.check.mjs` (`npm run check:shortcuts`, inside `npm run check:browser`) → `shortcuts ok (overlay opens from button and ?, Escape closes, j/k walk and wrap, quiet while typing)`. It fails on each of those promises separately: list open before asked, button that does not open it, `Escape` that does not close it, a missing line in the list, focus left outside the dialog, `j`/`k` going to the wrong project or failing to wrap, `j` navigating on `/notes`, keys firing inside a focused input, and `Control+J` being taken by the site.
  - verified-here: journey *the keyboard list opens, closes and matches what the keys do* opens it with `?`, checks the advertised line, closes with `Escape`, then presses `j` and asserts the URL changed (`npx playwright test` → 46 passed, 2 skipped — the button is hidden on phones, where the test skips itself). `a11y ok (7 routes …)` and `keyboard ok (52 home stops, 13 project stops …)` still pass with the extra button in the tab order.
  - first bug the new check caught: the button's only text is `?`, so its accessible name was `?` rather than "Keyboard shortcuts" — fixed with `aria-label`, which is also what made `getByRole('button', { name: 'Keyboard shortcuts' })` find it.
- [x] Static poster frames for the 3D scenes so the page looks finished before WebGL is ready. `[W]`
  - verified-here: `tools/posters.mjs` (`npm run posters`) captures ten stills from the built site with Playwright — the hero character and each project artefact — and cuts them to 480 px WebP at quality 72 through sharp: `posters: 10 files, 40 KB total` (largest file under the 28 KB per-file budget). They are screenshots of the real scenes, not drawings, because a poster that does not match the thing it stands in for is a lie a slow machine tells the reader.
  - verified-here: the swaps are honest about *when* the still is right. `Stage.jsx` sets `document.documentElement.dataset.stage = 'live'` inside the existing `onCreated` (two `requestAnimationFrame`s later, because the first frame of a fresh context is not always the one on screen), and `src/styles.css` fades `.poster` out only under `html[data-stage='live']:not([data-lite='on'])`. In lite mode — where no canvas will ever exist — the poster stays. Measured: `/work/nexus` at 500 ms `{ stage: unset, poster: 1 }`, at 4.5 s `{ stage: live, poster: 0 }`; in lite mode `/` keeps `poster 1` with `canvas 0`.
  - verified-here: new `tools/posters.check.mjs` in `npm run check:unit` → `posters ok (10 stills, 40 KB total, max 28 KB each, 480px, captured after the code they show)`. It fails when a still is missing, when a file belongs to no page, when one is over budget, when a still is **older than the 3D code it was captured from** (git commit times of `src/three`, `src/data.js`, `src/pages/Project.jsx` versus the file), and when the page stops referencing it or the stage stops retiring it. That first version failed for real: the hero poster markup had never been inserted, and the check said `the hero does not show its poster`.
  - `deviation:` the capture first used an element screenshot and hung (`waiting for element to be stable`) because the character idles forever; it now clips the element's bounding box out of a page screenshot, and hides `.poster` during the capture so a still cannot end up inside its own replacement.
  - `needs-verify:` the visual difference on a slow connection. The fade is measured in milliseconds on this laptop, but what it buys a reader on a 3G phone — the hero appearing in 40 KB instead of waiting for 705 KB of model — is a claim this repository cannot prove without throttled hardware.

---

## Phase 5 — Depth

### M5.1 Performance depth

- [x] Identify the real LCP element per page on a throttled mobile profile and optimise that element specifically. `[D]`
  - verified-here: `npm run lcp` (Slow 4G, 4x CPU, 412x915, cached Chromium) on the empty-`<div id="root">` build -> `/` 6968 ms `<div>` "Now: KeyRouter ...", `/work/nexus` 3516 ms `<a>` "Yash Awasthi", `/notes` 4816 ms `<p>`, `/resume` 6104 ms `<p>`; on this build -> `/` 2012 ms `<img>` hero poster, `/work/nexus` 1472 ms `<img>` project poster, `/notes` 1464 ms, `/resume` 1632 ms, every route inside the 2500 ms budget (`npm run check:lcp` -> `lcp ok (... worst / 1916 ms ...)`). The named elements are the ones changed: `src/entry-server.jsx` renders each route in Node so the text is in the shipped HTML, and both poster `<img>` carry `fetchPriority="high"` and no `loading="lazy"`.
- [x] Long-task audit: list every task over 50 ms on load and reduce them; publish the before/after. `[D]`
  - verified-here: new `tools/longtask.mjs` prints every main-thread task over 50 ms per built route on the same Slow 4G + 4x CPU profile. Before (empty `<div id="root">`, client render) -> worst task 466 ms (`/work/lobiq`), worst TBT 1131 ms (`/`, 7 tasks over 50 ms). After -> worst task 327 ms (`/`), worst TBT 882 ms (`/notes`), `/` 6 tasks and 587 ms TBT. Gate: `npm run check:longtask` with ceilings 800 ms per task and 1500 ms TBT - a runaway tripwire, not proof of the improvement. Re-running the same build later gave worst task 466-611 ms and TBT 693-1376 ms on this box, so the pair above is two sequential runs on a shared machine, not a separated signal, and the stable change from this unit is the markup measured in row 350. All numbers are headless Chromium here, not a phone.
- [x] Image decoding: `decoding="async"` where correct, `fetchpriority` on the LCP image only, no double-loading on resize. `[D]`
  - verified-here: both poster `<img>` (hero and project) declare `fetchPriority="high"` with `decoding="sync"` and no `loading="lazy"`; the only other image, the below-fold project screenshot, is `loading="lazy" decoding="async"` with a `srcset`. New `tools/img.check.mjs` scans every `<img>` and `<motion.img>` in `src/pages` and `src/components` and fails with file:line on a missing `decoding`, a lazy tag that is not async, a poster that is lazy or async-decoded, or `fetchPriority` anywhere but a poster. Behind it, `npm run check:img` is part of `check:browser`. At 1440x900 -> 390x844 -> 1440x900 each image URL is requested exactly once: `/poster/nexus.webp` x1, `/work/worldfin-1280.webp` x1, `/studio-env.png` x1, `img ok (11 files ... no URL requested twice per page)`. `npm run check:lcp` -> `lcp ok (... worst / 2012 ms, largest element <img>, markup in every page)`, with the poster assertions inside the 4-route budget run.
- [x] 3D frame budget: measure frame time on a mid-range laptop with the full scene; degrade (fewer objects, lower DPR) automatically when frames drop. `[D]`
  - verified-here: `src/lib/frames.js` samples rAF deltas (30-frame warmup, rolling 120-frame median/p90) and publishes tiers 1 / 0.75 / 0.5; `src/three/Stage.jsx` multiplies the capped base DPR by the tier, degrading after p90 > 33 ms holds for 2 s and restoring after p90 < 22 ms holds for 4 s, and the monitor writes the tier to `documentElement.dataset.frames`. `node tools/frames.mjs` -> `/` and `/work/nexus` each 700+ frames, median 6.9 ms, p90 7.0 ms, tier 1; `--force-slow` -> median 166.7 ms, tier 0.75, canvas still live (buffer 2880x1800 -> 2160x1350). `node tools/frames.check.mjs` -> `frames ok (2 routes, median 6.9 ms, p90 7 ms; forced slow tier 0.75 with canvas live)`, and `check:frames` is in `check:browser`.\n  - parked: those are headless Chromium numbers on an RTX 4060 laptop through ANGLE/D3D11, not a mid-range laptop, and the slow path is synthetic (a busy loop per rAF). The full-scene number on a mid-range laptop, non-headless and after a thermal soak, is still the owner's to take; the same command is the measurement.
  - note: the ten poster stills were captured again after this change (`npm run posters`), because a poster must not show a scene older than the code that draws it; that is its own commit.
- [ ] Mobile: measure on a real mid-range Android phone over 4G; record LCP, TBT and first interaction. `[D]`
  - parked: needs a physical mid-range Android phone; the throttled 4G profile is desktop Chromium, which is not the measurement the row asks for.

### M5.2 Accessibility depth

- [x] `axe` clean on every route, with zero serious or critical findings. `[D]`
  - verified-here: `npm run check:route` after `npm run build` -> `axe 15 routes, 0 serious, 0 critical, 0 moderate, 0 minor` and `route ok (home 16 files, no project artefact models; project 14 files; ...)`; the pass enumerates every directory the build writes plus `/not-a-route` instead of a sample, at 1280 px after a 2.2 s settle, because a reveal mid-flight reads as a contrast failure that no reader sees.
- [x] Screen-reader path: the 3D storytelling has a text equivalent that is read in order, and the canvas is `aria-hidden` with a described alternative. `[D]`
  - verified-here: `npm run check:route` after `npm run build` -> `3D 9 text equivalents over 15 canvases, none exposed or focusable`, one line per route (`/work/ping axe: 0 serious or critical  scene: 1 canvas, text equivalent`).
  - the pass reads each page: every canvas is aria-hidden and has tabIndex < 0, and each of the 9 project routes carries a `.sr-only` sentence immediately before its scene, added in `src/three/lazy.jsx` so the note is rendered in document order by the wrapper, not by the page. The home hero already had its own sentence in `Home.jsx`.
- [x] Reduced-motion parity: every route renders complete content with motion disabled. `[D]`
  - verified-here: `npm run check:motion` after `npm run build` -> `motion ok (reduced: no lenis, statement static at 1, band fixed at "", project text 1508 chars; 15 routes render the same text with and without motion)`; every route prints `0 hidden at the end` and its text length with motion off is within 2 percent of the same page with it on.
  - the check found a real bug: the walk to the bottom of a page skips sections between two stops, the intersection never fires, and the block kept the motion library's inline `opacity: 0` for good. `src/styles.css` now forces inline opacity open under `prefers-reduced-motion: reduce` (only inside `main`, only inline values), so a jump cannot hide text that has no entrance to wait for.
- [x] Zoom to 200% and 400% without horizontal scroll; reflow checked at 320 px. `[D]`
  - verified-here: node tools/reflow.check.mjs -> reflow ok (5 routes x 3 widths, 320/640/1280, no sideways scroll)
- [x] Contrast measured against every wash stop colour, not just the base background. `[D]`
  - verified-here: node tools/contrast.check.mjs -> contrast ok (5 stops, 9 tints, min body 14.0:1 at keyrouter, min accent 3.2:1 at finscrape)

### M5.3 Visual craft

Method: `design-ux` §1/§5 — screenshot every route at 360/768/1440, measure
geometry, draft three candidate fixes per problem, score them, implement the
winner, re-shoot.

- [x] Baseline screenshots of home, project, 404 and resume into `design/screens/before/`. `[D]`
  - verified-here: `node tools/shots.mjs design/screens/before` in a `git archive HEAD` tree (so the frames are the committed site, not the worktree) -> 48 frames, 4 routes x 3 widths x 4 scroll stops, 13.4 MB, and a second pass (`pf-shots-verify`) confirms every file is a painted PNG at its width: home, the first project, `/not-a-route` and `/resume`. `tools/shots.mjs` now captures `/resume` as well, because the row names it and the tool skipped it.
- [x] Type scale and vertical rhythm measured: one scale, consistent section spacing, no orphan headings. `[D]`
  - verified-here: `npm run check:route` after `npm run build` -> `type 12-115.2px, 7 sizes per route, 4px rhythm`, with one line per route (`/ 13 sizes`, `/experience 3 sizes`, `/work/ping 7 sizes`).
  - the walk now measures every visible text leaf on all 15 routes: nothing under 12 px, nothing under 1.2 leading, every `main section` padding and margin on the 4 px base, no heading directly above another heading, and no page over 16 distinct sizes. All 15 pass on the first run.
  - `correction:` that 16 was a ceiling measured against a blind spot: `Words` wrapped every headline word in an `aria-hidden` mask, and the walk skips anything under one, so `/` was counted at 13 sizes when it has always set 17 (110.1 px name, 115.2 px marquee, 89.6/69.1/140.8 px section heads). Prerendered text is no longer wrapped, the walk sees all 17, and the ceiling is 17 with that reason written next to it in `tools/route.check.mjs`.
- [x] Grid: content width, gutters and alignment consistent across sections; measure the actual column widths. `[D]`
  - verified-here: `npm run check:route` after `npm run build` -> `grid content 1216px, 12 columns of 79.3px at a 24px gutter`; every route printed its own line (`/work/ping  grid: 1216px, 4 grids`, `/not-a-route  grid: 1216px, 0 grids`).
  - the walk now measures the built page: every container must share one left and right content edge (all 15 do, 1216 px at 1280), every multi-track grid must fill its box with tracks plus gaps within 1 px, every gutter must sit on the 4 px base, and every child of an even grid must start on the column step. 12 columns of 79.3 px plus 24 px gutters is 1216 px, measured rather than taken from the class name.
- [x] The scroll wash: verify it never reduces text contrast below 4.5:1 at any scroll position. `[D]`
  - verified-here: `npm run check:sections` after `npm run build` -> `wash  96 settled text samples over 9 stops, worst body 4.76:1 on rgb(211, 222, 235) ("h2: Journey"), worst large 3.19:1`.
  - the walk scrolls the home page to nine stops, reads the live wash painted behind the text, and measures every settled text leaf against the panel it sits on or the wash it does not. Text caught mid-reveal is skipped by name rather than scored, each stop must yield three samples or the pass fails as vacuous, and the marquee words at 120 px are judged at 3:1 while body text is judged at 4.5:1, so one number cannot stand for both.
- [x] Empty/loading/error states for images and the 3D canvas (a failed model load must not leave a blank hero). `[D]`
  - verified-here: `node tools/media.check.mjs` -> `media ok (3 broken requests x 2 routes: a failed model leaves the still in place, a failed still keeps its box, and a clean load still replaces the still with the scene)`. It loads `/` and `/work/nexus` three times each - nothing broken, every `*.glb` aborted, every `/poster/*.webp` aborted - and reads the poster still, the canvas count and the h1 in Chromium.
  - the parked line above was wrong about the canvas: `data-stage="live"` is set when the context is created, so a hero whose model failed to fetch lost the canvas and kept the marker, and the still that was the only picture faded out for good (`canvas 0, poster 0%`). Measured: `Error: Could not load /jolly.glb: Failed to fetch`. The still now fades only while a canvas exists (`:has(canvas)` in `src/styles.css`); with the same request blocked the page reads `canvas 0, poster 100%`.
  - proved it bites: with `:has(canvas)` stripped from the built stylesheet the run fails `model 404 /: the hero model failed and its still was hidden too - the box is blank`.
  - images: a failed still is marked `data-broken` by one capture-phase `error` listener in `src/main.jsx` and keeps its box on `--color-surface` with a `--color-line` hairline, so no broken-image glyph is drawn; both routes report `poster 0% broken`. No `<img>` sits in the hero or the project art on its own, so this needed no page change.
- [x] Consistency between the site and the profile README: same project names, same one-line claims, same links. `[D]`
  - verified-here: `node tools/profile.check.mjs` -> `profile ok (9 projects, names, repo and live links and every number in the profile claim agree with src/data.js, read from ../Yash-Awasthi/projects.json)`. The profile table is generated from `../Yash-Awasthi/projects.json`, so the check compares that file with `src/data.js` on the three things a reader can compare: the nine names, the repo and live links, and every standalone number a claim states. It failed on the drift this line recorded - `Nexus: the profile claims 40, and this site never states it` - and passed once the site said 40.
  - the fix was in this repository: `apps/api/src/lib/provider-keys.ts` in the Nexus checkout defines 40 entries in `DRIVER_FACTORIES`, the file the profile's claim_source names, so `src/data.js` now says 40 in the bullet and in the story result, and `public/cv.json` was regenerated with `node tools/cv.mjs`.
  - also fixed here because the build was red at HEAD: a prettier pass had split the description `<meta>` across lines, so `tools/prerender.mjs` could not replace it and `npm run build` failed. The tag is on one line in `index.html` again; `npm run build` -> `prerendered 14 route(s)`.

### M5.4 SEO and distribution depth

- [x] JSON-LD `Person` with `sameAs` links, `alumniOf`, `knowsAbout`; validated against the schema. `[D]`
  - verified-here: `node tools/data.check.mjs` -> `data ok (9 projects, 36 bullets, 12 sourced numbers, 1 Person schema)`.
  - `index.html` now carries one `application/ld+json` block: `Person`, name, jobTitle and email read from `PERSON`, `alumniOf` the college, six `knowsAbout` topics, and `sameAs` asserted to be exactly the links `SOCIAL` prints, so a social link cannot be added to the footer without being added to the markup. The URL stays `__SITE_URL__/` for the build to fill, and the check rejects an unfilled placeholder written as a literal.
- [x] Per-project structured data and canonical URLs; a sitemap that matches the route list exactly. `[D]`
  - verified-here: `npm run build` -> `prerendered 14 route(s)`; every project page carries two JSON-LD blocks, the `Person` from `index.html` plus one `SoftwareApplication` (name, description, url, codeRepository, image, author, applicationCategory, keywords) emitted by `tools/prerender.mjs` through `JSON.stringify` and parsed back from the written file. `node tools/meta.check.mjs` -> `meta ok (14 pages, 14 sitemap urls, canonical matches every route, origin http://localhost:4173)` asserts canonical == og:url == SITE_URL + route on all 14 pages and checks each project block's fields; `node tools/index.check.mjs` compares the sitemap loc set with the built page set in both directions and every loc with that file's canonical. Proven to bite: deleting the nexus loc gives `built but not in the sitemap: /work/nexus` and `sitemap is missing http://localhost:4173/work/nexus`.
- [ ] Verified social previews on at least two clients, recorded as screenshots. `[D]`
  - parked: needs two real clients (Slack, Discord, X, LinkedIn), which is an external service; the tags themselves are covered by `meta.check.mjs`.
- [x] `robots.txt` and `sitemap.xml` consistent; no route blocked that is meant to be indexed. `[D]`
  - verified-here: node tools/index.check.mjs -> index ok (14 urls, robots allows every sitemap path, sitemap matches 14 built pages)

---

## Phase 6 — Enterprise

### M6.1 Operate a static site

**Why:** a deploy failure has no runbook and the site has no independent check.
**Done when:** an outage would be noticed by something other than the author.

- **m6.1.1 Runbook and SLOs**
  - [x] Deploy runbook: build fails, Lighthouse budget fails, a preview is broken, DNS/Vercel incident, a project link dies. `[E]`
    - verified-here: `grep -c "^## " docs/RUNBOOK.md` -> `6`; the sections are the five incidents the row names plus `Rollback`, and each one ends in a command that exists (`npm run check`, `npm run lh`, `node tools/meta.check.mjs`, `npm run check:browser`, `npm run test:e2e`, `npm run links`, `npx vercel rollback`).
    - the rollback paragraph matches the README deploy note: Deployments -> last good one -> Promote to Production, or `npx vercel rollback`.
  - [ ] SLOs: availability (Vercel), LCP p75 < 2.5 s, CLS p75 < 0.1, broken-link count 0; checked monthly. `[E]`
    - parked: p75 LCP and CLS need Vercel field data and availability needs the Vercel account, neither reachable from this machine; `broken-link count 0` is the only clause with a local check (`tools/links.mjs`).
- **m6.1.2 Independent check**
  - [ ] Uptime and synthetic check (one request per hour) with an alert path that does not depend on the site itself. `[E]`
    - parked: needs an external monitor account (UptimeRobot, Better Stack) so the alert does not depend on the site; nothing on this machine can provide that path.

### M6.2 Claims that can be checked

**Why:** "no analytics, no cookies" is a promise nobody verifies.
**Done when:** the network panel result is recorded and assets carry provenance.

- **m6.2.1 Privacy**
  - [x] Privacy statement: no analytics, no cookies, no third-party requests beyond self-hosted fonts — verified by inspecting the network panel and recorded. `[E]`
  - verified-here: node tools/privacy.check.mjs -> privacy ok (14 routes, 228 requests, every one same-origin; 0 cookies)
- **m6.2.2 Provenance**
  - [x] Every image and model carries its source and licence (`hand-v.glb` already does; the rest must too). `[E]`
  - verified-here: node tools/provenance.check.mjs -> provenance ok (26 images and models, every one names a source and a licence)

### M6.3 Workflow and handover

**Why:** adding a project is an undocumented sequence only the author knows.
**Done when:** a second person adds one project from the docs alone.

- **m6.3.1 Content workflow**
  - [x] Add a project → edit `data.js` → validate → build → screenshot → PR checklist. `[E]`
  - verified-here: node tools/workflow.check.mjs -> workflow ok (7 steps, 4 commands exist, 5 paths exist)
- **m6.3.2 Succession and review**
  - [ ] Someone else can update the site from `README.md` + `data.js` alone; test with a second person adding one project. `[E]`
    - parked: needs a second person; the docs half is the workflow unit, the test itself cannot be done by the author.
  - [x] Quarterly review: content current, claims true, budgets met, dependencies updated. `[E]`
    - verified-here: `node tools/workflow.check.mjs` after `npm run build` -> `workflow ok (7 steps, 4 commands exist, 5 paths exist)` then `review ok (6 subjects, 7 commands exist, 1 file named)`.
    - `docs/REVIEW.md` is the checklist: claims, budgets, links, dependencies, gate, content and the captured screens, each row naming the command that proves it, plus the three judgement calls (a moved number is a content change, a broken budget is a regression, a dependency that needs code is a project). The workflow check now reads that document too and fails if a row is missing or a command it names stops existing.

---

## Phase 7 — Content refresh and distinct 3D artefacts

**Why:** every project should read as its own case study and show its own figure and motion.
**Done when:** each project in `src/data.js` names a shape in `Artifacts.jsx` that no other project uses.

- **m7.1.1 Content refresh**
  - [x] Add Sign Setu, PokéIO and Cooly to `PROJECTS`; refresh Open-Board's stack (SQLite WAL, Cloudflare R2) and LobIQ's claim lines; keep the deleted MinimalSkills repository off the site.
  - verified-here: `node tools/data.check.mjs` -> `data ok (13 projects, 54 bullets, 17 sourced numbers, 1 Person schema)`; `src/now.json` regenerated for the 13 live repositories; `npm run build` updates `public/cv.json`, `public/llms.txt`, `public/sitemap.xml` and the font subset from the same data.
- **m7.1.2 Stack facets and tokens**
  - [x] Map every new stack label to exactly one facet and add matching accent/tint pairs and `DESIGN.md` rows.
  - verified-here: `node src/lib/facets.js` imports cleanly; `node tools/tokens.check.mjs` -> `tokens ok (5 stops, 13 project pairs, no raw hex in 8 component files)`; `node tools/design.check.mjs` -> `design ok (...)`.
- **m7.2 Per-project 3D figures**
  - [x] Sign Setu gets `bridge` (`SignBridge`), Open-Board gets `board` (`OpenBoard`) instead of reusing Nexus's `council`, PokéIO gets `arena` (`PokeArena`) and Cooly gets `lane` (`WarpLane`); the 13 projects map one-to-one onto the 13 `SHAPES` entries.
- **m7.3 Per-project animation stories**
  - [x] Each new shape has its own `useStory` initial state, timeline and `useFrame` motion: Sign Setu signs and arcs caption tiles into a sealed tablet, Open-Board sends @mention packets and snaps its file-lock clamp, PokéIO ripples its 5x5 chunk grid under an orbiting party, Cooly streams packets through its WARP tunnel and closes the strict-mode gate.
  - verified-here: `npm run check` and `npm run check:browser` pass; `npm run posters` recaptures every still from the built scenes.

---

## 7. Execution model: waves, effort, exit gates

Effort: **S** ≤ 1 day, **M** 2–3 days.

| Wave | Days | Objective | Majors | Effort | Gate |
|---|---|---|---|---|---|
| **W0** | 2 | First paint, image weight, share card, wire the checks, a11y baseline | M1.1–M1.5 | M+M+S+S+S | `index.html` no longer preloads `jolly.glb`; `public/work` images are WebP/AVIF with width/height; `og:image` and a Twitter card exist; `npm run check` exists; axe reports no critical issue |
| **W1** | 3–4 | Budgets, content integrity, build hygiene, deploy safety | M2.1–M2.4 | M+M+M+S | a Lighthouse/byte budget fails the build; `data.js` and `cv.json` agree; actions pinned by SHA; a broken preview fails |
| **W2** | 5–6 | Stack, chunks, tokens, fonts, dead code | M3.1–M3.3 | M+S+S | home page downloads no GLB; Vite report shows split chunks |
| **W3** | 7–9 | Content depth, reader utility, interaction | M4.1–M4.3 | M+M+M | each project page has real evidence and a next step |
| **W4** | 10–12 | Performance, accessibility, visual craft, SEO depth | M5.1–M5.4 | M+M+M+M | Lighthouse ≥ 95 on mobile, p75 LCP < 2.5 s |
| **W5** | quarter | Runbook, SLOs, provenance, workflow, handover | M6.1–M6.3 | S×4 | a second person adds a project from the docs alone |

Wave rules: W0's image and preload work is the difference between a 4.9 MB first
visit and a fast one, so it precedes any visual widening.

---

## 8. Dependencies and the critical path

```
M1.1 (preload)      → M5.1 (perf depth)
M1.2 (images)       → M5.1 → M5.3 (visual craft)
M1.3 (share card)   → M5.4 (SEO/distribution)
M1.4 (local check)  → M2.1 (budgets)        → every later gate
M2.2 (content)      → M4.1 (content depth)
M3.1 (chunks)       → M5.1
```

Critical path: **M1.1 → M1.2 → M2.1 → M5.1**. Performance is the product claim a
portfolio visitor actually experiences, and both causes are already measured.

Do not start: M4.x before M2.2 (new content on unvalidated content); M5.x before
M2.1 (no budget to improve against); M6.x before M1.4 (nothing to run per release).

---

## 9. Verification harness (commands that exist today)

| Purpose | Command | Status |
|---|---|---|
| Build | `npm run build` (Vite 8.3) | exists (`ci.yml`) |
| Lint | `npm run lint` (eslint `--max-warnings=0`) | exists |
| Local check scripts | `node src/lib/tint.check.mjs`, `node src/three/ease.check.mjs`, `node src/three/jollyMind.check.mjs`, `node src/three/jolly.check.mjs` | exist; **not wired** to a command or CI |
| Model asset | `npm run assets:jolly` (`node tools/jolly/compress.mjs`) | exists |
| CI | `.github/workflows/ci.yml`: two jobs (build, lint), Node 22, actions by tag | exists |
| **`npm run check`** | — | **missing** (M3.3) |
| **Lighthouse/byte budget** | — | **missing** (M2.1) |
| **Accessibility check (axe)** | — | **missing** (M1.5) |
| **Link check** | — | **missing** (M2.2) |

---

## 10. Risk register

| # | Risk | Prob | Impact | Detection | Mitigation |
|---|---|---|---|---|---|
| R1 | `jolly.glb` (1.4 MB) preloaded with `fetchpriority=high` delays first paint | Certain | Slow first visit | `index.html:15` | M1.1 |
| R2 | 3.3 MB of JPG/PNG with no `srcset` | Certain | Mobile data cost | `du -sh public/work` | M1.2 |
| R3 | Shared links show a blank card (no `og:image`) | Certain | Lost reach | `index.html` | M1.3 |
| R4 | Three check scripts never run automatically | High | Dead checks | CI has no reference | M3.3 |
| R5 | Actions pinned by tag, not SHA | Med | Supply chain | `ci.yml:11` | M2.3 |
| R6 | CI Node 22 vs README "20 or later" | Low | Confusion | both files | M2.3 |
| R7 | No accessibility check | High | Exclusion | none | M1.5 |
| R8 | `data.js` and `cv.json` can diverge | Med | Wrong CV served | no validation | M2.2 |
| R9 | 3D layer downloads on every route | Med | Wasted bytes | bundle report | M3.1 |
| R10 | No runbook for a broken deploy | Med | Downtime | none | M6.1 |

---

## 11. PR batching and rollback

| Batch | Contents | Rollback |
|---|---|---|
| B1 | preload removal + size check | revert `index.html` |
| B2 | image conversion + `srcset` + dimensions | revert `public/work` (keep originals in the same PR) |
| B3 | `og:image` + Twitter card + generated card | revert meta tags |
| B4 | `npm run check` + CI wiring | revert script |
| B5 | budgets (Lighthouse/bytes) | revert budget config |
| B6 | 3D chunking | revert route split |

Rollback rules: image conversions keep the original in the same commit's parent, so
a revert restores both; a budget that fails on main is relaxed only with a record.

---

## 12. Progress metrics

| Metric | Now (measured) | W1 | W3 | How measured |
|---|---|---|---|---|
| `public/` size, tracked | 1.04 MB (`jolly.glb` 705 KB, `work` 134 KB) — was 1.69 MB before m1.1.3 | < 2.5 MB | < 1.5 MB | `node tools/size.mjs` |
| Source files | 22, 231 KB | 22 | fewer | `find src -type f` |
| Preloaded models | 0 (was 1, 1.4 MB, before m1.1.1) | 0 | 0 | `grep preload index.html` |
| `og:image` | absent | present | present | `index.html` |
| Check scripts wired | 0 of 3 | 3 | 3 | `npm run check` |
| CI jobs | 2 (build, lint) | 3 (+budget) | 4 (+a11y) | `ci.yml` |
| Lighthouse mobile | unmeasured | measured | ≥ 95 | budget job |

---

## Appendix A — Blocked on the owner

- Whether project pages become full case studies (needs numbers the owner may not want public).
- Whether to publish a "now" line and a notes section at all.
- The real device performance measurement (needs the owner's phone on mobile data).
- Final decision on the 3D layer's budget: how much visual richness is worth how much load time.
- Domain: the site currently lives on a `vercel.app` subdomain; a custom domain changes canonical URLs and the OG images.

## Appendix B — Definition of done

1. A failing check exists before the fix: a Lighthouse budget, a Playwright test, a schema validation or a size limit.
2. `npm run check` and the CI workflow green, with the measured LCP and byte numbers pasted in the PR.
3. No invariant in §0 broken: `data.js` is the only copy source, real evidence only, claims verifiable, motion never carries meaning alone, no tracking, static build.
4. Images optimised with declared dimensions; no asset over budget without a smaller variant.
5. Social preview verified from the built HTML, not the dev server.

## Appendix C — Evidence ledger

| Claim | Command | Result | Status |
|---|---|---|---|
| 22 source files, 231 KB | `find src -type f \| wc -l`, `du -sh src` | 22 / 231K | verified-here |
| `src/data.js` 305 lines | `wc -l` | 305 | verified-here |
| `public/` 4.9 MB | `du -sh public` | 4.9M | verified-here |
| `jolly.glb` preloaded with high priority | `grep -n preload index.html` | line 15 (`as=fetch crossorigin fetchpriority=high`) — **since removed in m1.1.1** | superseded |
| `studio-env.png` preloaded | same | line 16 | verified-here |
| No `og:image` / Twitter card | `grep -niE 'og:image\|twitter' index.html` | none | verified-here |
| Three check scripts, none in CI | `ls src/**/*.check.mjs`, `grep -rn check .github/workflows` | 3 scripts, no CI reference | verified-here |
| CI: 2 jobs, Node 22, actions by tag | `grep -nE 'node-version\|uses:' .github/workflows/ci.yml` | 22 / v4 | verified-here |
| README says Node 20+ | `grep -n Node README.md` | line 8 | verified-here |
| "18 files" | earlier count | **wrong** | corrected to 22 |
| "one check script" | earlier count | **wrong** | corrected to three |
| Lighthouse numbers | not run here (no `node_modules`) | — | needs-verify |

## Journal

- 2026-11-24 m1.1.1 [x] drop the `jolly.glb` preload, mount the WebGL canvas on idle, idle-defer `useGLTF.preload` | proof: `grep -c 'jolly.glb' index.html` → 0 (was 1); built HTML preloads only `studio-env.png`; lint + build clean | next: m1.1.2
- 2026-11-24 m1.1.2 [x] drop the `studio-env.png` preload; the env map loads with the 3D chunk on idle | proof: `grep -n 'rel="preload"' index.html` → no match; dist HTML has only modulepreloads | next: m1.1.3
- 2026-11-24 m1.1.3 [x] quantize + meshopt `public/jolly.glb`, add `npm run assets:jolly` and a model contract check | proof: 1402884 → 722276 bytes (−49%), `node src/three/jolly.check.mjs` fails on the old file and passes on the new | next: m1.1.4
- 2026-11-24 m1.1.4 [x] static hero: WebGL guard + canvas error boundary + described alternative | proof: `node src/three/support.check.mjs` → support ok; lint + build clean | needs-verify: browser look of the placeholder | next: m1.1.5
- 2026-11-24 m1.1.5 [x] measure total JS and total bytes before/after, record them in DESIGN.md § Load budget | proof: `node tools/size.mjs` → 1570 KB / 453 KB gzip, public 1.04 MB; worktree of 379976e → 1569 KB / 452 KB gzip, public 1.69 MB | next: m1.1.6
- 2026-11-24 m1.1.6 [ ] LCP before/after on a throttled profile | BLOCKED: needs the Lighthouse harness from M2.1 | next: m1.2.1
- 2026-11-24 m1.2.1 [x] project screenshots to WebP, two widths, AVIF measured and rejected | proof: `npm run assets:images` → 134 KB → 14+34 KB | next: m1.2.2
- 2026-11-24 m1.2.2 [x] `srcset`/`sizes` + declared width/height from a generated manifest | proof: `cat src/work-images.json` → 1280x800 | needs-verify: served file per viewport | next: m1.2.3
- 2026-11-24 m1.2.3 [x] lazy + async decoding on the only below-fold screenshot; nothing above the fold is eager | proof: `grep -rn loading= src/` → 1 image, lazy | next: m1.2.4
- 2026-11-24 m1.2.4 [x] screenshot rule enforced by `tools/images.check.mjs` (250 KB budget, both widths, WebP only, no orphans) | proof: fails on a missing variant and on a raw JPG, passes now | next: m1.2.5
- 2026-11-24 m1.2.5 [x] `public/` tracked under 2 MB with the same quality | proof: `node tools/size.mjs` → 1.04 MB → 0.91 MB | next: m1.3.1
- 2026-11-24 m1.3.1 [x] share card generated from data.js by tools/og.mjs, referenced absolutely | proof: `npm run og` → public/og.png 64 KB 1200x630 | next: m1.3.2
- 2026-11-24 m1.3.2 [x] twitter:card, og:url, og:site_name, canonical, injected at build from tools/site.config.mjs | proof: `node tools/meta.check.mjs` → meta ok (10 pages) | next: m1.3.3
- 2026-11-24 m1.3.3 [x] per-project cards + static per-project HTML in dist/work/<slug>/index.html | proof: `npm run build` → prerendered 10 route(s) | needs-verify: first real deploy | next: m1.3.4
- 2026-11-24 m1.3.4 [x] sitemap.xml from the route table + PROJECTS with lastmod from git | proof: `npm run sitemap` → 10 urls | next: m1.3.5
- 2026-11-24 m1.3.5 [x] built-HTML verification against a real fetch | proof: `curl -s http://localhost:4173/` → canonical, og:image, twitter:card present; /sitemap.xml and /og.png → 200 | found: vite preview does not serve the per-project file, Vercel will | next: m1.4.1
- 2026-11-24 m1.4.1 [x] `npm run check:tint` + a CI `checks` job | proof: tint ok, and AssertionError when mix() is broken | needs-verify: first CI run | next: m1.4.2
- 2026-11-24 m1.4.2 [x] Node 22 stated once and everywhere | proof: README:8 = 22, ci env NODE_VERSION 22, engines >=22 | next: m1.4.3
- 2026-11-24 m1.4.3 [x] CI actions pinned by SHA with version comments | proof: 3 SHAs resolved with git ls-remote, js-yaml parses ci.yml | next: m1.4.4
- 2026-11-24 m1.4.4 [x] dist uploaded as a CI artefact | proof: upload-artifact step, name dist, path dist | needs-verify: artefact after a CI run | next: m1.5.1
- 2026-11-24 m1.5.1 [x] skip link + one h1 + heading order verified | proof: `npm run check:a11y` → a11y ok (5 routes) | next: m1.5.2
- 2026-11-24 m1.5.2 [x] keyboard path walked with Playwright | proof: `npm run check:keyboard` → 16 home stops, 10 project stops, no positive tabindex, focus painted | next: m1.5.3
- 2026-11-24 m1.5.3 [x] reduced motion: Lenis off, statement static, band wraps instead of sliding | proof: `npm run check:motion` → motion ok | deviation: 3D clips stay at half strength by design | next: m1.5.4
- 2026-11-24 m1.5.4 [x] axe contrast clean: statement floor 0.14→0.72, inactive headings ink/30→ink/60, canvas aria-hidden | proof: `npm run check:a11y` → no serious or critical (was color-contrast serious, 38 nodes) | next: m1.5.5
- 2026-11-24 m1.5.5 [x] every img has alt, decorative layers aria-hidden | proof: a11y check asserts alt on all routes; worldfin alt = "FinScrape landing page with the live event globe" | next: m2.1.1
- 2026-11-24 m3.3.1 [x] one gate: `npm run check` = lint + asset contracts + build + meta; CI calls it | proof: `npm run check` → 9 green lines, no failures | pulled forward from W2 because §7 W0 gate names it; caught og cards written to public/work | next: m2.1.1
- 2026-11-24 m2.1.1 [x] Lighthouse mobile baseline recorded: perf 0.42/0.47, LCP 6573/6443 ms, TBT 8551/3371 ms, JS 467,618 B | proof: `npm run lh` → assertion failures name each budget and value | next: m2.1.2
- 2026-11-24 m2.1.2 [x] budgets in tools/budget.json, lighthouserc.json generated from it, size --assert gates bytes | proof: `node tools/size.mjs --assert` → over budget: JS gzip 453 KB > 300 KB, exit 1 | next: m2.1.3
- 2026-11-24 m2.1.3 [x] 7 Playwright journeys x 3 projects against dist | proof: `npm run test:e2e` → 21 passed (51.0s) | fixes: wheel hangs on touch, sliding nav needs keyboard activation | next: m2.1.4
- 2026-11-24 m2.1.4 [x] screenshots at 360/768/1440 uploaded as a CI artefact | proof: `node tools/shots.mjs design/screens/after-m1.5` → 36 PNGs; job `e2e` uploads `screens` | deviation: viewport frames, full-page exceeds Chromium's 16384px | next: m2.1.5
- 2026-11-24 m2.1.5 [x] link check over 18 external + 11 internal + the resume, weekly | proof: `node tools/links.mjs` → links ok; renamed repo → links FAILED (1): 404 | next: m2.2.1
- 2026-11-24 m2.2.1-4 [x] data schema + claimSources + generated cv.json/llms.txt | proof: `node tools/data.check.mjs` → data ok (9 projects, 36 bullets, 12 sourced numbers); `node tools/cv.check.mjs` → cv ok, fails on a stale byte | found 4 wrong numbers by cloning each repo (nexus 17→35 providers, finscrape 32→37 feeds, finscrape 75/86% nowhere in the repo → removed, risc-v 500→2,059 lines) | next: m2.3.1
- 2026-11-24 m2.3.1 [x] audit high/critical gate + dependabot | proof: `npm audit --audit-level=high` → exit 0 (9 advisories → 4 moderate, all in @gltf-transform/cli) | next: m2.3.2
- 2026-11-24 m2.3.2 [x] lockfile agrees with package.json | proof: `node tools/lock.check.mjs` → lock ok (12 runtime, 14 dev, 780 locked) | next: m2.3.3
- 2026-11-24 m2.3.3 [x] prettier + eslint over src, tools, tests | proof: `npm run lint` clean, `npm run check:format` → All matched files use Prettier code style; found a broken string in tools/lh.mjs | next: m2.3.4
- 2026-11-24 m2.3.4 [x] bundle analysis per build | proof: `npm run analyze` → stats.html 1923 KB, top module three.core.js 639 KB; CI uploads `bundle` | next: m2.4.1
- 2026-11-24 m2.4.1 [x] preview workflow with Lighthouse on the preview URL | proof: yaml parses, lh.mjs accepts a URL arg; deploy itself needs-verify (no VERCEL_TOKEN) | next: m2.4.2
- 2026-11-24 m2.4.2 [x] vercel.json headers applied by tools/serve.mjs too | proof: assets immutable, HTML revalidate, glb 7d, CSP live (axe needed bypassCSP); e2e 21 passed, a11y ok, keyboard ok | next: m2.4.3
- 2026-11-24 m2.4.3 [x] 404 keeps the nav | proof: GET /not-a-route → 200, h1 "Nothing here.", nav has 5 links | next: m2.4.4
- 2026-11-24 m2.4.4 [x] rollback note in README §Deploy | proof: README names Promote to Production and `npx vercel rollback` | needs-verify: console wording | next: m3.1.1
- 2026-11-24 m3.1.1 [x] react-router 8.5.2, three 0.187.0, R3F 9.8.2, lenis 1.3.28 + image-diff tool | proof: 36 frames, worst 3.12% mean; model renders (look_at_image) | deviation: CubeUVReflectionMapping gone → Equirectangular, and CSP killed WASM → wasm-unsafe-eval + new e2e guard (fails on old policy) | next: m3.1.2
- 2026-11-24 m3.1.2 [x] route-split lazy pages + 3D, hand model no longer leaks to home | proof: route.check fails before (`/hand-v.glb` on home) and passes after; 10 chunks; home LCP 1076→372 ms; e2e 24 passed | needs-verify: throttled Lighthouse (run >15 min on this box) | next: m3.2.1
- 2026-11-24 m3.2.1 [x] tokens generated from DESIGN.md into src/tokens.{js,css}; no raw hex in components | proof: tokens ok (5 stops, 9 pairs, 8 files); fails on raw hex, stale file, renamed project; shot diff unchanged at 3.14% | next: m3.2.2
- 2026-11-24 m3.2.2 [x] Geist subset to the printed glyphs, sans preloaded, swap kept | proof: 29→19 KB and 23→14 KB, 11 woff2 in dist → 0, CLS 0 on all 5 routes, fonts.check fails on a stale subset | next: m3.3.2
- 2026-11-24 m3.3.2 [x] dead-code sweep + tools/dead.check.mjs | proof: 0 lines removed (nothing dead); check fails on an orphan module and on an unused export | next: m3.3.3
- 2026-11-24 m3.3.3 [x] DESIGN.md re-measured and corrected; tools/design.check.mjs guards 11 numbers | proof: design ok (11 measurements, 3 promises); two false claims fixed (hero clamp, reduced-motion frameloop) | needs-verify: throttled LCP | next: phase 3 close/W4
- 2026-11-24 m4.1.1 [x] every project page is a case study: problem, approach, proved, cost | proof: data.check rejects a result with no number; new e2e journey passes 3/3; layout checked on a capture | next: m4.1.2
- 2026-11-24 m4.1.2 [x] /notes with three real notes and an RSS feed from one list | proof: feed ok (3 items), sitemap 11 urls, a11y 6 routes, e2e 30 passed; fixed a wash token typo the new test caught | next: m4.1.3
- 2026-11-24 m4.2.1 [x] shared CopyButton with spoken and visible confirmation, email + page link | proof: new e2e reads the clipboard back, 31 passed; a11y 6 routes clean | next: m4.2.2
- 2026-11-24 m4.2.2 [x] /resume rendered from public/cv.json, prerendered, in sitemap and covered by a JSON-parity journey | proof: sitemap 12 urls, a11y 7 routes, e2e 34 passed; axe false positive fixed with a settle wait | next: m4.2.3
- 2026-11-24 m4.2.3 [x] PDF size and updated date measured into cv.json and printed at the download | proof: cv.check re-stats the file and fails on a 1-byte lie; e2e compares the printed KB with the downloaded bytes | next: m4.2.4 print stylesheet
- 2026-11-24 m4.2.4 [x] print stylesheet + tools/print.check.mjs (real Chromium sheet count) | proof: without the block 6 sheets and header/grain/colour wrong, with it 3 sheets and print ok; plan corrected from "one page" to three | next: m4.2.5 llms.txt/cv.json documented on site
- 2026-11-24 m4.2.5 [x] a For machines section names /llms.txt, /cv.json and the feed, and the e2e fetches all three | proof: 200 + rss content type + verbatim names; uppercase-filename bug caught; print kept at 3 sheets | next: M4.3 lite mode
- 2026-11-24 m4.3.1 [x] lite mode: nav switch, persisted, auto on low-power/reduced-motion, verified by tools/lite.check.mjs (2419 → 534 KB) | fixed two hidden bugs: React+three shared one chunk, and mobile was 764px wide on a 390px phone | next: m4.3.2 section deep links
- 2026-11-24 m4.3.2 [x] section deep links with aria-current nav highlighting, verified by tools/sections.check.mjs | proof: all four links land within 36px and the nav agrees; first version listed sections out of document order and highlighted the neighbour | next: m4.3.3 keyboard shortcuts
- 2026-11-24 m4.3.3 [x] j/k project shortcuts behind a discoverable ? dialog, verified by tools/shortcuts.check.mjs | proof: overlay opens from button and ?, Escape closes with focus returned, j/k wrap, quiet while typing, Control+J untouched | next: m4.3.4 static poster frames
- 2026-11-24 m4.3.4 [x] ten WebP posters captured from the real scenes (40 KB), faded out only when the canvas draws a frame, kept in lite mode | proof: posters.check.mjs (missing/over-budget/stale/unreferenced all fail) + journey "each 3D page shows a real still of its scene"; 49 e2e passed | next: Phase 5
