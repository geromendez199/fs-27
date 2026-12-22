import { operation, specs } from "./vehicleCatalog.js";
import { avatars } from "./gameState.js";
import {
  T,
  scene,
  camera,
  group,
  box,
  cylinder,
  mat,
  mesh,
  halo,
  glow,
  grain,
} from "./core.js";
export const rig = group(scene, 0, 0, 24),
  body = group(rig),
  wheels = [];
const dirt = { value: 0 };
const red = new T.MeshPhysicalMaterial({
    color: 0xd22c13,
    roughness: 0.28,
    metalness: 0.34,
    clearcoat: 0.84,
    clearcoatRoughness: 0.22,
    roughnessMap: grain,
  }),
  black = 0x1b2425,
  cream = 0xfff5da,
  steel = mat(0x808585, 0.43, 0.52),
  rubber = mat(0x392f27, 0.94, 0, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.04,
  });
box(
  rig,
  0,
  0.015,
  0,
  5.4,
  0.005,
  8,
  new T.MeshBasicMaterial({
    map: glow,
    color: 0x130e08,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  }),
).castShadow = false;
box(body, 0, 0.95, 0, 2, 0.68, 4.6, black);
box(body, 0, 1.79, 0.63, 2.55, 1.33, 3.42, red);
for (let s of [-1, 1]) {
  box(body, s * 1.28, 2.18, 0.65, 0.04, 0.17, 3.4, cream);
  for (let i = 0; i < 9; i++)
    box(body, s * 1.28, 1.87, i * 0.12, 0.05, 0.31, 0.066, black).rotation.x =
      0.23;
  box(body, s * 1.3, 1.54, 0.15, 0.17, 0.06, 1.05, steel);
  for (let i = 0; i < 4; i++)
    box(body, s * 1.44, 0.54 + i * 0.23, 0.07, 0.36, 0.045, 0.48, steel);
}
box(body, 0, 1.54, 2.36, 2.36, 0.57, 0.09, black);
for (let i = 0; i < 5; i++)
  box(body, 0, 1.33 + i * 0.105, 2.415, 2.18, 0.026, 0.04, steel);
box(body, 0, 2.18, 2.36, 2.52, 0.17, 0.04, cream);
const label = document.createElement("canvas");
label.width = 256;
label.height = 64;
const ctx = label.getContext("2d");
ctx.fillStyle = "#991e0e";
ctx.fillRect(0, 0, 256, 64);
ctx.font = "italic bold 50px sans-serif";
ctx.fillStyle = "white";
ctx.textAlign = "center";
ctx.fillText("FS-27", 128, 50);
mesh(
  body,
  new T.PlaneGeometry(1.06, 0.265),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(label) }),
  0,
  1.964,
  2.42,
);
const glass = box(
  body,
  0,
  2.25,
  -1.64,
  2.15,
  1.6,
  1.54,
  new T.MeshPhysicalMaterial({
    color: 0x5790a0,
    roughness: 0.14,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    metalness: 0.18,
  }),
);
glass.castShadow = false;
import {interior} from "./detailing.js";interior(body,2.33,-1.62);const farmer = group(body, 0, 1.73, -1.66);
const cloth = mat(0xe69240);
box(farmer, 0, 0.46, 0, 0.52, 0.64, 0.35, cloth);
for (let side of [-1, 1]) {
  box(farmer, side * 0.3, 0.54, -0.18, 0.13, 0.15, 0.55, cloth).rotation.x =
    -0.34;
  box(farmer, side * 0.3, 0.46, -0.47, 0.13, 0.14, 0.12, 0xc38b66);
  box(body, side * 1.03, 2.3, -0.92, 0.08, 1.6, 0.07, black);
}
mesh(farmer, new T.SphereGeometry(0.215, 14, 12), 0xc38b66, 0, 0.94, 0);
const brim = cylinder(farmer, 0, 1.06, -0.05, 0.32, 0.04, 0x66401e);
const hat = cylinder(farmer, 0, 1.13, 0, 0.2, 0.15, 0xbb8742);
box(farmer, 0, 0.47, 0.26, 0.61, 0.85, 0.12, black);
const tank = group(body);
box(body, 0, 3.12, -1.64, 2.41, 0.19, 1.87, cream);
box(tank, 0, 2.54, 0.64, 2.32, 0.25, 2.42, black);
export const grainLoad = box(
  body,
  0,
  2.69,
  0.65,
  2.14,
  0.05,
  2.24,
  mat(0xffc84c, 1, 0, { map: grain }),
);
for (let s of [-1, 1]) {
  box(tank, s * 1.16, 2.9, 0.65, 0.09, 0.57, 2.44, red);
  box(tank, 0, 2.9, 0.65 + s * 1.18, 2.31, 0.57, 0.09, red);
  box(body, s * 1.05, 2.31, -2.4, 0.09, 1.55, 0.09, black);
  box(body, s * 1.4, 2.72, -1.97, 0.7, 0.045, 0.07, black);
  box(body, s * 1.7, 2.62, -1.97, 0.15, 0.4, 0.18, black);
  for (let front of [true, false]) {
    let r = front ? 0.84 : 0.66,
      pivot = group(rig, s * 1.29, r, front ? -1.28 : 1.49),
      wheel = group(pivot);
    wheels.push({ r, pivot, wheel, front });
    cylinder(wheel, 0, 0, 0, r - 0.044, 0.66, rubber).rotation.z = Math.PI / 2;
    cylinder(wheel, s * 0.34, 0, 0, r * 0.57, 0.06, cream).rotation.z =
      Math.PI / 2;
    cylinder(wheel, s * 0.39, 0, 0, r * 0.31, 0.1, red).rotation.z =
      Math.PI / 2;
    for (let k = 0; k < 16; k++) {
      let a = (k * Math.PI) / 8;
      let tread = box(
        wheel,
        0,
        (r - 0.05) * Math.cos(a),
        (r - 0.05) * Math.sin(a),
        0.68,
        0.094,
        0.15,
        rubber,
      );
      tread.rotation.order = "XYZ";
      tread.rotation.x = a;
      tread.rotation.y = 0.21 * s;
    }
  }
}
cylinder(body, -1.02, 2.28, 2, 0.11, 1.86, black);
const pipe = group(body, 1.15, 2.43, 0.85);
cylinder(pipe, 1.53, 0, 0, 0.16, 3.1, red).rotation.z = Math.PI / 2;
cylinder(pipe, 3.05, -0.16, 0, 0.21, 0.52, black);
export const nozzle = group(pipe, 3.05, -0.4, 0);
const rear = new T.SpotLight(0xffedce, 0, 16, 0.76, 0.6, 1.6);
rear.position.set(0, 2.19, 2.5);
rear.target.position.set(0, 0, 7);
body.add(rear, rear.target);
const tails = [],
  signals = [];
