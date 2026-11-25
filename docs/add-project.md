# Adding a project

A project is one object in `PROJECTS` inside `src/data.js` plus the images it points at. Every page, card and meta tag is generated from that object, so the work is data first, then assets, then the gates below. Work from the repository root and run the steps in order; each step depends on the previous one.

You need a checkout with dependencies installed (`node_modules` present), Node 22 or newer, and the originals of the screenshots you plan to publish.

### 1. Put the originals in assets/work/

Copy the untouched screenshots or renders into `assets/work/`. Use lowercase kebab-case names with an image extension, for example `atlas-queue.png`. This directory holds the source material and is not served: nothing here ships, and nothing here may be referenced by a URL. Never put an original in `public/`, because everything under `public/` is copied to the live site byte for byte.

### 2. Append an object to PROJECTS in src/data.js

Open `src/data.js` and append one object to the `PROJECTS` array. The array order is the order on the home page, so put the project where you want it seen.

The rules the validator enforces:

- `slug` is kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`) and unique across `PROJECTS`. It becomes the route `/work/<slug>`, so it cannot change later without breaking links.
- `line` is the one-line claim, between 12 and 80 characters.
- `year` is four digits as a string.
- `stack` holds at least four strings.
- `github` and `live` are `https` URLs; `github` must point into the `Yash-Awasthi` account.
- `color` and `tint` are lowercase `#rrggbb` hex strings.
- `overview` is at least 80 characters; it is the project page's opening paragraph.
- `points` holds at least three bullets, each at least 30 and at most 220 characters, each ending in a full stop.
- Every number inside a point needs a source. `claimSources` maps the bullet index to `path/in/repo#L<line>`, for example `2: 'src/queue/worker.ts#L40-L88'`. A bullet with a number and no source fails the validator.
- `story` carries `problem`, `approach`, `result` and `tradeoff` (each at least 40 characters) plus `source`. `result` must state a number and is capped at 220 characters. `source` uses the same `path#L<line>` shape.
- `shape` selects the 3D form used on the card and poster.
- Optional: `image` is `/work/<name>` with no extension, and it requires `imageAlt` of at least 10 characters.

A realistic object, with a sourced number on the second bullet:

```js
  {
    slug: 'atlas-queue',
    name: 'Atlas Queue',
    line: 'Durable job runner for small teams',
    year: '2026',
    stack: ['TypeScript', 'PostgreSQL', 'Redis', 'Docker'],
    github: 'https://github.com/Yash-Awasthi/atlas-queue',
    live: 'https://atlas-queue.onrender.com',
    shape: 'council',
    color: '#2f6f5e',
    tint: '#e0efe9',
    overview:
      'Atlas Queue runs background jobs for small teams without a cluster to operate. Jobs live in PostgreSQL, retries are scheduled in Redis, and the worker ships as one container, so a single machine is enough to run it and a second worker is the whole scale-out story.',
    points: [
      'Claims a job with a row lock and a lease, so a crashed worker cannot strand work.',
      'Retries failed jobs with exponential backoff and holds 12 concurrent workers per instance.',
      'Keeps every attempt, payload and error in PostgreSQL for a searchable run history.',
    ],
    claimSources: {
      1: 'src/queue/worker.ts#L40-L88',
    },
    story: {
      problem:
        'A job runner that crashes mid-batch leaves rows half-done and nobody knows which ones will run again.',
      approach:
        'Every job is claimed under a row lock with a lease, retries are scheduled in Redis, and a dead worker loses its lease instead of its work.',
      result:
        'One container drains the queue at 12 concurrent workers, and a killed process leaves no job stuck in flight.',
      source: 'src/queue/worker.ts#L40-L88',
      tradeoff:
        'Leases add a heartbeat write per running job, so very short jobs pay more in bookkeeping than they save.',
    },
    image: '/work/atlas-queue',
    imageAlt: 'Atlas Queue run history with retry and lease columns',
  },
```

### 3. Images: point image at the files, then generate them

Set `image` to `'/work/<name>'` with no extension, or leave it off when the project has no screenshot. Put the original in `assets/work/` under the same name. Then generate the WebP widths from the originals with `npm run assets:images`:

```sh
npm run assets:images
```

Then verify the result, the manifest and the byte budget with `node tools/images.check.mjs`:

```sh
node tools/images.check.mjs
```

If a file is over budget, recompress the original rather than lowering the budget.

### 4. Validate the data

Run the schema validator with `node tools/data.check.mjs`, which also enforces the claim-source rule:

```sh
node tools/data.check.mjs
```

Run the image validator as well with `node tools/images.check.mjs`, because step 3 may have changed the files it reads:

```sh
node tools/images.check.mjs
```

Fix every reported line before moving on. A validation failure is a data bug, not a build bug.

### 5. Build

```sh
npm run build
```

The build command is `npm run build`. It writes `dist/` and the project's static HTML for `/work/<slug>`. Confirm the new route exists in the output before taking screenshots, because the screenshot tool serves the built site.

### 6. Screenshot and look at it

Capture viewport frames at the three widths the site supports with `node tools/shots.mjs`:

```sh
node tools/shots.mjs
```

If the project uses a 3D shape, regenerate the poster for that shape with `node tools/posters.mjs`:

```sh
node tools/posters.mjs
```

Open the new `/work/<slug>` page and the home page by eye at desktop and mobile width. Check the card, the hero, the bullets and the poster; a passing gate does not prove the layout reads well.

### 7. PR checklist

Before opening a pull request, all of these must hold:

- `npm run check:unit` passes. It runs the format check and every unit gate, including the data and image validators.
- `npm run check:browser` passes. It runs the accessibility, keyboard, motion, route, print, lite, sections and shortcut checks against the built site.
- `node tools/links.mjs` passes, so no internal or external link in the built site is dead.
- The plan row for this work is ticked `- [x]` and carries a `verified-here` line naming the command that was run and its output.
- The new page makes no new third-party request. Fonts, images and scripts are self-hosted.
- No asset is over its budget, and the data validator's sourced-number count did not drop.
- Evidence is attached to the pull request: the screenshot frames, the build output and the validator output.
