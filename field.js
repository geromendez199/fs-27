import {
  T,
  scene,
  box,
  group,
  mesh,
  cylinder,
  mat,
  batch,
  place,
  texture,
  grain,
  glow,
} from "./core.js";
const rand = Math.random;
const grass = grain.clone();
grass.repeat.set(80, 80);
box(scene, 0, -0.14, 0, 320, 0.22, 320, mat(0x829544, 1, 0, { map: grass }));
box(scene, 23, -0.03, 0, 10, 0.04, 140, mat(0xc5a374, 1, 0, { map: grass }));
const hill = batch(new T.IcosahedronGeometry(1, 2), mat(0x587942), 45);
for (let i = 0; i < 45; i++)
  place(
    hill,
    i,
    112 * Math.sin(i),
    -6,
    112 * Math.cos(i),
    35,
    13 + rand() * 24,
    38,
  );
const trunks = batch(
  new T.CylinderGeometry(0.2, 0.39, 5, 7),
  mat(0x60442f),
  240,
  true,
);
const leaves = batch(new T.IcosahedronGeometry(1, 0), mat(0xffffff), 720, true);
for (let i = 0; i < 240; i++) {
  let a = rand() * 6.28,
    r = 38 + rand() * 47,
    x = r * Math.cos(a),
    z = r * Math.sin(a),
    h = 2 + rand() * 3;
  if (Math.abs(x - 23) < 6) x += 12;
  if (Math.abs(x) < 36 && Math.abs(z) < 36) z += Math.sign(z) * 16;
  place(trunks, i, x, 2, z, 1, 1, 1);
  for (let j = 0; j < 3; j++) {
    place(
      leaves,
      i * 3 + j,
      x + Math.cos(j * 2),
      h + j,
      z + Math.sin(j * 2),
      h * 0.56,
      h * 0.72,
      h * 0.55,
      a,
    );
    leaves.setColorAt(
      i * 3 + j,
      new T.Color().setHSL(
        0.21 + rand() * 0.07,
        0.48,
        0.16 + j * 0.04 + rand() * 0.08,
      ),
    );
  }
}
const barn = group(scene, -23, 0, -29);
box(barn, 0, 3, 0, 13, 6, 10, 0xa83421);
for (let s of [-1, 1]) {
  box(barn, s * 3.4, 7.1, 0, 7.45, 0.32, 11, 0x36404a).rotation.z = -s * 0.34;
  box(barn, s * 6.3, 3, 5, 0.32, 6, 0.3, 0xfff1d9);
  box(barn, 0, 2.45, 5.2, 0.17, 6.2, 0.1, 0xfff1d9).rotation.z = s * 0.73;
}
box(barn, 0, 2.4, 5.05, 4.6, 4.8, 0.16, 0x622726);
box(barn, 0, 5.9, 5, 13, 0.26, 0.3, 0xfff1d9);
mesh(
  barn,
  new T.CylinderGeometry(7.4, 7.4, 10, 3, 1, false, Math.PI),
  0xa83421,
  0,
  1.4,
  0,
).rotation.x = Math.PI / 2;
const steel = mat(0xabb5b8, 0.45, 0.36);
for (let x of [29, 34]) {
  cylinder(scene, x, 5, 14, 2.4, 10, steel);
  cylinder(scene, x, 11, 14, 2.55, 2, 0x425368, 0.15);
  for (let y = 1; y <= 10; y++)
    cylinder(scene, x, y, 14, 2.44, 0.085, 0x566063);
}
box(scene, 23, 0.01, 14, 6, 0.035, 6, 0x48433c);
for (let s of [-1, 1])
  box(scene, 23 + s * 3, 0.04, 14, 0.17, 0.04, 6, 0xffbf27);
