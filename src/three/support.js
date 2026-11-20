// A browser without WebGL must still get the whole page: the hero text, the project list, the links.
// The 3D layer is decoration, so it mounts only when a context can actually be created.
export function canRender3D() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return !!gl;
  } catch {
    return false;
  }
}
