// Shared by `tools/posters.mjs` (which captures the stills) and `tools/posters.check.mjs` (which enforces
// the budget). Kept apart from the capture script so importing the limits does not start a browser.
export const WIDTH = 480;
export const QUALITY = 72;
export const BUDGET = 28 * 1024; // per file, in bytes
