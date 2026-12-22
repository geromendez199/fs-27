import { T, group, box, mat, scene, camera, cylinder, mesh } from "./core.js";
import { avatars, activate, syncMachine, resetMotion } from "./gameState.js";
import { altitude } from "./terrain.js";
import { blocked } from "./countryside.js";
import { footInput } from "./drive.js";
import { resetCamera } from "./camera.js";
export function person() {
  const root = group(scene),
    cloth = mat(0x307796),
    hips = group(root, 0, 0.88, 0);
  root.visible = false;
  box(hips, 0, 0.34, 0, 0.49, 0.67, 0.27, cloth);
  mesh(hips, new T.SphereGeometry(0.184, 12, 10), 0xc88764, 0, 0.85, 0);
  cylinder(hips, 0, 0.99, 0, 0.24, 0.08, 0x7e5933);
  cylinder(hips, 0, 1.05, 0, 0.18, 0.12, 0xb49760);
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = group(hips, s * 0.13, 0, 0),
      arm = group(hips, s * 0.31, 0.57, 0);
    box(leg, 0, -0.37, 0, 0.2, 0.76, 0.21, 0x2c4862);
    box(leg, 0, -0.79, -0.045, 0.21, 0.17, 0.33, 0x43342c);
    box(arm, 0, -0.25, 0, 0.12, 0.59, 0.15, cloth);
    box(arm, 0, -0.58, 0, 0.115, 0.15, 0.14, 0xc88764);
    limbs.push({ leg, arm, s });
  }
  let phase = 0;
  let external = null;
  return {
    root,
    useExternal(model) {
      external = model;
      root.add(model);
      model.scale.setScalar(0.9);
      model.rotation.y = Math.PI;
      const bounds = new T.Box3().setFromObject(model);
      model.position.y -= bounds.min.y;
      model.position.x = 0;
      model.position.z = 0;
      hips.visible = false;
    },
    step(speed, dt, avatar) {
      root.visible = true;
      if (external) external.visible = true;
      cloth.color.set(avatars[avatar][1]);
      phase += dt * speed * 3.6;
      hips.position.y =
        0.88 + 0.032 * Math.abs(Math.sin(phase)) * Math.min(1, Math.abs(speed));
      for (let { arm, leg, s } of limbs) {
        leg.rotation.x =
          s * Math.sin(phase) * 0.56 * Math.min(1, Math.abs(speed));
        arm.rotation.x = -leg.rotation.x * 0.8;
      }
    },
  };
}
export const player = person();
export function toggleWalk(v, rig, notify) {
  const w = player.root;
  if (v.walking) {
    let id = "",
      dist = 4.8;
    for (const [k, m] of Object.entries(v.fleet)) {
      const d = Math.hypot(
        w.position.x - m.position[0],
        w.position.z - m.position[2],
      );
      if (d < dist) {
        id = k;
        dist = d;
      }
    }
    if (!id) return notify("Acercate a una máquina para subir");
    activate(v, rig, id);
    w.visible = v.walking = false;
    resetCamera();
    return;
  }
  if (Math.abs(v.speed) > 0.4) return notify("Detenete para bajar");
  syncMachine(v, rig);
  resetMotion(v);
  v.walking = true;
  w.position.copy(rig.position);
  w.rotation.y = rig.rotation.y;
  w.translateX(2.8);
  if (blocked(w.position.x, w.position.z)) w.translateX(-5.6);
  if (blocked(w.position.x, w.position.z)) w.position.copy(rig.position);
  v.pedestrian = [w.position.x, w.position.z, w.rotation.y];
  w.visible = true;
}
const eye = new T.Vector3();
export function walk(v, dt) {
  const [go, turn] = footInput(),
    w = player.root;
  w.rotation.y += turn * dt * 2.45;
  const x = w.position.x,
    z = w.position.z;
  w.translateZ(-go * dt * 3.9);
  if (blocked(w.position.x, w.position.z)) {
    w.position.x = x;
    w.position.z = z;
  }
  w.position.y = altitude(w.position.x, w.position.z);
  v.pedestrian = [w.position.x, w.position.z, w.rotation.y];
  player.step(go * 2.6, dt, v.profile.avatar);
  w.localToWorld(eye.set(0, 2.55, 4.15));
  camera.position.lerp(eye, 1 - Math.exp(-10 * dt));
  camera.lookAt(w.position.x, w.position.y + 1.05, w.position.z);
}
