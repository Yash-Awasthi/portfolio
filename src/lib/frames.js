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
  // The first frames include mounting and shader work, so they are not the steady state. The warm-up is
  // measured in time rather than frames: on a machine that draws at two frames a second, a 30-frame
  // warm-up would take fifteen seconds and the monitor would never reach its first decision.
  warmupMs: 700,
  windowSize: 120, // rolling frames kept for the median and p90
  // A hidden tab pauses rAF, and the first delta when it wakes is minutes long; it says nothing about
  // how fast the page draws. A few seconds is different: that is a frame the machine really took, and
  // dropping it would hide the slowest machines from the monitor entirely.
  maxDeltaMs: 10000,
  degradeMs: 33, // p90 above this (slower than 30 fps) starts the degrade clock
  degradeFor: 2000, // ms the slow condition has to hold before a step down
  restoreMs: 22, // p90 below this (faster than ~45 fps) starts the restore clock
  restoreFor: 4000, // ms the fast condition has to hold before a step up
});

const idle = () => ({ tier: 1, frames: 0, median: 0, p90: 0 });

let running = false;
let frame = 0;
let startedAt = 0;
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
  if (delta > 0 && delta < options.maxDeltaMs) {
    if (now - startedAt >= options.warmupMs) {
      samples.push(delta);
      if (samples.length > options.windowSize) samples.shift();
      // A decision on every frame after the warm-up, because the hysteresis below is what separates a
      // stutter from a slow machine: it needs the condition to hold for two seconds, which a single bad
      // frame cannot do once the rolling window is full.
      if (samples.length) evaluate(now);
    }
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
  startedAt = performance.now();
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
