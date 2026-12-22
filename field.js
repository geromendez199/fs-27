import { specs } from "./vehicleCatalog.js";
import { parcel } from "./gameState.js";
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
let seed = 2027;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grass = grain.clone();
grass.repeat.set(80, 80);
box(scene, 0, -0.14, 0, 320, 0.22, 320, mat(0x829544, 1, 0, { map: grass }));
box(scene, 23, -0.03, 0, 10, 0.04, 140, mat(0xc5a374, 1, 0, { map: grass }));
const hill = batch(new T.IcosahedronGeometry(1, 2), mat(0x587942), 45);
for (let i = 0; i < 45; i++)
  place(
    hill,
    i,
    141 * Math.sin(i),
    -6,
    141 * Math.cos(i),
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
    r = 72 + rand() * 36,
    x = r * Math.cos(a),
    z = r * Math.sin(a),
    h = 2 + rand() * 3;
  if (Math.abs(x - 23) < 6) x += 12;
  if (Math.abs(x) < 65 && Math.abs(z) < 65) z = Math.sign(z) * 68;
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
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.035;
ring.scale.setScalar(0.7);
ring.material.opacity = 0.28;
ring.material.transparent = true;
const gust = { value: 1 };
const wind = { value: 0 };
function windy(m,billboard=false) {m.customProgramCacheKey=()=>billboard?"crop":"weed";
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind;
    shader.uniforms.gust = gust;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight += diffuseColor.rgb * reflectedLight.indirectDiffuse * .24;\n#include <opaque_fragment>",
    );
    shader.vertexShader =
      "uniform float uTime,gust;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.x+=gust*.09*position.y*sin(uTime*2.+instanceMatrix[3].x*1.7+instanceMatrix[3].z);",
      );
    if(billboard)shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvec2 right=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+vec2(.00001));transformed.xz=right*position.x;")
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>","float backlight=pow(max(0.0,1.0-dot(normalize(vNormal),vec3(0.2,0.8,0.35))),2.0);diffuseColor.rgb+=vec3(0.06,0.12,0.025)*backlight;\n#include <opaque_fragment>")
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
      (65 + 22 * Math.sin((x * Math.PI) / 32) + rand() * 10) +
      "%)";
    g.fillRect(x, 0, 1, n);
  }
  for (let i = 0; i < 32000; i++) {
    g.fillStyle = "#21160833";
    g.fillRect(rand() * n, rand() * n, 2, 3);
  }
},512);
export const dry = mat(0x98663a, 0.9, 0, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.24,
  }),
  plow = mat(0x593924, 0.53, 0, {
    map: furrows,
    bumpMap: furrows,
    bumpScale: 0.82,
  }),
  seeded = mat(0x704623, 0.7, 0, {
    map: furrows,
    bumpMap: furrows,
    bumpScale: 0.34,
  });
