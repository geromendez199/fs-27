import {
  T,
  scene,
  box,
  group,
  cylinder,
  mesh,
  mat,
  pack,
  batch,
  place,
  grain,
} from "./core.js";
import {trim} from "./detailing.js";import {contact} from "./core.js";import { specs, toolsDB, operation } from "./vehicleCatalog.js";
import { altitude } from "./terrain.js";
import { person } from "./people.js";
const tire = mat(0x221f19, 0.97, 0, { bumpMap: grain, bumpScale: 0.1 });
const dark = 0x242929,
  steel = mat(0xa7acae, 0.36, 0.42),
  windowMat = new T.MeshPhysicalMaterial({color:0x568394,roughness:.1,metalness:.26,clearcoat:1,
    transparent: true,
    opacity: 0.41,
    depthWrite: false,
  }),
  white = 0xeee8cf;
const parked = new Map();
const bags = batch(
  new T.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2),
  mat(0xfbfaf4),
  30,
  true,
);
const round = batch(
  new T.CylinderGeometry(0.7, 0.7, 1.35, 14).rotateX(Math.PI / 2),
  mat(0xbc8945),
  80,
  true,
);
const square = batch(new T.BoxGeometry(2, 0.87, 1.14), mat(0xc1914b), 80, true);
const lamp = new T.MeshBasicMaterial({ color: 0xffebaf });
function wheel(g, x, y, z, r, w, col) {
  const axle = group(g, x, y, z);
  cylinder(axle, 0, 0, 0, r, w, tire).rotation.z = Math.PI / 2;
  cylinder(axle, 0, 0, 0, r * 0.58, w + 0.035, col).rotation.z = Math.PI / 2;
  cylinder(axle, 0, 0, 0, r * 0.23, w + 0.06, dark).rotation.z = Math.PI / 2;
  return axle;
}
export function model(id, full) {
  const m = specs[id],
    g = group(scene),
    paint = new T.MeshPhysicalMaterial({color:m.paint,roughness:.32,metalness:.32,clearcoat:.68,roughnessMap:grain,side:T.DoubleSide}),
    axles = [],
    duals = [],
    pods = [],
    kind = m.kind;
  const road = ["car", "pickup", "truck"].includes(kind),
    tractor = kind === "tractor",
    compact = ["mf135", "m4110", "f8000", "ih1468"].includes(id);
  const hub = ["jd8r", "r4045", "9900i"].includes(id)
    ? 0xf7c318
    : id === "fendt"
      ? 0xda321d
      : white;
  const lift = kind === "spray" ? 0.87 : 0;
  const deck = group(g, 0, lift, 0),
    cab = group(deck);
  const size = road
    ? 1
    : tractor
      ? Math.max(0.74, Math.min(1.36, 0.75 + m.hp / 800))
      : 1.13;
  g.scale.setScalar(size);
  const y = road ? 0.67 : 1.04;
  box(
    deck,
    0,
    y,
    0,
    road ? 1.95 : 1.66,
    0.52,
    kind === "car" ? 3.7 : 4.7,
    paint,
  );
  if (road) {
    const pickup = kind === "pickup",
      truck = kind === "truck";
    cab.position.set(0, truck ? 0.36 : 0, truck ? -1.6 : pickup ? -0.47 : 0.25);
    box(cab, 0, 1.07, 0, 1.92, 0.45, 2.13, paint);
    box(cab, 0, 1.51, 0, 1.79, 0.66, 1.97, windowMat);
    box(cab, 0, 1.87, 0, 1.9, 0.12, 2.03, paint);
    if (!truck) box(deck, 0, 1, -1.66, 1.95, 0.34, 1.22, paint);
    for (let s of [-1, 1]) {
      box(cab, s * 0.92, 1.51, 0, 0.055, 0.75, 0.105, dark);
      box(cab, s * 1.04, 1.35, -0.77, 0.22, 0.14, 0.16, dark);
      if (pickup || truck)
        box(
          deck,
          s * 0.93,
          truck ? 1.45 : 1.06,
          1.43,
          0.12,
          truck ? 1.6 : 0.47,
          1.89,
          paint,
        );
    }
    if (pickup || truck)
      box(
        deck,
        0,
        truck ? 1.45 : 1.06,
        2.31,
        1.91,
        truck ? 1.6 : 0.47,
        0.12,
        paint,
      );
    if (id === "raptor")
      for (let s of [-1, 1])
        box(deck, s * 1.04, 0.94, 0, 0.13, 0.24, 4.62, dark);
  } else {
    cab.position.z = tractor ? 0.57 : -1.17;
    box(cab, 0, 1.63, 0, 1.53, 0.56, 1.6, paint);
    if (!compact) {
      box(cab, 0, 2.4, 0, 1.55, 1.25, 1.49, windowMat);
      box(cab, 0, 3.08, 0, 1.85, 0.17, 1.77, white);
      for (let s of [-1, 1])
        for (let t of [-1, 1])
          box(cab, s * 0.77, 2.41, t * 0.75, 0.095, 1.37, 0.1, dark);
    } else {
      box(cab, 0, 1.98, 0.37, 0.64, 0.67, 0.17, dark);
      for (let s of [-1, 1])
        box(cab, s * 0.75, 2.41, 0.66, 0.085, 1.54, 0.09, dark);
      box(cab, 0, 3.15, 0.66, 1.56, 0.1, 0.085, dark);
    }
    if (tractor) {
      box(deck, 0, 1.62, -1.22, 1.35, 1, 2.18, paint);
      box(deck, 0, 1.63, -2.33, 1.17, 0.77, 0.12, dark);
      for (let i = 0; i < 6; i++)
        box(deck, 0, 1.34 + i * 0.11, -2.4, 1.08, 0.028, 0.03, steel);
      cylinder(deck, 0.64, 2.34, -0.66, 0.077, 1.62, dark);
      for (let s of [-1, 1]) {
        box(deck, s * 1.12, 1.98, 1.25, 0.94, 0.13, 1.63, paint);
        box(deck, s * 0.69, 1.74, -1.22, 0.03, 0.11, 1.93, hub);
      }
    } else {
      box(deck, 0, 1.86, 1.12, 2.26, 1.68, 2.69, paint);
      if (kind === "spray")
        cylinder(deck, 0, 2.59, 1, 0.81, 1.8, steel).rotation.x = Math.PI / 2;
      if (kind === "chop" || kind === "combine") {
        cylinder(deck, 0, 3.27, 1, 0.18, 1.2, steel);
        cylinder(deck, 1.45, 3.77, 1, 0.16, 3.1, paint).rotation.z =
          Math.PI / 2;
      }
      if (kind === "spread") box(deck, 0, 2.69, 1, 2.55, 0.75, 3.21, white);
    }
  }
  for (let s of [-1, 1]) {
    box(deck, s * 0.72, y + 0.21, -2.37, 0.34, 0.16, 0.08, lamp);
    box(deck, s * 0.7, y + 0.2, 2.38, 0.23, 0.15, 0.07, 0xe52518);
    for (let f of [-1, 1]) {
      const r = road
        ? id === "yaris"
          ? 0.33
          : id === "raptor"
            ? 0.5
            : 0.43
        : tractor
          ? f === 1
            ? 0.94
            : 0.68
          : 0.84;
      const x = s * (road ? 0.94 : 1.14),
        z = f * (kind === "car" ? 1.21 : 1.42);
      if (m.traction === "Orugas") {
        const bogie = group(g, x, 0, z);
        pods.push(bogie);
        box(bogie, 0, 0.44, 0, 0.79, 0.79, 1.99, tire);
        for (let k = -1; k <= 1; k++)
          wheel(bogie, 0, 0.39, k * 0.65, 0.39, 0.82, hub);
        for (let k = -4; k <= 4; k++)
          box(bogie, 0, 0.87, k * 0.23, 0.8, 0.095, 0.115, dark);
      } else {
        const pivot = group(g, x, r, z);
        const w = wheel(pivot, 0, 0, 0, r, road ? 0.32 : 0.56, hub);
        axles.push({ w, pivot, r, front: f === -1 });
        if (full && !road)
          for (let k = 0; k < 14; k++) {
            const a = (k * Math.PI) / 7;
            box(
              w,
              0,
              r * Math.cos(a),
              r * Math.sin(a),
              0.58,
              0.064,
              0.13,
              tire,
            ).rotation.x = a;
          }
        if (tractor) duals.push(wheel(pivot, s * 0.63, 0, 0, r, 0.56, hub));
      }
      if (lift) box(g, x, 1.38, z, 0.19, 1.41, 0.18, dark);
    }
  }
  const weight = box(g, 0, 0.78, -2.56, 1.35, 0.64, 0.65, dark);
  const figure = person();
  cab.add(figure.root);
  figure.root.scale.setScalar(0.73);
  figure.root.position.y = road ? 0.51 : 1.45;
  const lampSpot = full
    ? new T.SpotLight(0xffedbf, 0, 28, 0.63, 0.55, 1.4)
    : null;
  if (lampSpot) {
    lampSpot.position.set(0, 1.53, -2.58);
    lampSpot.target.position.set(0, 0, -11);
    deck.add(lampSpot, lampSpot.target);
  }
  const flash=full?trim(g,deck,cab,m,paint,road):null
  const mud={value:0}
  paint.onBeforeCompile=shader=>{
   shader.uniforms.dustAmount=mud
   shader.fragmentShader="uniform float dustAmount;\n"+shader.fragmentShader.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nfloat soilMask=dustAmount*smoothstep(.5,.97,texture2D(roughnessMap,vRoughnessMapUv*3.).g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.095,.035),soilMask);roughnessFactor+=.5*soilMask;")
  }
  pack(g);
  return {
    g,
    paint,
    update(state, dt, manned) {
      mud.value=state.dirt||0;if(flash)flash.material.opacity=state.beacon?Math.max(0,Math.sin(performance.now()*.011)):0;paint.color
        .set(state.paint || m.paint)
        .lerp(new T.Color(0x735234), state.dirt * 0.49);
      cab.rotation.z = -(state.steer || 0) * (state.speed || 0) * 0.009;
      deck.rotation.x =
        (state.pitch || 0) + (state.accel || 0) * 0.006 * (state.shake || 1);
      figure.step(0, dt, state.profile?.avatar || 0);
      figure.root.visible = manned && state.camera !== 2;
      weight.visible = !!state.weight;
      duals.forEach((o) => (o.visible = !!state.dual));
      if (lampSpot)
        lampSpot.intensity = state.lights && !state.flicker ? 100 : 0;
      for (const { w, r, pivot, front } of axles) {
        w.rotation.x -= ((state.speed || 0) * dt) / r;
        if (front) pivot.rotation.y = state.steer || 0;
      }
      for (const bogie of pods)
        bogie.rotation.y =
          (state.steer || 0) * Math.sign(-bogie.position.z) * 0.48;
    },
  };
}
const moving = new Map();
const gear = group(scene);
const frame = box(gear, 0, 0.72, 0, 2, 0.4, 2, 0x368149);
const reel = cylinder(gear, 0, 1.26, 0, 0.76, 1.9, 0xd4bd76);
const drum = cylinder(gear, 0, 1.32, 0, 1, 1.6, 0xc83222, 1.3);
const shaft = box(gear, 0, 1.97, 0, 0.17, 0.17, 3, steel);
const discs = [];
for (let s of [-1, 1])
  discs.push(wheel(gear, s * 1.06, 0.59, 0, 0.59, 0.54, white));
