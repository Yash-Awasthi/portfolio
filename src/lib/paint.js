// Whether the text on screen was already painted by the browser before this render.
//
// The prerenderer writes real markup for every route, so on a first load the headline is on screen before
// any script runs. Animating it in from `opacity: 0` therefore does not add a flourish, it *removes* text
// that was already there — and it pushes the largest contentful paint back to hydration. A route reached by
// a click has no HTML on screen yet, so it is free to animate.
//
// `first` is true for the first route of a document (server render, then the hydration render) and flipped
// after that route has committed. tools/prerender.mjs resets it between routes.
let first = true;

export const wasPainted = () => first;
export const endFirst = () => {
  first = false;
  // A prerendered link is a plain <a> until React has hydrated: announcing the moment is what lets a test
  // (and a reader with a slow connection) tell "the page is painted" from "the page responds".
  if (typeof document !== 'undefined') document.documentElement.dataset.hydrated = 'true';
};
export const resetPaint = () => {
  first = true;
};
