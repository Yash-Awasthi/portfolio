// The 3D layer, behind a door that lite mode never opens. `src/pages/*` and `src/App.jsx` import from here
// instead of from `three/*` directly. Two things matter here and both are measured by
// `tools/lite.check.mjs`:
//
//   1. `lazy()` keeps the three.js graph (1,030 KB of chunk plus the 705 KB model) out of the page's own
//      chunk, so it is fetched when something renders, not when the page module is parsed.
//   2. The gate returns null before mounting the lazy component in lite mode, because mounting is what
//      triggers the fetch — a hidden canvas would still cost a megabyte.
import { Suspense, lazy } from 'react';
import { useLocation } from 'react-router';
import { useLite } from '../lib/lite';

const Inner = {
  Stage: lazy(() => import('./Stage').then((m) => ({ default: m.Stage }))),
  Scene: lazy(() => import('./Stage').then((m) => ({ default: m.Scene }))),
  Artifact: lazy(() => import('./Artifacts').then((m) => ({ default: m.Artifact }))),
  SwapArtifact: lazy(() => import('./Artifacts').then((m) => ({ default: m.SwapArtifact }))),
  Jolly: lazy(() => import('./Jolly').then((m) => ({ default: m.Jolly }))),
  JourneyPath: lazy(() => import('./JourneyPath').then((m) => ({ default: m.JourneyPath }))),
};

// The canvas is decoration and stays out of the accessibility tree. A reader who never sees it gets the
// equivalent in one sentence, rendered before the canvas so it arrives in the same order as the picture.
// Only project pages need it: the home hero states its own scene in Home.jsx.
function SceneNote() {
  const { pathname } = useLocation();
  if (!/^\/work\/[^/]+\/?$/.test(pathname)) return null;
  return (
    <p className="sr-only">
      The 3D model on this page is decoration. Everything it stands for is in the text below: what the project does,
      what it proved and what it cost.
    </p>
  );
}

const gated = (name) => {
  const Component = Inner[name];
  function Gated(props) {
    const { lite } = useLite();
    if (lite) return null;
    return (
      <>
        {name === 'Scene' && <SceneNote />}
        <Suspense fallback={null}>
          <Component {...props} />
        </Suspense>
      </>
    );
  }
  Gated.displayName = `Gated(${name})`;
  return Gated;
};

export const Stage = gated('Stage');
export const Scene = gated('Scene');
export const Artifact = gated('Artifact');
export const SwapArtifact = gated('SwapArtifact');
export const Jolly = gated('Jolly');
export const JourneyPath = gated('JourneyPath');
