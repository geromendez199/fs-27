import {
  T,
  scene,
  group,
  box,
  mat,
  grain,
  cylinder,
  mesh,
  batch,
  place,
} from "./core.js";
export const limit = 62;
export function blocked(x, z) {
  return (
    Math.max(Math.abs(x), Math.abs(z)) > limit ||
    (x > 24.8 && x < 39 && z > 9 && z < 19) ||
    (x < -14 && x > -32 && z < -21 && z > -37) ||
    (Math.abs(x - 45) < 8 && Math.abs(z + 47) < 7) ||
    (Math.abs(x + 46) < 8 && Math.abs(z - 44) < 7) ||
    Math.hypot(x + 49, z + 46) < 5 ||
    (z < -35 && z > -37 && x > -44 && x < 47 && (x < 17 || x > 29))
  );
}
const lane = grain.clone();
lane.repeat.set(16, 2);
export const asphaltMaterial=mat(0x515459,.8,0,{map:lane,bumpMap:lane,bumpScale:.13});const gravel = mat(0xb9946a, 0.97, 0, { map: lane });
export const gravelMaterial=gravel;
for (let z of [-47, 44]) box(scene, 0, -0.022, z, 114, 0.028, 7, z<0?asphaltMaterial:gravel);
for (let x of [-35, 34]) box(scene, x, -0.024, 0, 6, 0.024, 94, gravel);
const roofs = [];
for (let [x, z] of [
  [45, -47],
  [-46, 44],
]) {
  const building = group(scene, x, 0, z);
  building.rotation.y = x > 0 ? Math.PI : 0;
  const walls = mat(0xe8d6ad);
  roofs.push(walls);
  box(building, 0, 2.15, 0, 12, 4.3, 9, walls);
  for (let s of [-1, 1]) {
    box(building, s * 3, 5.15, 0, 6.75, 0.31, 10, 0x314954).rotation.z =
      -s * 0.31;
    box(building, s * 3.6, 2.35, 4.53, 2, 1.6, 0.12, 0x193e4d);
    box(building, s * 3.6, 2.35, 4.65, 0.1, 1.6, 0.11, 0xeaddcb);
  }
  box(building, 0, 1.55, 4.52, 2, 3.1, 0.14, 0x6e391e);
}
const steel = mat(0xb3bfbd, 0.36, 0.47);
cylinder(scene, -49, 6, -46, 0.64, 12, steel, 0.32);
const rotor = group(scene, -49, 12, -46);
cylinder(rotor, 0, 0, 0, 0.7, 1.6, steel).rotation.x = Math.PI / 2;
for (let i = 0; i < 8; i++) {
  const blade = group(rotor);
  blade.rotation.z = (i * Math.PI) / 4;
  box(blade, 0, 2.8, 0, 0.13, 5.6, 0.1, steel);
  box(blade, 0, 4, 0, 1.22, 3.6, 0.08, 0xf5efd9).rotation.y = 0.45;
}
const hay = batch(
  new T.CylinderGeometry(1, 1, 1.7, 16).rotateZ(Math.PI / 2),
  mat(0xc3954c, 0.96, 0, { bumpMap: grain, bumpScale: 0.13 }),
  14,
  true,
);
export function layout(n) {
  roofs[0].color.set([0xc07945, 0xbb643b, 0xefe2be, 0x7a9587][n % 4]);
  roofs[1].color.set([0xefe2be, 0x7a9587, 0xc07945, 0xbb643b][n % 4]);
  for (let i = 0; i < 14; i++) {
    const a = (i + 1) * 2.4 + n * 0.81;
    place(hay, i, Math.sin(a) * 55, 0.99, i % 2 ? 56 : -56, 1, 1, 1, a);
  }
  hay.instanceMatrix.needsUpdate = true;
}
layout(0);
export function spin(dt, wind) {
  rotor.rotation.z += dt * wind * 0.52;
}
