// Frame-time monitor for the 3D layer. It keeps a rolling view of rAF deltas and publishes a
// quality tier (1 fine, 0.75 reduced, 0.5 minimum) so the canvas can lower its pixel ratio instead
// of dropping frames. No React, and no window/document at module scope: the prerenderer imports
// this tree in Node, where neither exists.
//
// Tuning: pass options to start(), or set `window.__framesConfig` before the canvas mounts. The
// default is deliberately conservative, because one stutter is not a slow machine: p90 has to stay
// over 33 ms (30 fps) for two seconds before anything is given up.

export const TIERS = Object.freeze([1, 0.75, 0.5]);

export const DEFAULT_OPTIONS = Object.freeze({
  warmup: 30, // first frames include mounting and shader work, not the steady state
  windowSize: 120, // rolling frames kept for the median and p90
  degradeMs: 33, // p90 above this (slower than 30 fps) starts the degrade clock
  degradeFor: 2000, // ms the slow condition has to hold before a step down
  restoreMs: 22, // p90 below this (faster than ~45 fps) starts the restore clock
  restoreFor: 4000, // ms the fast condition has to hold before a step up
});

const idle = () => ({ tier: 1, frames: 0, median: 0, p90: 0 });

let running = false;
let frame = 0;
let seen = 0;
let last = 0;
let tierIndex = 0;
let slowSince = 0;
let fastSince = 0;
let options = DEFAULT_OPTIONS;
let samples = [];
let stats = idle();
const listeners = new Set();

const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;

function evaluate(now) {
  const sorted = [...samples].sort((a, b) => a - b);
  stats = {
    tier: TIERS[tierIndex],
    frames: samples.length,
    median: percentile(sorted, 0.5),
    p90: percentile(sorted, 0.9),
  };

  let moved = false;
  if (stats.p90 > options.degradeMs) {
    fastSince = 0;
    if (!slowSince) slowSince = now;
    else if (now - slowSince >= options.degradeFor && tierIndex < TIERS.length - 1) {
      tierIndex += 1;
      slowSince = now;
      moved = true;
    }
  } else if (stats.p90 < options.restoreMs) {
    slowSince = 0;
    if (!fastSince) fastSince = now;
    else if (now - fastSince >= options.restoreFor && tierIndex > 0) {
      tierIndex -= 1;
      fastSince = now;
      moved = true;
    }
  } else {
    slowSince = 0;
    fastSince = 0;
  }

  if (!moved) return;
  stats.tier = TIERS[tierIndex];
  if (typeof document !== 'undefined') document.documentElement.dataset.frames = String(stats.tier);
  for (const listener of listeners) listener(quality());
}

function tick(now) {
  if (!running) return;
  const delta = now - last;
  last = now;
  // A hidden tab pauses rAF, and the first delta when it wakes is minutes long; it says nothing
  // about how fast the page draws.
  if (delta > 0 && delta < 500) {
    seen += 1;
    if (seen > options.warmup) {
      samples.push(delta);
      if (samples.length > options.windowSize) samples.shift();
    }
    // Below ~20 samples a p90 is one bad mount frame, not a trend; at 60 fps that is a third of a
    // second, and the 2 s hysteresis still decides whether anything moves.
    if (samples.length >= Math.min(options.windowSize, 20)) evaluate(now);
  }
  frame = window.requestAnimationFrame(tick);
}

export function stop() {
  running = false;
  if (typeof window !== 'undefined' && frame) window.cancelAnimationFrame(frame);
  frame = 0;
}

// Starts the monitor once. Safe to call in Node: it becomes a no-op.
export function start(overrides = {}) {
  if (running || typeof window === 'undefined') return stop;
  const local = window.__framesConfig && typeof window.__framesConfig === 'object' ? window.__framesConfig : {};
  options = { ...DEFAULT_OPTIONS, ...local, ...overrides };
  running = true;
  seen = 0;
  tierIndex = 0;
  slowSince = 0;
  fastSince = 0;
  samples = [];
  stats = idle();
  if (typeof document !== 'undefined') document.documentElement.dataset.frames = '1';
  last = performance.now();
  // The callback that follows only supplies the first timestamp; deltas start after it.
  frame = window.requestAnimationFrame((now) => {
    last = now;
    frame = window.requestAnimationFrame(tick);
  });
  return stop;
}

export const quality = () => ({ ...stats });

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
