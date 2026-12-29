import * as THREE from "three";

/** Anything farther than this is the sky, in meters. */
const SKY = 12_000;
/** Splits a depth between 0 and 1 over three bytes, because every graphics chip can read bytes back. */
const FRAGMENT = "uniform highp sampler2D seen; varying vec2 at; void main() { highp float d = floor(texture2D(seen, at).r * 16777215.0 + 0.5); gl_FragColor = vec4(floor(d / 65536.0), floor(mod(d, 65536.0) / 256.0), mod(d, 256.0), 255.0) / 255.0; }";
/** The depth that three bytes stand for. */
export const depthOf = (bytes: ArrayLike<number>) => (bytes[0] * 65536 + bytes[1] * 256 + bytes[2]) / 16777215;

/** Where in the scene the thing at a spot on the screen is, from -1 to 1 each way, or null for the sky.
 *  It draws the scene once more in a single pixel and reads how far away that is. So it finds whatever people see: walls, trees, bridges, signs and water. */
export function spotAt(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, x: number, y: number, width: number, height: number): THREE.Vector3 | null {
  const seen = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), out = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const paint = new THREE.ShaderMaterial({ uniforms: { seen: { value: seen.depthTexture } }, vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAGMENT, depthTest: false, depthWrite: false, toneMapped: false });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint), was = renderer.getRenderTarget(), bytes = new Uint8Array(4);
  sheet.frustumCulled = false;
  // Drawn as for the screen, so three.js uses the programs it has. Otherwise it would make every one again, and the first tap would freeze.
  Object.assign(seen, { isXRRenderTarget: true }); seen.texture.colorSpace = renderer.outputColorSpace as THREE.ColorSpace;
  try {
    camera.setViewOffset(width, height, ((x + 1) / 2) * width - 0.5, ((1 - y) / 2) * height - 0.5, 1, 1);
    renderer.setRenderTarget(seen);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(out);
    renderer.render(sheet, camera);
    renderer.readRenderTargetPixels(out, 0, 0, 1, 1, bytes);
  } finally {
    camera.clearViewOffset();
    renderer.setRenderTarget(was);
    seen.depthTexture!.dispose(); seen.dispose(); out.dispose(); paint.dispose(); sheet.geometry.dispose();
  }
  const depth = depthOf(bytes);
  if (depth >= 1) return null;
  const spot = new THREE.Vector3(x, y, depth * 2 - 1).unproject(camera);
  return spot.distanceTo(camera.position) < SKY ? spot : null;
}