const lamps = [rear],
  beacon = halo(body, 0.94, 3.43, -1.64, 1.7, 0xff7800);
cylinder(
  body,
  0.94,
  3.35,
  -1.64,
  0.115,
  0.28,
  new T.MeshBasicMaterial({ color: 0xff9800 }),
);
for (let s of [-1, 1]) {
  signals.push(halo(body, s * 1.22, 1.44, 2.49, 1.14, 0xff8908));
  let lamp = new T.SpotLight(0xffedbd, 0, 32, 0.51, 0.52, 1.5);
  lamp.position.set(s * 0.82, 3.04, -2.59);
  lamp.target.position.set(s * 2, 0, -13);
  body.add(lamp, lamp.target);
  lamps.push(lamp);
  for (let i of [-1, 1])
    box(
      body,
      s * 0.82 + i * 0.13,
      3.07,
      -2.59,
      0.18,
      0.12,
      0.09,
      new T.MeshBasicMaterial({ color: 0xffffe4 }),
    );
  tails.push(halo(body, s, 1.16, 2.47, 0.79, 0xff2813));
  box(
    body,
    s,
    1.16,
    2.45,
    0.32,
    0.12,
    0.08,
    new T.MeshBasicMaterial({ color: 0xff3211 }),
  );
}
const header = group(body, 0, 0, -3.1),
  reel = group(header, 0, 0.83, -0.48);
box(header, 0, 0.38, 0, 4.8, 0.23, 1.35, red);
cylinder(header, 0, 0.62, 0.12, 0.22, 4.62, steel).rotation.z = Math.PI / 2;
for (let s of [-1, 1])
  box(header, s * 2.33, 0.62, -0.12, 0.16, 0.59, 1.67, red);
for (let k = 0; k < 6; k++) {
  let a = (k * Math.PI) / 3;
  box(reel, 0, 0.46 * Math.sin(a), 0.46 * Math.cos(a), 4.5, 0.07, 0.075, black);
  for (let x of [-2, 0, 2])
    box(reel, x, 0, 0, 0.06, 0.06, 0.9, black).rotation.x = -a;
}
const plow = group(body, 0, 0, 3),
  seeder = group(body, 0, 0, 3);
for (let p of [plow, seeder]) {
  box(p, 0, 0.55, 0, 4.35, 0.2, 0.8, p === plow ? 0x2c65b6 : 0x429341);
  for (let x = -2; x <= 2; x += 0.4)
    box(p, x, 0.29, 0, 0.14, 0.6, 0.43, steel).rotation.x = 0.34;
}
box(seeder, 0, 1, 0, 3.85, 0.74, 0.78, cream);

const spray = group(body, 0, 0, 3),
  wagon = group(body, 0, 0, 4.65);
