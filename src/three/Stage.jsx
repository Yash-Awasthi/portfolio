import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { View, PerspectiveCamera } from '@react-three/drei';
import { canRender3D } from './support';
import { useLite } from '../lib/lite';
import { start, subscribe } from '../lib/frames';

// A buffer past the GPU's limits is silently shrunk and every View lands off its box (zooming far
// out does this), so the pixel ratio drops to keep it under 4096Â² pixels and 8192 a side.
const pixelRatio = () => {
  // The prerenderer renders this tree in Node, where a window does not exist; the canvas never mounts there.
  if (typeof window === 'undefined') return 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  return Math.min(Math.max(window.devicePixelRatio, 2), 2.5, 4096 / Math.sqrt(w * h), 8192 / Math.max(w, h));
};

// A driver that refuses a context throws while the canvas mounts; without this the whole page (hero
// text included) would unmount with it.
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// One WebGL context for the whole site; every 3D spot is a View drawn into it. It is created only
// once the browser is idle and only where a context can exist, so it never delays the first paint and
// a browser without WebGL still gets the whole page.
export function Stage() {
  const [live, setLive] = useState(false);
  const [base, setBase] = useState(pixelRatio);
  const [tier, setTier] = useState(1);
  useEffect(() => {
    const on = () => setBase(pixelRatio());
    window.addEventListener('resize', on);
    const up = () => setLive(canRender3D());
    const id = window.requestIdleCallback ? window.requestIdleCallback(up, { timeout: 2500 }) : setTimeout(up, 1200);
    return () => {
      window.removeEventListener('resize', on);
      if (window.cancelIdleCallback) window.cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, []);
  // The scene lowers its pixel ratio rather than dropping frames: 1 -> 0.75 -> 0.5, and the monitor
  // only moves after the conditions hold for seconds. It never reaches a tier that stops drawing.
  useEffect(() => {
    if (!live) return undefined;
    const onTier = (q) => setTier(q.tier);
    const off = subscribe(onTier);
    const stopMonitor = start();
    return () => {
      off();
      stopMonitor();
    };
  }, [live]);
  // Views render into a tunnel until <View.Port /> exists, so their 3D waits with the canvas
  if (!live) return null;
  return (
    <Guard>
      <Canvas
        // decoration only: the page text carries the meaning, so the canvas stays out of the a11y tree
        aria-hidden
        className="!fixed inset-0 !pointer-events-none"
        style={{ position: 'fixed', zIndex: 2 }}
        eventSource={typeof document === 'undefined' ? undefined : document.getElementById('root')}
        // base already honours the 4096/8192 pixel caps; the tier only ever scales it down.
        dpr={base * tier}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // the error check reads link status, which waits on the compile and blocked the page for ~1s
          gl.debug.checkShaderErrors = import.meta.env.DEV;
          // One drawn frame means every poster can go; before it, they are the only picture the reader
          // has. Two rAFs: the first frame of a fresh context is not always the one on screen.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              document.documentElement.dataset.stage = 'live';
            }),
          );
        }}
      >
        <View.Port />
      </Canvas>
    </Guard>
  );
}

// Studio reflections, baked from the old Lightformer rig: the top half holds RGB mantissas, the bottom
// half the exponent. Filtering it at load needed a shader whose compile froze the page for ~0.3 s.
let studio;
function loadStudio() {
  studio ??= new Promise((ok, fail) => {
    const im = new window.Image();
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = '/studio-env.png';
  }).then((im) => {
    const w = im.width;
    const h = im.height / 2;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h * 2;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0);
    const px = ctx.getImageData(0, 0, w, h * 2).data;
    const out = new Uint16Array(w * h * 4);
    const half = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const k = 2 ** (px[((h + y) * w + x) * 4] - 128) / 255;
        const o = ((h - 1 - y) * w + x) * 4;
        out[o] = half(px[i] * k);
        out[o + 1] = half(px[i + 1] * k);
        out[o + 2] = half(px[i + 2] * k);
        out[o + 3] = half(1);
      }
    }
    const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    // half-float equirectangular environment: CubeUVReflectionMapping is not a public export in three 0.187
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  });
  return studio;
}

// Lights `scene` with the studio, then compiles `object` without blocking the main thread.
export function compileLit(gl, object, camera, scene) {
  return loadStudio().then((t) => {
    scene.environment = t;
    return gl.compileAsync(object, camera, scene);
  });
}

