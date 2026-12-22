import { T, scene, mat, mesh, grain, batch, place, contact } from "./core.js";
export function altitude(x, z) {
  if (x >= -16 || Math.abs(z) >= 20) return 0;
  return (
    1.65 *
    Math.sin(Math.PI * Math.min(1, (-x - 16) / 20)) ** 2 *
    Math.cos((z * Math.PI) / 40) ** 2
  );
}
const slope = new T.PlaneGeometry(20, 40, 48, 60)
  .rotateX(-Math.PI / 2)
  .translate(-26, 0, 0);
const pos = slope.attributes.position;
for (let i = 0; i < pos.count; i++)
  pos.setY(i, altitude(pos.getX(i), pos.getZ(i)) - 0.01);
slope.computeVertexNormals();
const turf = grain.clone();
turf.repeat.set(6, 12);
export const groundMaterial = mat(0x5f792f, 0.94, 0, { map: turf, bumpMap: grain, bumpScale: 0.22 });
mesh(scene, slope, groundMaterial, 0, 0, 0);
const stone = batch(
  new T.DodecahedronGeometry(1),
  mat(0xffffff, 0.96, 0, { bumpMap: grain, bumpScale: 0.17 }),
  120,
  true,
);
for (let i = 0; i < 120; i++) {
  const s = 0.23 + 0.6 * Math.random();
  place(
    stone,
    i,
    88 * Math.cos(i),
    0,
    88 * Math.sin(i),
    s,
    s * 0.67,
    s * 1.2,
    i,
  );
  stone.setColorAt(
    i,
    new T.Color().setHSL(0.09, 0.13, 0.32 + Math.random() * 0.24),
  );
}
contact(scene, -23, -29, 24, 18);
for (let x of [29, 34]) contact(scene, x, 14, 10, 10);
