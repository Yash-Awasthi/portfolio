# Runbook

What to do when the site or its gate breaks. Every command runs from the repository root on Node 22 or
later. Only the rollback step needs an account: the Vercel project.

## The build fails in CI

1. Open the `checks` job and read the first failing step. `npm run check` is lint, then `check:unit`,
   then the build, then `node tools/meta.check.mjs`, so the first red line names the unit that failed.
2. Run the same command locally and fix the cause, not the check. A failing `data.check.mjs` means
   `src/data.js` disagrees with itself or with a claim source; a failing `tokens.check.mjs` means a
   generated file is stale and `npm run tokens` regenerates it.
3. Push the fix to the same branch and let CI rerun. Do not merge on a red gate and do not rerun the job
   hoping for a different answer: every check except the browser walks is deterministic.

## A Lighthouse budget fails

`npm run lh` prints the measured value beside the budget it broke and exits 1. Budgets live in
`tools/budget.json` and `lighthouserc.json` is generated from them, so change the source, never the
generated file. Re-measure the commit before the regression before raising a number, and record the
reason in `design/DESIGN.md` under the load budget.

## A preview deploy is broken

1. Open the preview URL from the pull request and the Vercel build log for that deployment.
2. A build failure in the log is the first section; a build that passed but renders wrong is next.
3. Check the origin. Canonical, `og:url`, `og:image` and `sitemap.xml` are absolute and read
   `SITE_URL`; `node tools/meta.check.mjs` fails on an unfilled placeholder or a missing card.
4. Reproduce on the build with `npm run check:browser`, then `npm run test:e2e`.

## DNS or a Vercel incident

1. Check https://www.vercel-status.com/ before changing anything.
2. Do not redeploy during an incident. A new deployment does not fix the platform and replaces the
   previous good one in the history you may need.
3. If the status page is green and the site is down, roll back to the last good deployment.
4. If the domain itself does not resolve, check the DNS records in the Vercel project settings and at
   the registrar, in that order.

## A project link dies

`npm run links` checks every outbound project URL, the resume PDF and the LinkedIn link. A 404 means the
repository moved or the project is gone:

- moved: update `github` or `live` in `src/data.js`, rebuild, and let the weekly job confirm it;
- gone: remove the entry, its screenshot and its row in `design/DESIGN.md`. `data.check.mjs` fails while
  a route has no data, `images.check.mjs` fails while an image has no project.

## Rollback

Vercel keeps every deployment. In the dashboard: Deployments, pick the last good one, Promote to
Production. From a checkout with the project linked:

    npx vercel rollback

Then load the home page and one project page on the production URL and run `npm run links`.
