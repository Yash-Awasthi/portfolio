import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { INK } from '../tokens.js';
import { endFirst, wasPainted } from '../lib/paint';

const EASE = [0.16, 1, 0.3, 1];

// Route wrapper: a panel in the page's colour lifts off on enter; an ink panel rises on exit.
export function Page({ children, color = INK }) {
  // The first route of a load is already painted as HTML; see src/lib/paint.js. Snapshotted at mount:
  // an exiting route re-renders after the flag flips, and a changing `initial` restarts its animation.
  const [painted] = useState(wasPainted);
  useEffect(endFirst, []);
  return (
    <>
      <motion.main
        id="main"
        // no z-index: a stacking context here would trap Jolly's speech bubble under the canvas
        className="relative"
        // Mounted in its final state on a prerendered route: no fade in, and — importantly — a real
        // initial value rather than `false`, because a child that starts at `false` never reports its
        // exit complete to AnimatePresence, and the page being left would stay on screen at opacity 0
        // forever (measured: the old route held the DOM and the new one never mounted).
        initial={{ opacity: 1, y: 0 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: 0.25 } }}
        exit={{ opacity: 0, y: -16, transition: { duration: 0.4, ease: EASE } }}
      >
        {children}
      </motion.main>
      {/* The lift-off panel covers the whole viewport, so on a first load it would hide the text that is
          already on screen and hand the LCP to whatever is visible when it clears. Route changes only. */}
      {!painted && (
        <>
          <motion.div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-50 origin-top"
            style={{ backgroundColor: color }}
            initial={{ scaleY: 1 }}
            animate={{ scaleY: 0, transition: { duration: 0.7, ease: EASE } }}
            exit={{ scaleY: 0 }}
          />
          <motion.div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-50 origin-bottom bg-ink"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 0 }}
            exit={{ scaleY: 1, transition: { duration: 0.45, ease: EASE } }}
          />
        </>
      )}
    </>
  );
}

export function Reveal({ as = 'div', delay = 0, y = 24, className, children, ...props }) {
  const [painted] = useState(wasPainted);
  const M = motion[as];
  return (
    <M
      className={className}
      initial={painted ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...props}
    >
      {children}
    </M>
  );
}

// Heading whose words rise out of a clip mask, staggered.
export function Words({ text, as = 'h2', className, delay = 0, onLoad = false }) {
  const [painted] = useState(wasPainted);
  const M = motion[as];
  const words = text.split(' ');
  const trigger = onLoad ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.4 } };
  // An on-load heading is usually the largest thing on the page. A masked word rise keeps it clipped and
  // invisible until hydration, which handed LCP to the JS bundle (measured 4.1 s on Slow 4G). Paint it in
  // place and rise a few pixels instead: visible at first paint, still moving.
  if (onLoad) {
    return (
      <M className={className} initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: EASE, delay }}>
        {text}
      </M>
    );
  }
  // A masked word rise starts at opacity 0, so on an already-painted route it would hide the headline it
  // is supposed to introduce. Read it as written instead.
  if (painted) {
    return (
      <M
        className={className}
        initial={{ opacity: 1 }}
        variants={{ show: { opacity: 1, transition: { duration: 0.6, delay } } }}
        {...trigger}
      >
        {text}
      </M>
    );
  }
  return (
    <M className={className} initial="hide" {...trigger} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <span className="inline-block overflow-hidden py-[0.25em] -my-[0.25em] align-top">
            <motion.span
              className="inline-block"
              variants={{
                hide: { y: '130%' },
                show: { y: 0, transition: { duration: 1, ease: EASE, delay: delay + i * 0.06 } },
              }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </M>
  );
}
