# Privacy

The site makes one promise: it does not watch you. There is no analytics, no
cookie, and no request to another origin. Fonts are the only asset that would
normally come from a third party, and they are self-hosted instead: the build
subsets the Geist and Geist Mono files from the `@fontsource-variable` packages
into `public/fonts/*.woff2`, and the stylesheet asks for `/fonts/...` on the same
origin as the page.

## How it is checked

`tools/privacy.check.mjs` measures the promise rather than restating it. After
`npm run build`, run:

```
node tools/privacy.check.mjs
```

The tool walks `dist/` for every `index.html`, so the list of routes comes from
the build and not from a hand-written list. It starts the same server the other
browser checks use (`tools/serve.mjs`, including the Content-Security-Policy
from `vercel.json`), opens Chromium once, and loads every route in a fresh
browser context. While each page loads it records every request and every
`Set-Cookie` response header, waits 1500 ms past the load event so the 3D layer
has mounted, then reads the context's cookies. A request passes only if its
origin is the local server, or if it is a `data:`, `blob:` or `about:` URL,
which never leave the machine. The check fails on any other origin, on any
cookie, on a route document that is not 2xx or 3xx, and on an empty route list.

## Measured result

Run on 2026-11-26 against the build at that date: 14 routes, 228 requests, every
request same-origin and no cookie set anywhere.

```
ok /work/risc-v-injection  17 requests  0 third-party  0 cookies
privacy ok (14 routes, 228 requests, every one same-origin; 0 cookies)
```

The home page is the busiest route at 20 requests; the lightest pages make 13.
All of them stay on the server that served the HTML.

## What would falsify it

The promise breaks the moment the network panel shows a new host, an analytics
or tag-manager script, a font or image served from a CDN, or any `Set-Cookie`
header. The check fails the same way: one request to another origin, one cookie
in the context, or a document that does not answer 2xx or 3xx. Adding a service,
a widget or a remote font means changing this document and the gate in the same
commit, not after the fact.