const soil = [dry, plow, seeded].map((m) =>
  batch(new T.PlaneGeometry(2.005, 2.005).rotateX(-Math.PI / 2), m, 320),
);
const stalks = batch(
  new T.PlaneGeometry(.039,1).translate(0, 0.5, 0),
  windy(mat(0xffffff),true),
  320 * 64,
);
const ears = batch(
  new T.PlaneGeometry(.077,.32).translate(0, 1, 0),
  windy(mat(0xffffff, 0.8, 0, { map: grain }),true),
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
const water = batch(
  new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
  new T.MeshPhysicalMaterial({
    color: 0x679c9f,
    roughness: 0.07,
    clearcoat: 1,
    transparent: true,
    opacity: 0.72,
    bumpMap: grain,
    bumpScale: 0.009,
  }),
  320,
);
const foliage = [0xb9db78, 0x94ba65, 0xff9036, 0xd0c6b5].map(
  (c) => new T.Color(c),
);
const palette = [
  0xffca52, 0xe8a134, 0xcbe680, 0xf2e09c, 0xa7a448, 0xffb900, 0xcf7643,
  0x499840, 0x759739,
].map((c) => new T.Color(c));
const changed = new Set(cells);
export function refresh() {
  for (const c of cells) changed.add(c);
}
function rebuild() {
  for (const m of [...soil, water]) m.count = 0;
  for (const c of cells) {
    const m = soil[Math.min(2, c.state)];
    place(m, m.count++, c.x, 0, c.z, 1, 1, 1);
    if (c.crop === 3 && c.state >= 2)
      place(water, water.count++, c.x, 0.09, c.z, 1, 1, 1);
  }
  for (const c of changed) {
    const { x, z, state: s, crop = 0 } = c;
    const start = ((z + 19) * 8 + (x + 15) / 2) * 64;
    for (let k = 0; k < 64; k++) {
      const a = x - 0.9 + (k % 8) * 0.25 + 0.06 * Math.sin(k * 5),
        b = z - 0.9 + (k >> 3) * 0.25 + 0.07 * Math.cos(k);
      const h =
        [0.13, 0, 0, 0.28, 0.74, 1.2][s] *
        (0.92 + 0.1 * Math.sin(k + x)) *
        (crop === 2 ? 1.65 : 1);
      const i = start + k;
      stalks.setColorAt(i, s === 5 ? palette[crop] : colors[s]);
      ears.setColorAt(i, palette[crop]);
      place(stalks, i, a, h ? 0 : -80, b, 1, h || 1, 1);
      place(ears, i, a, s === 5 ? 0 : -80, b, crop === 2 ? 2 : 1, h || 1, 1);
    }
    for (let m of [stalks, ears]) {
      m.instanceMatrix.addUpdateRange(start * 16, 64 * 16);
      m.instanceColor.addUpdateRange(start * 3, 64 * 3);
    }
  }
  for (let m of [...soil, water, stalks, ears])
    m.instanceMatrix.needsUpdate = true;
  ears.instanceColor.needsUpdate = stalks.instanceColor.needsUpdate = true;
  changed.clear();
}
export function grow(
  dt,
  t,
  wet,
  { season = 0, wind: strength = 1, blend = 0, hail = false } = {},
) {
  wind.value = t;
  gust.value = strength;
  leaves.material.color
    .copy(foliage[season])
    .lerp(foliage[(season + 1) % 4], blend);
  plow.roughness = 0.54 - wet * 0.4;
  dry.roughness = 0.97 - wet * 0.6;
  seeded.roughness = 0.8 - wet * 0.56;
  dry.color.set(0xad7d48).multiplyScalar(1 - wet * 0.48);
  ring.rotation.z = t * 0.2;
  for (let c of cells)
    if (c.state >= 2 && c.state < 5) {
      c.age +=
        dt *
        (hail ? 0.18 : 1 + wet) *
        (c.fed ? 1.65 : 1) *
        (c.weeds ? 0.67 : 1) *
        (c.lime ? 1.18 : 1) *
        (c.packed ? 0.82 : 1);
      if (c.age >= 9) {
        c.age = 0;
        c.state++;
        changed.add(c);
      }
    }
  if (changed.size) rebuild();
}
export function surface(x, z) {
  if (Math.abs(x) >= 16 || Math.abs(z) >= 20) return 0;
  const c = cells[Math.floor((z + 20) / 2) * 16 + Math.floor((x + 16) / 2)];
  return c.crop === 3 && c.state >= 2 ? 1 : c.state === 1 ? 0.65 : 0.18;
}
export function work(
  x,
  z,
  tool,
  room,
  v = { seed: 0, load: 0 },
  width = 4.5,
  angle = 0,
) {
  let count = 0;
  for (let c of cells) {
    const dx = c.x - x,
      dz = c.z - z;
    if (
      Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) > width / 2 ||
      Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle)) > 1.25 ||
      (v.land && !v.land[parcel(c.x)])
    )
      continue;
    if (tool === 9) {
      if (c.weeds || (c.state === 0 && !c.baled)) {
        c.weeds = false;
        c.baled = true;
        c.packed = false;
        count++;
      }
      continue;
    }
    if (tool === 3) {
      const key =
        v.treatment === "herb"
          ? "weeds"
          : v.treatment === "lime"
            ? "lime"
            : "fed";
      const dose = v.current === "r4045" ? 0.75 : 1;
      if (
        c.state === 5 ||
        v.fertilizer < dose ||
        (key === "weeds" && !c.weeds) ||
        (key !== "weeds" && c[key]) ||
        (key === "fed" && c.state < 2)
      )
        continue;
      v.fertilizer -= dose;
      c[key] = key !== "weeds";
      count++;
      continue;
    }
    if (c.state !== [5, 0, 1][tool]) continue;
    if (
      !tool &&
      specs[v.current]?.kind === "chop" &&
      ![2, 6, 7, 8].includes(c.crop)
    )
      continue;
    if (!tool) {
      if (room < 10 * (count + 1)) break;
      if ((v.load || count) && v.cargo !== (c.crop || 0)) continue;
      v.cargo = c.crop || 0;
    }
    if (tool === 2) {
      if ([5, 6].includes(v.tool) && ![2, 4, 5].includes(v.seed)) continue;
      c.weeds = !v.coop && (c.x + c.z) % 6 === 0;
      if (v.seeds === 0) break;
      if (v.seeds) v.seeds--;
      c.crop = v.seed;
    }
    c.fed = false;
    c.baled = false;
    if (tool === 0) c.lime = false;
    if (tool === 1) c.packed = false;
    c.state = [0, 1, 2][tool];
    c.age = 0;
    count++;
    changed.add(c);
  }
  return count;
}
export function applyPlots(encoded) {
  if (!/^[A-p]{320}$/.test(encoded)) return;
  cells.forEach((c, i) => {
    const n = encoded.charCodeAt(i) - 65,
      state = n % 6,
      crop = Math.floor(n / 6) % 4;
    if (c.state !== state || c.crop !== crop) {
      c.state = state;
      c.crop = crop;
      c.age = 0;
      changed.add(c);
    }
    c.fed = n >= 24;
  });
}

export function compact(p, v) {
  if (
    v.coop ||
    v.current === "quad" ||
    v.dual ||
    v.tool === 7 ||
    v.tool === 8 ||
    specs[v.current].kg < 7000 ||
    Math.abs(p.x) >= 16 ||
    Math.abs(p.z) >= 20
  )
    return;
  const c = cells[Math.floor((p.z + 20) / 2) * 16 + Math.floor((p.x + 16) / 2)];
  if (c.state < 5 && v.land[parcel(c.x)]) c.packed = true;
}
