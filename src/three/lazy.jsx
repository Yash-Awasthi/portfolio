// The 3D layer. `src/pages/*` and `src/App.jsx` import from here instead of from `three/*` directly, so
// `lazy()` keeps the three.js graph (1,030 KB of chunk plus the 705 KB model) out of the page's own chunk:
// it is fetched when something renders, not when the page module is parsed.
import { Suspense, lazy } from 'react';
import { useLocation } from 'react-router';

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
