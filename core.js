import * as T from "./vendor/three.module.min.js";
export { T };
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, 0.07, 340);
export const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
export function resize(scale = 1.4) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, scale));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 68 : 52;
  camera.updateProjectionMatrix();
}
resize();
export function mat(color, roughness = 0.84, metalness = 0, extra = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
const cube = new T.BoxGeometry(),
  materials = new Map();
export function mesh(parent, geo, color, x, y, z) {
  if (!color.isMaterial && !materials.has(color))
    materials.set(color, mat(color));
  let m = new T.Mesh(geo, color.isMaterial ? color : materials.get(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function box(p, x, y, z, w, h, l, col) {
  let m = mesh(p, cube, col, x, y, z);
  m.scale.set(w, h, l);
  return m;
}
export function cylinder(p, x, y, z, r, h, col, top = r) {
  return mesh(p, new T.CylinderGeometry(top, r, h, 24), col, x, y, z);
}
export function group(p, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  o.position.set(x, y, z);
  p.add(o);
  return o;
}
export function batch(geo, material, n, shadow = false) {
  let m = new T.InstancedMesh(geo, material, n);
  scene.add(m);
  m.receiveShadow = true;
  m.castShadow = shadow;
  m.frustumCulled = false;
  return m;
}
export const dummy = new T.Object3D();
export function place(m, i, x, y, z, w, h, l, a = 0) {
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, l);
  dummy.rotation.set(0, a, 0);
  dummy.updateMatrix();
  m.setMatrixAt(i, dummy.matrix);
}
export function texture(draw, size = 128) {
  let c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  let t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
export const grain = texture((g, n) => {
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      g.fillStyle = "hsl(0,0%," + (55 + Math.random() * 44) + "%)";
      g.fillRect(x, y, 1, 1);
    }
});
export const glow = texture((g, n) => {
  let a = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  a.addColorStop(0, "white");
  a.addColorStop(0.3, "#ffffff55");
  a.addColorStop(1, "#ffffff00");
  g.fillStyle = a;
  g.fillRect(0, 0, n, n);
});
export function halo(p, x, y, z, size, color) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  p.add(s);
  return s;
}
