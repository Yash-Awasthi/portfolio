import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';

// Lite mode exists for three readers: the one on a phone that heats up under a 3D scene, the one who
// asked the operating system for less motion, and the one who just wants the text. It is one switch that
// turns off the WebGL canvas, the smooth scrolling and every entrance animation, and it is remembered,
// because a preference that resets on every page is not a preference.
const KEY = 'lite';
const LiteContext = createContext({ lite: false, toggle: () => {}, reason: 'off' });

// A stored choice always wins; otherwise the machine decides. Asking for reduced motion is a decision
// already, and a phone reporting 4 cores or less is a machine that would rather not draw three.js.
const initial = () => {
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored === 'on') return { lite: true, reason: 'chosen' };
    if (stored === 'off') return { lite: false, reason: 'chosen' };
  } catch {
    // private mode, or storage disabled: fall through to the machine's own signals
  }
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = navigator.deviceMemory ?? 8;
  if (cores <= 4 || memory <= 2) return { lite: true, reason: 'hardware' };
  return { lite: false, reason: 'off' };
};

export function LiteProvider({ children }) {
  const reduce = useReducedMotion();
  const [state, setState] = useState(() =>
    typeof window === 'undefined' ? { lite: false, reason: 'off' } : initial(),
  );

  // Reduced motion turns Lite on by default, unless the reader explicitly chose otherwise with the toggle.
  const lite = state.reason === 'chosen' ? state.lite : reduce || state.lite;
  const reason = state.reason === 'chosen' ? 'chosen' : reduce ? 'motion' : state.reason;

  const toggle = useCallback(() => {
    setState((now) => {
      const current = now.reason === 'chosen' ? now.lite : reduce || now.lite;
      const next = !current;
      try {
        window.localStorage.setItem(KEY, next ? 'on' : 'off');
      } catch {
        // the switch still works for this page view; it just will not be remembered
      }
      return { lite: next, reason: 'chosen' };
    });
  }, [reduce]);

  // The document says which mode is on, so CSS can drop the grain and the canvas wrapper can be
  // skipped by layout without every component asking.
  useEffect(() => {
    document.documentElement.dataset.lite = lite ? 'on' : 'off';
  }, [lite]);

  const value = useMemo(() => ({ lite, toggle, reason }), [lite, toggle, reason]);
  return <LiteContext.Provider value={value}>{children}</LiteContext.Provider>;
}

export const useLite = () => useContext(LiteContext);