box(spray, 0, 0.95, 0, 4.6, 0.1, 0.13, steel);
cylinder(spray, 0, 1, 0, 0.71, 1.14, 0xffcc40);
for (let i = -2; i <= 2; i += 0.4)
  cylinder(spray, i, 0.81, 0, 0.05, 0.16, black);
box(wagon, 0, 0.67, -1.8, 0.2, 0.18, 2, steel);
box(wagon, 0, 0.98, 0, 2.6, 0.17, 3.5, black);
for (let s of [-1, 1]) {
  box(wagon, s * 1.23, 1.46, 0, 0.16, 1, 3.5, red);
  box(wagon, 0, 1.46, s * 1.68, 2.52, 1, 0.15, red);
  cylinder(wagon, s * 1.18, 0.54, 0, 0.54, 0.39, rubber).rotation.z =
    Math.PI / 2;
}
const tractorHood = group(body);
box(tractorHood, 0, 1.46, -2.96, 1.44, 1, 1.42, red);
box(tractorHood, 0, 1.47, -3.69, 1.2, 0.63, 0.04, black);
pipe.rotation.y = 1.55;
import { follow } from "./camera.js";
import { contact } from "./core.js";
for (let s of [-1, 1])
  for (let z of [-1.28, 1.49]) contact(rig, s * 1.29, z, 1.6, 2.6);
const shade = contact(rig, 0, 3, 6, 2.3);
red.onBeforeCompile = (shader) => {
  shader.uniforms.dirt = dirt;
  shader.fragmentShader =
    "uniform float dirt;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.082,.034),smoothstep(.42,1.,texture2D(roughnessMap,vRoughnessMapUv).r*dirt*1.54));",
    );
};
const brake = new T.PointLight(0xff1600, 0, 4);
brake.position.set(0, 1.2, 2.75);
body.add(brake);

export function animate(v, dt, t) {
  const { speed, steer, tool, active, cab, lights, load, capacity, selling } =
    v;
  const tractor = v.current === "tractor";
  const m = specs[v.current] || specs.combine;
  body.scale.setScalar(m.id === "combine" ? 1 : 1.08);
  header.scale.x = (m.width || 4.5) / 4.5;
  tank.visible = pipe.visible = !tractor;
  tractorHood.visible = tractor;
  red.color.set(v.fleet?.[v.current]?.paint || "#c83222");
  cloth.color.set(avatars[v.profile.avatar][1]);
  brim.scale.setScalar(v.profile.avatar === 1 ? 0.71 : 1);
  hat.material.color.set(
    v.profile.avatar === 0 ? 0xbb8742 : avatars[v.profile.avatar][1],
  );
  farmer.visible = !v.walking && v.camera !== 2;
  body.rotation.z =
    -speed * steer * 0.014 + (0.009 * Math.sin(t * 6) * Math.abs(speed)) / 7;
  body.position.y =
    0.03 *
    Math.sin(rig.position.z * 3 + rig.position.x * 2) *
    Math.min(1, Math.abs(speed) / 4);
  body.rotation.x = T.MathUtils.damp(
    body.rotation.x,
    v.pitch +
      v.accel * 0.008 +
      v.rough * Math.sin(t * 18) * Math.abs(speed) * 0.003,
    9,
    dt,
  );
  dirt.value = v.dirt;
  rubber.color.set(0x392f27).lerp(new T.Color(0x906544), v.dirt);
  shade.position.z = tool ? 3 : -3;
  shade.visible = v.attached;
  tails.forEach(
    (l) => (l.material.opacity = v.braking ? 1 : lights ? 0.58 : 0.1),
  );
  brake.intensity = v.braking ? 7 : 0;
  signals.forEach(
    (l, i) =>
      (l.material.opacity =
        (i === 0 ? steer > 0.18 : steer < -0.18) && Math.sin(t * 10) > 0
          ? 1
          : 0),
  );

  for (let w of wheels) {
    w.wheel.rotation.x -= (speed * dt) / w.r;
    if (w.front) w.pivot.rotation.y = steer;
  }
  [header, plow, seeder, spray, wagon].forEach((p, i) => {
    p.visible = v.attached && i === tool;
    p.position.y = active || i === 4 ? 0 : 0.46;
  });
  if (active && v.power) reel.rotation.x += dt * 4;
  grainLoad.visible = load > 0 && !tractor;
  grainLoad.position.y = 2.68 + (0.48 * load) / capacity;
  pipe.rotation.y = T.MathUtils.damp(
    pipe.rotation.y,
    selling || v.unloading ? 0 : 1.55,
    5,
    dt,
  );
  for (let lamp of lamps)
    lamp.intensity = lights && !v.flicker ? (lamp === rear ? 28 : 49) : 0;
  beacon.material.opacity = v.beacon ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  follow(v, rig, dt, t);
}
