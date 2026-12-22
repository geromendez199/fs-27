import * as T from "./vendor/three.module.min.js";
export { T };
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, 0.07, 340);
export const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.prepend(renderer.domElement);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.useLegacyLights = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  document.documentElement.dataset.webgl = "lost";
});
renderer.domElement.addEventListener("webglcontextrestored", () => {
  document.documentElement.dataset.webgl = "restored";
  resize();
});
renderer.domElement.addEventListener("contextmenu", (event) => event.preventDefault());
export function resize(scale = 1.4) {
  const dpr = Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1;
  renderer.setPixelRatio(Math.min(dpr, scale, 2));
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

// HDR sky/ground probe. Three converts the equirectangular map to a filtered radiance map.
const width = 256,
  height = 128,
  pixels = new Float32Array(width * height * 4);
for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++) {
    const h = y / height - 0.5,
      sun = 9 * Math.exp(-((x - 88) ** 2 + (y - 77) ** 2) / 50);
    const rgb =
      h < 0
        ? [0.17, 0.19, 0.09]
        : [0.88 - h * 1.4 + sun, 0.91 - h + sun * 0.84, 1 + sun * 0.55];
    pixels.set([...rgb, 1], 4 * (y * width + x));
  }
const env = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.FloatType);
env.mapping = T.EquirectangularReflectionMapping;
env.needsUpdate = true;
// Filter the procedural probe once so clearcoat, glass and metal use a stable
// prefiltered environment on WebGL 1/2 and WebKit as well.
const pmrem = new T.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(env).texture;
pmrem.dispose();
env.dispose();
export function contact(parent, x, z, w, l) {
  const patch = mesh(
    parent,
    new T.PlaneGeometry(w, l),
    new T.MeshBasicMaterial({
      map: glow,
      color: 0x100900,
      opacity: 0.76,
      transparent: true,
      depthWrite: false,
    }),
    x,
    0.024,
    z,
  );
  patch.rotation.x = -Math.PI / 2;
  patch.castShadow = false;
  return patch;
}
// Combine repeated fixed meshes within each moving assembly, keeping its own local coordinates.
export function pack(parent) {
  const sets = new Map();
  for (const child of parent.children) {
    if (child.isGroup) pack(child);
    if (
      child.geometry !== cube ||
      child.isInstancedMesh ||
      child.material.transparent
    )
      continue;
    if (!sets.has(child.material)) sets.set(child.material, []);
    sets.get(child.material).push(child);
  }
  for (const [material, parts] of sets) {
    if (parts.length < 3) continue;
    const merged = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach((m, i) => {
      m.updateMatrix();
      merged.setMatrixAt(i, m.matrix);
      parent.remove(m);
    });
    merged.castShadow = merged.receiveShadow = true;
    parent.add(merged);
  }
}
