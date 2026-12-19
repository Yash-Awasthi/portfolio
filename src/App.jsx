import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { ReactLenis } from 'lenis/react';
import { Nav } from './components/Nav';
import { useScrollTo } from './lib/lenis';
import { useLite } from './lib/lite';
import { tint, useScrollWash } from './lib/tint';
import { ACCENT, PROJECT_COLOURS } from './tokens.js';
import { Stage } from './three/lazy';

// Everything 3D and every page arrives after the first paint. The hero text is the thing a reader is
// waiting for, and three.js plus the artefact stories are 276 KB gzip of it; the canvas mounts on idle
// anyway, so the chunk lands while the text is already on screen.
const Home = lazy(() => import('./pages/Home'));
const Project = lazy(() => import('./pages/Project'));
const Notes = lazy(() => import('./pages/Notes'));
const Resume = lazy(() => import('./pages/Resume'));
const Experience = lazy(() => import('./pages/Experience'));
const Certifications = lazy(() => import('./pages/Certifications'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  const reduce = useReducedMotion();
  // Lite mode is the same decision as reduced motion, taken by the reader instead of the system: no
  // smooth scroll, and the lazy Stage below is never even imported, so three.js is not downloaded.
  const { lite } = useLite();
  // The prerenderer renders this tree in Node, where lenis has no window to listen to and no server
  // snapshot to hand React: the markup it writes is the same with or without the smooth scroller.
  const server = typeof window === 'undefined';
  return reduce || lite || server ? (
    <Site />
  ) : (
    <ReactLenis root options={{ lerp: 0.1 }}>
      <Site />
    </ReactLenis>
  );
}

// The route chunks are tiny next to three.js, but a click that has to fetch one shows a blank frame
// between the exit panel and the next page. Fetching them once the browser is idle removes that wait.
// Not in lite mode: the project page pulls drei, and lite promises no three.js until a project is opened.
const ROUTES = [
  () => import('./pages/Home'),
  () => import('./pages/Project'),
  () => import('./pages/Notes'),
  () => import('./pages/Resume'),
];

function Site() {
  const location = useLocation();
  const scrollTo = useScrollTo();
  const toTop = () => !window.location.hash && scrollTo('top', true);
  useScrollWash(location.pathname);
  const { lite } = useLite();
  useEffect(() => {
    if (lite) return undefined;
    const warm = () => ROUTES.forEach((load) => load().catch(() => {}));
    const id = window.requestIdleCallback
      ? window.requestIdleCallback(warm, { timeout: 4000 })
      : setTimeout(warm, 2500);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [lite]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <motion.div aria-hidden className="fixed inset-0 -z-10" style={{ backgroundColor: tint }} />
      <Progress />
      <Stage />
      <Nav />
      <Suspense fallback={null}>
        <AnimatePresence mode="wait" onExitComplete={toTop}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/work/:slug" element={<Project />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/certifications" element={<Certifications />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </Suspense>
      <div className="grain" aria-hidden />
    </>
  );
}

const BAR = `linear-gradient(90deg, ${PROJECT_COLOURS.finscrape.accent}, ${ACCENT}, ${PROJECT_COLOURS.pocketdesk.accent})`;

function Progress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-40 h-[0.1875rem] origin-left"
      style={{ scaleX, backgroundImage: BAR }}
    />
  );
}
