# Jolly source

Everything needed to rebuild and edit the 3D Jolly in `public/jolly.glb` (a fan tribute, not affiliated with Meta).

| File              | Does                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------- |
| `jolly.blend`     | The working scene (rig, face shape keys, 20 animation actions)                          |
| `jolly_build.py`  | Body, hood face opening, arms with mitten thumbs, legs, eyes                            |
| `jolly_face.py`   | Face morph targets: blink, happy arc, sleepy, wide, shy, mouth open, "o", pout, tongue  |
| `jolly_export.py` | Rig, hand weights, AO bake, fur attribute (R density, G length, B AO), first GLB export |
| `jolly_anim.py`   | The authored clips and the final GLB export with animations and morph targets           |
| `rebuild.py`      | Runs all four in order                                                                  |
| `compress.mjs`    | Quantizes and re-compresses `public/jolly.glb` after a rebuild (`npm run assets:jolly`) |

## Rebuild

Needs Blender 5.x. In Blender's Scripting tab:

```python
import sys; sys.path.insert(0, r"C:/path/to/portfolio/tools/jolly")
import rebuild; rebuild.run()
```

This overwrites `public/jolly.glb` (about 1.4 MB from Blender alone; keep it under 2 MB). Then shrink it:

```bash
npm run assets:jolly
```

That is `tools/jolly/compress.mjs`: quantized vertex attributes (position 14 bits, normal 10, weights 8,
colour 8) plus `EXT_meshopt_compression`, which takes the model from 1.4 MB to 705 KB with the nodes,
skins, morph targets and all 22 clips intact. Confirm with `node src/three/jolly.check.mjs`.

Clip lengths must match `CLIPS` in
`src/three/jollyMind.js`, which the web code reads, and bone poses use the web model frame
(x right, y up, z toward the viewer), the same as `pose()` in `src/three/Jolly.jsx`.

The web side lives in `src/three/Jolly.jsx` (fur shells, clip player, physics) and `src/three/jollyMind.js`
(behaviour); check the behaviour with `node src/three/jollyMind.check.mjs`.
