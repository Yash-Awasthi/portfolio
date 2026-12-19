# Design

The source of truth for the site's look. Code wins when the two disagree; update this file with it.

## Direction

A light, editorial developer portfolio for recruiters and engineers. Large sans display type, soft cool
pastel washes that change per section, and a small set of procedural 3D objects that stand in for each project. Motion is
there to order what the reader sees, never to decorate.

## Colour

One cool family only: blues, teals and indigo, muted. No warm hues and no multi-hue rainbow.

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#eaf0f1` | Base mist. Never pure white |
| `ink` | `#141a1f` | Text, primary button |
| `muted` | `#52606a` | Secondary text |
| `accent` | `#3d5bd9` | Cobalt, the default accent |

The page background blends linearly with scroll. Every element carrying `data-wash` is a colour
stop at its vertical centre, and the wash is the mix of the two stops either side of the middle of
the viewport (`src/lib/tint.js`, checked by `node src/lib/tint.check.mjs`). Section stops:
hero `#e3ecf2`, statement `#e0eee8`, experience `#e7e5f3`, certifications `#dfecee`, contact `#e3e8f5`.
Each work row is a stop in its project's tint; the journey has one stop per milestone.

| Project | Accent | Tint |
| --- | --- | --- |
| Sign Setu | `#2c6eb5` | `#dfeaf6` |
| Nexus | `#3d5bd9` | `#e1e7f6` |
| FinScrape | `#2a8f8a` | `#dcecea` |
| AdapFit | `#4a7fc1` | `#e0e9f3` |
| PocketDesk | `#5b5fc7` | `#e4e5f5` |
| CaseFiles | `#3f7f9f` | `#deeaef` |
| Ping | `#6a78d1` | `#e5e8f6` |
| RISC-VInjection | `#237a94` | `#d9eaee` |
| KeyRouter | `#3367a8` | `#dfe6f1` |
| Open-Board | `#7a4fc9` | `#ebe4f5` |
| PokéIO | `#c94a38` | `#f6e4e1` |
| Cooly (WARP Lane) | `#d96b27` | `#f6e7dc` |
| LobIQ | `#2a8a64` | `#dcede4` |

Accents in small text are mixed 72% toward ink (`ink()` in `src/lib/tint.js`) to keep contrast.

**This file is the source of the colours.** `npm run tokens` (`tools/tokens.mjs`, first step of the
build) reads the two tables and the stops sentence above and writes `src/tokens.js` and
`src/tokens.css`; components import the constants rather than typing hex. `tools/tokens.check.mjs`
fails when the generated files are stale, when a component hard-codes a `#rrggbb`, when this table and
`src/data.js` disagree about a project, or when a project is missing from either. The 3D story files
keep their own material colours on purpose — those are art, judged by the screenshot diff
(`npm run diff`), not by a token.

## Type

- Display and body: Geist Variable. Display weight 540, tracking -0.045em, leading 0.9.
- Labels, dates, stacks: Geist Mono Variable at 12-13px.
- Hero name `clamp(3.4rem, 8.6vw, 10.5rem)`; section heads between `clamp(2.2rem, 4.4vw, 4rem)` and
  `clamp(2.8rem, 7vw, 6.5rem)`, so they scale down faster than the name.
- Emphasis uses weight or colour of the same family. No serif.
- Both faces ship as a **generated Latin subset** cut to the characters the site prints (`tools/fonts.mjs`,
  `npm run fonts`, run by the build): 29 KB → 19 KB and 23 KB → 14 KB against the full Geist files, with
  `font-display: swap` and the sans preloaded. CLS measured by `npm run check:a11y` is 0 on every route.
  A character that is not in the subset falls back to the system sans, so new copy with an exotic glyph is
  a font rebuild, not a broken page.

## Shape

Interactive controls are pills. Media, panels and grids are square. Hairlines instead of cards.

## Layout

- Container `max-w-[87.5rem]` (1400px), gutters `px-4` mobile and `md:px-8`, 12-column grid from `md`
  (`md:grid-cols-12`).
- Sizes are in rem and the root is `max(100%, 1vw)`, so past 1600px wide (large screens, zoomed out) the
  page scales as a whole instead of shrinking into a strip. Hairlines stay in px.
- Every multi-column block collapses to one column below 768px.
- Home order: hero, statement, selected work, journey, experience, certifications, contact.
- Project page: title and 3D object, meta and overview, screenshot (only if real), **the case** (problem,
  approach, what it proved, what it cost), what I built, next project. The case is four sentences per
  project in `src/data.js`; `tools/data.check.mjs` refuses a result without a number and a source line.

## Motion

