# Quarterly review

One sitting, once a quarter. Every row names the command that proves it, so the review is a measurement
and not a memory, and the pull request that closes it carries the output of each command.

| Subject          | Command                                                                        | What passing looks like                                                         |
| ---------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Claims           | `node tools/data.check.mjs`                                                    | every measured number in `src/data.js` still has a `claimSources` file and line |
| Numbers move     | open each `claimSources` entry and compare it to the number quoted on the page | the quoted number is the number in the repository                               |
| Budgets          | `npm run size`, then `npm run lh`                                              | both print within `tools/budget.json`, no budget line changed this quarter      |
| Links            | `npm run links`                                                                | every `github` and `live` URL answers, the resume PDF included                  |
| Dependencies     | `npm audit --audit-level=high`, then `npm outdated`                            | no high advisory; every outdated package either updated or given a reason       |
| Gate             | `npm run check`, `npm run check:browser`, `npm run test:e2e`                   | three green runs on the commit being reviewed                                   |
| Site and screens | `npm run shots design/screens/review`                                          | 360, 768 and 1440 match the design table and nothing overlaps                   |
| Content          | `npm run build`                                                                | one prerendered route per project in `src/data.js`, no warnings                 |

## Judgement calls

- A number that moved is a content change: update the bullet, the `claimSources` line and, if the design
  table quotes it, `design/DESIGN.md`.
- A budget that broke is a regression until proven otherwise. Raise it only with the previous commit
  measured beside the current one and the reason written down.
- A dependency that cannot move without a code change is a project, not a review item: open it with the
  failing check named.