// Starts from a sphere of `radius`, then frames the measured content as tightly as it has been seen
// to reach (entrances and swings included): it fills the view and is never cut.
const BOX = new THREE.Box3();
const PART = new THREE.Box3();
// Box3.setFromObject, except that a subtree flagged `userData.noFit` is skipped: Jolly's skinned meshes
// carry bind-pose boxes a unit below him, which fitted the camera to twice his height. He brings a
// box of his own largest pose instead.
function measure(o) {
  if (o.userData.noFit) return;
  if (o.isMesh) {
    if (o.boundingBox !== undefined) {
      if (o.boundingBox === null) o.computeBoundingBox();
      PART.copy(o.boundingBox);
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      PART.copy(o.geometry.boundingBox);
    }
    BOX.union(PART.applyMatrix4(o.matrixWorld));
  }
  for (const child of o.children) measure(child);
}
function Fit({ radius, target, pad }) {
  const camera = useThree((st) => st.camera);
  const size = useThree((st) => st.size);
  const need = useRef(0);
  const tick = useRef(0);
  const seen = useRef(false);
  const aspect = useRef(0);
  useLayoutEffect(() => {
    const v = THREE.MathUtils.degToRad(camera.fov) / 2;
    const h = Math.atan(Math.tan(v) * (size.width / size.height));
    need.current = radius / Math.sin(Math.min(v, h));
    seen.current = false;
    camera.position.set(0, 0, need.current);
    camera.updateProjectionMatrix();
  }, [camera, size, radius]);
  // Measuring is every tenth frame, but the camera eases every frame, and the first measurement snaps:
  // easing only on measuring frames took seconds to settle, so the hero plush visibly shrank after load.
  useFrame((_, dt) => {
    const g = target.current;
    if (!g || !g.parent.visible) return;
    if (seen.current) {
      camera.position.set(0, 0, camera.position.z + (need.current - camera.position.z) * (1 - Math.exp(-dt * 8)));
    }
    // measure only once the content is shown, with fresh matrices
    if (seen.current && ++tick.current % 10) return;
    g.updateWorldMatrix(true, true);
    BOX.makeEmpty();
    measure(g);
    if (BOX.isEmpty()) return;
    // `size` is the box at mount; View resets the camera's aspect to the live box every frame
    const fresh = !seen.current || camera.aspect !== aspect.current;
    aspect.current = camera.aspect;
    const v = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const x = Math.max(Math.abs(BOX.min.x), Math.abs(BOX.max.x));
    const y = Math.max(Math.abs(BOX.min.y), Math.abs(BOX.max.y));
    const want = (Math.max(y / v, x / (v * camera.aspect)) + BOX.max.z) * pad;
    if (fresh || want > need.current) need.current = want;
    if (!seen.current) camera.position.set(0, 0, need.current);
    seen.current = true;
  });
  return null;
}

// `bare` drops the default lights for content that brings its own and marks itself ready (Jolly).
// `data-ready` on the box is what retires the poster beside it, so the still holds until this scene
// can actually be seen rather than until the shared canvas exists.
export function Scene({ className, style, children, fov = 35, radius = 1.9, pad = 1.04, bare = false, ...props }) {
  const content = useRef();
  const [ready, setReady] = useState(false);
  // A View needs the one canvas; in lite mode there is none, and drei's View would throw rather than
  // shrug. Every page mounts its 3D through this function, so the guard belongs here and once.
  const { lite } = useLite();
  if (lite) return null;
  return (
    <View className={className} style={style} data-ready={ready && !bare ? '' : undefined} {...props}>
      <PerspectiveCamera makeDefault position={[0, 0, 6]} fov={fov} />
      <Fit radius={radius} target={content} pad={pad} />
      {!bare && <ambientLight intensity={0.4} />}
      {!bare && <directionalLight position={[3, 5, 4]} intensity={1.2} />}
      <Compiled target={content} onReady={() => setReady(true)}>
        {children}
      </Compiled>
    </View>
  );
}

// Content stays hidden until its shaders finish compiling in the background; drawing it first
// compiled them on the main thread and froze the page.
function Compiled({ target, children, onReady }) {
  const [ready, setReady] = useState(false);
  const { gl, camera, scene } = useThree();
  const compile = () =>
    compileLit(gl, target.current, camera, scene).then(() => {
      setReady(true);
      onReady?.();
    });
  return (
    <group visible={ready}>
      <group ref={target}>
        <Suspense fallback={null}>
          {children}
          <OnMount run={compile} />
        </Suspense>
      </group>
    </group>
  );
}

// Inside Suspense this runs once every sibling has loaded.
export function OnMount({ run }) {
  const once = useRef(run);
  useEffect(() => {
    once.current();
  }, []);
  return null;
}