| Pattern | Where | Why |
| --- | --- | --- |
| Word mask rise, 60ms stagger | Headings | Sets reading order |
| Fade and 24px rise on enter | Blocks | Reveals content as it arrives |
| Scroll-scrubbed word opacity | Statement | Paces a long sentence |
| Pinned scroll with 3D path | Journey | One milestone at a time, path fills in cobalt |
| Curtain between routes | Page change | Ink rises on exit; the destination's colour lifts off on enter |
| Section wash | Background | Each section carries its own cool pastel |
| Hero parallax | Hero | Name drifts up and fades, the 3D form sinks and shrinks |
| Scroll-driven stack band | Below statement | Two rows slide opposite ways with the scroll |
| Object follows the active row | Selected work | The sticky 3D eases beside the hovered or centred project, kept within the list |
| Progress line | Top edge | Teal to indigo line tracking page scroll |
| Screenshot zoom | Project page | Grows from 88% as it reaches centre |
| Lenis smooth scroll, lerp 0.1 | Global | Even scroll speed for the pinned and scrubbed parts |

Easing `cubic-bezier(0.16, 1, 0.3, 1)`. Reduced motion turns all of it off, removes Lenis and draws
3D frames only on scroll.

## 3D

- One WebGL canvas behind the page; each 3D spot is a drei `View` into it.
- Three materials only: chrome, white clay, and the project's accent colour. Studio lighting from lightformers, no HDR download.
- Objects ease toward the pointer. Project pages allow drag to turn.

Each object loops a short story of what the project does. Entrances use ease-out
`cubic-bezier(0.23, 1, 0.32, 1)`, on-screen movement ease-in-out `cubic-bezier(0.77, 0, 0.175, 1)`
(`src/three/ease.js`, checked by `node src/three/ease.check.mjs`). Nothing appears by scaling from
zero or fading; things move into place. On project pages the entrance waits 0.9 s for the wipe.

Stories are anime.js timelines over a plain object that the frame loop reads (`useStory` in
`src/three/story.js`): an entrance plays once, then the story loops. Passing `still` holds the
loop at one chosen moment.

| Project | Object | Motion |
| --- | --- | --- |
| Hero | Liquid chrome form, three orbiting spheres | Surface ripples, spheres orbit, tilts to the pointer |
| Sign Setu | Curved chrome bridge, articulated signing hand inside a sign-window halo, sealed tablet | The hand raises and signs inside the glowing halo; three caption tiles arc across the bridge to light the sealed report tablet |
| Nexus | Round table, five differently shaped models | A question drops in and splits to every seat; each writes a card; cards turn face down and pass one seat on; debate beads cross the table; cards gather into a verdict gem |
| FinScrape | Clay globe dotted with events, chrome ring | Ring swings into orbit; event pillars rise and settle as the globe turns |
| AdapFit | HRV trace, recovery gauge, four decision pills | The trace runs into the gauge, the needle settles on that morning's score and its decision lifts; four mornings, one per decision |
| PocketDesk | Laptop, phone, QUIC relay | Commands go through the relay to the terminal, which types; a diff card comes back and is approved; desktop frames stream to the phone, whose screen becomes the desktop |
| CaseFiles | Three case files with their own seals, magnifier | An answer slip leaves one file for another; the magnifier reads its seal and a thread runs back to the file it came from |
| Ping | Two phones, a hand above each | Both hands close into the same V and lock; the six-digit check lights on both screens; the phones turn and the card crosses |
| RISC-VInjection | Chip with traces | Signals run in along traces, the die lifts, turns and seats |
| KeyRouter | Cloud with a TTL dial, chrome key, accent key | The real key slides into the cloud and stays; the gateway key turns out of the other side; requests arc over the cloud and change colour at the swap; replies stream back underneath; the dial drains and the key turns edge-on and retracts |
| Open-Board | Glass board with three message rows, file-lock clamp, four AI client nodes | Client nodes send @mention packets into the board, lighting up message rows while the lock clamp snaps onto the active path |
| PokéIO | 5x5 procedural chunk grid, split Poké-sphere core, three orbiting party orbs | Terrain tiles ripple in biome waves as the central sphere rotates and three party orbs orbit around the arena |
| Cooly (WARP Lane) | Glass WARP proxy tunnel with three rotating rings, parallel bypass rail, strict-mode gate | Traffic packets stream through the tunnel or bypass rail; strict-mode toggles the gate closed to force all traffic through the WARP lane |
| LobIQ | Order-by-order book on a dark engine plate, feed rail with a ring, playhead, two-row hash tablet | Messages run through the ring onto the queues as adds and cancels; the bids build and the micro-price leans to the ask; a buyer eats the best ask's queue and the paper order fills; the run's hash lights; the playhead rewinds, the session replays faster and the second hash comes out the same |

On the home page, switching projects is a turntable: the current object turns edge-on and the
next turns in from the other side, replaying its entrance, all inside the frame.