const hoppers = batch(new T.BoxGeometry(), mat(0xf2c13c), 64, true);
const shanks = batch(new T.BoxGeometry(), steel, 64, true);
const blades = batch(
  new T.CylinderGeometry(0.31, 0.31, 0.11, 12).rotateZ(Math.PI / 2),
  tire,
  64,
  true,
);
gear.add(hoppers, shanks, blades);
box(gear, 0, 0.65, -1.4, 0.24, 0.2, 2.9, steel);
const grainTop = box(gear, 0, 2.19, 0, 2, 0.07, 1.9, 0xdfad51);
contact(gear,0,0,4,4)
const truss=group(gear)
for(let j=0;j<32;j++)box(truss,(j-15.5)/32,1.11,0,.003,.78,.06,steel).rotation.z=(j%2?1:-1)*.044
box(truss,0,1.44,0,1,.07,.07,steel)
pack(truss)
const other = person();
export function renderFleet(v, rig, dt, remote) {
  for (const o of moving.values()) o.g.visible = false;
  for (const o of parked.values()) o.g.visible = false;
  other.root.visible = false;
  const current = v.current,
    kind = specs[current]?.kind;
  if (current && kind !== "combine") {
    if (!moving.has(current)) moving.set(current, model(current, true));
    const o = moving.get(current);
    o.g.visible = true;
    o.g.position.copy(rig.position);
    o.g.rotation.y = rig.rotation.y;
    o.update({ ...v, paint: v.fleet[current].paint }, dt, !v.walking);
  }
  function park(id, state, key = id) {
    if (!parked.has(key)) parked.set(key, model(id, false));
    const o = parked.get(key);
    o.g.visible = true;
    o.g.position.fromArray(state.position);
    o.g.rotation.y = state.angle;
    o.update(state, dt, key === "remote" && !remote.walk);
  }
  for (const [id, m] of Object.entries(v.fleet))
    if (
      id !== current &&
      rig.position.distanceToSquared(new T.Vector3(...m.position)) < 4900
    )
      park(id, m);
  if (remote) {
    let { x, z, a } = remote;
    if (remote.walk) {
      other.root.position.set(x, altitude(x, z), z);
      other.root.rotation.y = a;
      other.step(1.5, dt, remote.avatar);
      if ([remote.parkX, remote.parkZ, remote.parkA].every(Number.isFinite)) {
        x = remote.parkX;
        z = remote.parkZ;
        a = remote.parkA;
      }
    }
    park(
      "combine",
      {
        position: [x, altitude(x, z), z],
        angle: a,
        paint: v.profile.avatar ? "#c83222" : "#3472b0",
        profile:{avatar:remote.avatar},speed: remote.speed,
        dirt: 0,
      },
      "remote",
    );
  }
  gear.visible = !!current && v.attached && (v.tool >= 5 || kind !== "combine");
  if (gear.visible) {
    const op = operation(v),
      spec = toolsDB[v.tool],
      width = specs[current].width || spec.width;
    gear.position.copy(rig.position);
    gear.rotation.y = rig.rotation.y;
    gear.translateZ(op === 0 ? -3.6 : 4);
    gear.position.y += v.active || op === 4 ? 0 : 0.5;
    frame.scale.set(
      op === 3 && !v.active ? 2.8 : width || 2.5,
      op === 4 ? 1.65 : 0.36,
      op === 3 ? 0.26 : 2.2,
    );
    frame.position.y = op === 4 ? 1.35 : 0.72;
    const span = frame.scale.x;truss.visible=op===3&&v.active;truss.scale.x=span;
    frame.material.color.set(
      [
        0xb52515, 0x3d6285, 0x338340, 0xe5b530, 0xa42b22, 0xa93827, 0xcc8724,
        0x408231, 0xd83627, 0xf0a313,
      ][op],
    );
    grainTop.visible = op === 4 && v.load > 0;
    const count = [0, 1, 2, 3, 9].includes(op)
      ? Math.min(64, Math.ceil(span / (op === 3 ? 1.5 : 0.6)))
      : 0;
    hoppers.count = op === 2 ? count : 0;
    blades.count = op === 2 || op === 1 ? count : 0;
    shanks.count = count;
    for (let j = 0; j < count; j++) {
      const x = span * ((j + 0.5) / count - 0.5);
      place(shanks, j, x, 0.49, 0.21, 0.08, 0.61, 0.14);
      place(hoppers, j, x, 1.06, 0.16, 0.42, 0.42, 0.55);
      place(blades, j, x, 0.31, 0.41, 1, 1, 1);
    }
    for (const part of [shanks, blades, hoppers])
      part.instanceMatrix.needsUpdate = true;
    if (op === 2 || op === 1) frame.scale.z = 0.44;
    reel.visible = op === 7 || op === 5;
    reel.rotation.z = Math.PI / 2;
    drum.visible = op === 8;
    shaft.visible = op === 4 || op === 6;
    shaft.rotation.x = -0.45;
    for (const d of discs) d.rotation.x -= (v.speed * dt) / 0.59;
  }
  bags.count = round.count = square.count = 0;
  for (const [x, z, , n] of v.bags || [])
    place(
      bags,
      bags.count++,
      x,
      altitude(x, z) + 0.89,
      z,
      Math.min(13, 2 + n / 500),
      0.97,
      0.97,
    );
  for (const [x, z, k] of v.bales || []) {
    const b = k ? square : round;
    place(b, b.count++, x, 0.69, z, 1, 1, 1);
  }
  for (const b of [bags, round, square]) b.instanceMatrix.needsUpdate = true;
}