for (let i = 0; i < 30; i++) {
  let x = i * 3 - 43;
  if (x > 17 && x < 29) continue;
  box(scene, x, 0.64, -36, 0.17, 1.42, 0.17, 0x825a38);
  for (let y of [0.54, 1.06])
    box(scene, x + 1.5, y, -36, 3, 0.12, 0.09, 0xb68a57);
}
const ring = mesh(
  scene,
  new T.TorusGeometry(1, 0.09, 6, 32),
  new T.MeshBasicMaterial({ color: 0xffc33c }),
  23,
  4,
  14,
);
const wind = { value: 0 };
function windy(m) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind;
    shader.vertexShader =
      "uniform float uTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.x+=.09*position.y*sin(uTime*2.+instanceMatrix[3].x*1.7+instanceMatrix[3].z);",
      );
  };
  return m;
}
const weeds = batch(
  new T.ConeGeometry(0.055, 0.55, 3).translate(0, 0.275, 0),
  windy(mat(0x96ac42)),
  9500,
);
for (let i = 0; i < 9500; i++) {
  let x = rand() * 92 - 46,
    z = rand() * 92 - 46;
  if ((Math.abs(x) < 16 && Math.abs(z) < 20) || (x > 18 && x < 28))
    x = -17 - rand() * 2;
  place(weeds, i, x, -0.06, z, 1, rand(), 1);
}
const furrows = texture((g, n) => {
  for (let x = 0; x < n; x++) {
    g.fillStyle =
      "hsl(0,0%," +
      (65 + 22 * Math.sin((x * Math.PI) / 8) + rand() * 10) +
      "%)";
    g.fillRect(x, 0, 1, n);
  }
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = "#21160833";
    g.fillRect(rand() * n, rand() * n, 2, 3);
  }
});
const dry = mat(0xad7d48, 0.96, 0, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.16,
  }),
  plow = mat(0x593924, 0.53, 0, {
    map: furrows,
    bumpMap: furrows,
    bumpScale: 0.55,
  }),
  seeded = mat(0x855830, 0.76, 0, {
    map: furrows,
    bumpMap: furrows,
    bumpScale: 0.22,
  });
const soil = [dry, plow, seeded].map((m) =>
  batch(new T.PlaneGeometry(2.005, 2.005).rotateX(-Math.PI / 2), m, 320),
);
const stalks = batch(
  new T.CylinderGeometry(0.013, 0.026, 1, 3, 1, true).translate(0, 0.5, 0),
  windy(mat(0xffffff)),
  320 * 64,
);
const ears = batch(
  new T.CylinderGeometry(0.018, 0.059, 0.32, 3, 1, true).translate(0, 1, 0),
  windy(mat(0xffce55, 0.8, 0, { map: grain })),
  320 * 64,
);
export const cells = Array.from({ length: 320 }, (_, i) => ({
  x: (i % 16) * 2 - 15,
  z: Math.floor(i / 16) * 2 - 19,
  state: i % 16 < 4 ? 0 : 5,
  age: 0,
}));
const colors = [0xe3aa57, 0, 0, 0x95cb3c, 0x619125, 0xe1a633].map(
  (v) => new T.Color(v),
);
let dirty = true;
function rebuild() {
  for (let m of [...soil, stalks, ears]) m.count = 0;
  for (let { x, z, state: s } of cells) {
    let m = soil[Math.min(s, 2)];
    place(m, m.count++, x, 0, z, 1, 1, 1);
    if (s === 1 || s === 2) continue;
    for (let k = 0; k < 64; k++) {
      let a = x - 0.9 + (k % 8) * 0.25 + 0.06 * Math.sin(k * 5),
        b = z - 0.9 + (k >> 3) * 0.25 + 0.07 * Math.cos(k),
        h = [0.13, 0, 0, 0.28, 0.74, 1.2][s] * (0.92 + 0.1 * Math.sin(k + x));
      stalks.setColorAt(stalks.count, colors[s]);
      place(stalks, stalks.count++, a, 0, b, 1, h, 1);
      if (s === 5) place(ears, ears.count++, a, 0, b, 1, h, 1);
    }
  }
  for (let m of [...soil, stalks, ears]) m.instanceMatrix.needsUpdate = true;
  if (stalks.instanceColor) stalks.instanceColor.needsUpdate = true;
  dirty = false;
}
export function grow(dt, t, wet) {
  wind.value = t;
  ring.rotation.y = t;
  ring.position.y = 4 + 0.25 * Math.sin(t * 2);
  for (let c of cells)
    if (c.state >= 2 && c.state < 5) {
      c.age += dt * (1 + wet);
      if (c.age >= 9) {
        c.age = 0;
        c.state++;
        dirty = true;
      }
    }
  if (dirty) rebuild();
}
export function work(x, z, tool, room) {
  let count = 0;
  for (let c of cells)
    if (
      Math.hypot(c.x - x, c.z - z) < 2.25 &&
      c.state === [5, 0, 1][tool] &&
      (tool || room >= 10 * (count + 1))
    ) {
      c.state = [0, 1, 2][tool];
      c.age = 0;
      count++;
      dirty = true;
    }
  return count;
}