Reduced motion (for example Windows with "Animation effects" off) keeps each object's own story and the
colour washes, fades text in without sliding, crossfades pages, and drops pointer tilt, bobbing, parallax,
the sliding band (it wraps instead), the page wipe and smooth scrolling. Jolly's clips play at half
strength rather than stopping, and `npm run check:motion` asserts what must be still on a reduced-motion
browser: no Lenis on `<html>`, the statement's words at full opacity, the band with no transform, and the
project text present without the canvas.

## Load budget

Measured on the built site, not the dev server: `npm run build && node tools/size.mjs` sums `dist/assets/*.js`
and every tracked file under `public/`; `npm run check:a11y` reports LCP and CLS per route from a real
browser; the throttled rows come from `npm run lcp`, which the guard `npm run check:lcp` runs against the
same budget.

| Measure | Before m1.1 (379976e) | Now | Command |
| --- | --- | --- | --- |
| Total JS | 1,569 KB raw / 452 KB gzip | 1,580 KB raw / 459 KB gzip in **10 chunks** | `node tools/size.mjs` |
| JS on the first paint | everything | **250 KB (79 gzip)** `index` + 164 KB (54 gzip) shared | `node tools/size.mjs` |
| Deferred JS | — | `three` 1,030 KB (276 gzip), `Artifacts` 73 KB (25 gzip), `Home` 52 KB (19 gzip) | `npx vite build` output |
| Total CSS | 30 KB / 7 KB gzip | 28 KB / 7 KB gzip | `node tools/size.mjs` |
| `public/`, tracked | 1.69 MB | 1.54 MB | `node tools/size.mjs` |
| Fonts | 11 woff2 subsets, 160 KB | **2 files, 33 KB** (19 sans + 14 mono), cut to 111 glyphs | `npm run fonts` |
| Project screenshots | `worldfin.jpg` 134 KB, no widths, no `srcset` | `worldfin` 14 KB (640) + 34 KB (1280) WebP, `srcset`/`sizes`, declared 1280x800 | `npm run assets:images` |
| `jolly.glb` | 1,370 KB | 705 KB | `ls -l public/jolly.glb` |
| Home model downloads | `jolly.glb`, `hand-v.glb`, `studio-env.png` | `jolly.glb` + `studio-env.png` only | `npm run check:route` |
| Preloads in `index.html` | 2 (`jolly.glb`, `studio-env.png`) | 1 (the sans font) | `grep -c preload index.html` |
| LCP, unthrottled | — | 372–668 ms on `/`; 0 reported on `/work/nexus` (see note) | `npm run check:a11y` |
| LCP, Slow 4G at 4x CPU | `/` **15,972 ms**, `/work/nexus` **16,844 ms** | `/` **1,696–2,416 ms**, `/work/nexus` 1,556–1,704, `/notes` 1,400–1,620, `/resume` 1,552–1,608 | `npm run lcp` |
| CLS | — | **0** on all five routes | `npm run check:a11y` |

The 3D layer is 1,030 KB of JS plus a 705 KB model, and none of it gates the first paint: the canvas
mounts on `requestIdleCallback`, the routes and the 3D modules are `lazy`, and the model is fetched only
then. The LCP element is the hero name, which is text in the prerendered HTML.

The throttled column is the same profile the mobile budget is written for — Slow 4G (1.6 Mbps down, 750 kbps
up, 150 ms RTT) and a 4x CPU throttle on a Pixel 7 viewport, run by `tools/lcp.mjs` over four routes. Both
columns were measured with that one script against a build: the "before" is commit `379976e` built in a
worktree and served from its own `dist` (its `/work/:slug` route existed but was not prerendered, so the empty
fallback shell was what loaded — the 16.8 s is that shell plus the 1,046 KB `three` chunk arriving first).
The "after" is a range because the box is shared: repeat runs of the same build put `/` between 1,696 and
2,416 ms, so read the top of the range, not the best run. The budget in `tools/budget.json` is LCP < 2500 ms, CLS < 0.1,
TBT < 200 ms, JS < 300 KB gzip; `npm run check:lcp` fails when the worst throttled route crosses 2,500 ms,
when the largest element is a canvas or a video, or when a route's LCP has no text (a poster image counts).
`npm run lh` (Lighthouse 12, the same budget file) adds TBT and the performance score but does not finish
inside 15 minutes on this laptop, so the Lighthouse numbers on record — perf 0.42/0.47, LCP 6,573 / 6,443 ms,
TBT 8,551 / 3,371 ms — stay a cross-check from a different tool, not this table's source. The unthrottled
figures are a harness reading, not a phone reading. `/work/nexus` reports 0 ms there because its LCP element
is replaced by the route transition before the observer attaches — a harness limit, not a fast page.

## Screens

`screens/` holds viewport captures of the built site at 1440x900, 768 and 390x844, four scroll stops per
route, written by `npm run shots`. They are viewport frames rather than full pages because the home page
is taller than Chromium's 16,384 px capture limit. `npm run diff <before> <after>` compares two directories
and prints the mean difference per frame, which is how "the upgrade did not change the look" is checked.
