// The prerenderer's stand-in for `motion/react`. Only the SSR build uses it (see vite.config.js).
//
// Home asks motion for scroll positions, and `useScroll` needs a `getServerSnapshot` React does not get,
// so the whole route failed to render. Rather than teach every component a server branch, the server gets
// the parts of motion that make markup: elements without animation props, and scroll values pinned at
// their resting position — which is exactly the state a reader with JS off should see.
import { createElement, Fragment } from 'react';

const DROP = new Set([
  'initial',
  'animate',
  'exit',
  'whileInView',
  'whileHover',
  'whileTap',
  'whileFocus',
  'whileDrag',
  'viewport',
  'transition',
  'variants',
  'layout',
  'layoutId',
  'drag',
  'dragConstraints',
  'onAnimationComplete',
  'custom',
]);

// transform-only style keys; anything else (`opacity`, `color`) is a real CSS property and is kept
const MOTION_STYLE = new Set([
  'x',
  'y',
  'z',
  'scale',
  'scaleX',
  'scaleY',
  'rotate',
  'rotateX',
  'rotateY',
  'skew',
  'transformPerspective',
]);

function plain(tag) {
  return function Static({ children, style, ...props }) {
    for (const key of Object.keys(props)) if (DROP.has(key)) delete props[key];
    const clean = style
      ? Object.fromEntries(Object.entries(style).filter(([key]) => !MOTION_STYLE.has(key)))
      : undefined;
    return createElement(tag, clean ? { style: clean, ...props } : props, children);
  };
}

export const motion = new Proxy({}, { get: (_target, tag) => plain(tag) });

export const AnimatePresence = ({ children }) => createElement(Fragment, null, children);

export const useReducedMotion = () => false;
export const useSpring = (value) => value;
export const useTransform = () => 0;
export const useMotionValueEvent = () => {};
export const useScroll = () => ({ scrollX: 0, scrollY: 0, scrollXProgress: 0, scrollYProgress: 0 });

// tint.js builds a scroll-driven tint from a motion value; on the server it is a constant.
export const motionValue = (value) => value;
