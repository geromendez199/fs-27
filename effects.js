import { T, batch, place, glow, mat } from "./core.js";
import { rig, nozzle } from "./vehicle.js";
const dust = batch(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    map: glow,
    color: 0xc39e6e,
    transparent: true,
    depthWrite: false,
    opacity: 0.32,
  }),
  320,
);
const bits = batch(new T.BoxGeometry(0.05, 0.05, 0.13), mat(0xffcd4c), 320);
const tracks = batch(
  new T.PlaneGeometry(0.57, 0.44).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: 0x311e11,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }),
  700,
);
const pool = Array.from({ length: 320 }, () => ({
  life: 0,
  pos: new T.Vector3(),
  vel: new T.Vector3(),
}));
let cursor = 0,
  mark = 0,
  distance = 0;
tracks.count = 0;
function spawn(p, kind) {
  const a = pool[cursor++ % pool.length];
  a.pos.copy(p);
  a.kind = kind;
  a.life = kind === 0 ? 1.4 : 0.8;
  let speed = kind === 2 ? 0.4 : 2;
  a.vel.set(
    (Math.random() - 0.5) * speed,
    kind === 2 ? -2 : Math.random() * 2,
    (Math.random() - 0.5) * speed,
  );
}
import { altitude } from "./terrain.js";
const smoke = batch(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    color: 0x423b36,
    map: glow,
    transparent: true,
    depthWrite: false,
    opacity: 0.34,
    side: T.DoubleSide,
  }),
  320,
);
const splashes = batch(new T.IcosahedronGeometry(0.05, 0), mat(0x634123), 320);
const point = new T.Vector3();
export function effects(v, dt, wet, working,remote) {if(remote&&!remote.walk&&remote.down&&Math.abs(remote.speed)>.15&&Math.random()<dt*22){point.set(remote.x+2*Math.sin(remote.a),.51,remote.z+2*Math.cos(remote.a));spawn(point,wet>.3?3:0);if(remote.tool===0)spawn(point,1)}
const stressed=v.effort>.76||["mf1805","ih1468","f8000"].includes(v.current)
 smoke.material.color.set(v.heat>108?0xffffff:stressed?0x181411:0x988d82)
 if(v.current&&(v.heat>108||(!v.off&&v.accel>.3))&&Math.random()<dt*(stressed?25:13)){
    rig.localToWorld(point.set(...(rig.visible?[-1.02,3.24,2]:[.64,3.16,-.7])));
    spawn(point, 4);
  }
  distance += Math.abs(v.speed) * dt;
  if (distance > 0.33) {
    distance = 0;
    for (let s of [-1, 1]) {
      rig.localToWorld(point.set(s * 1.29, 0.041, 1.49));
      const weight = 1 + v.load / 1800 + v.mud * 0.42;
      place(
        tracks,
        mark,
        point.x,
        altitude(point.x, point.z) + 0.042,
        point.z,
        weight,
        1,
        1 + Math.abs(v.speed) * 0.06,
        rig.rotation.y,
      );
      if (v.mud > 0.3) for (let i = 0; i < 6; i++) spawn(point, 3);
      mark = (mark + 1) % 700;
      tracks.count = Math.min(700, tracks.count + 1);
      if (v.mud < 0.3)
        for (let i = 0; i < (working ? 5 : 1); i++) spawn(point, 0);
      if (working && v.tool === 0) {
        point.y = 1.2;
        spawn(point, 1);
      }
    }
    tracks.instanceMatrix.needsUpdate = true;
  }
  if (v.selling||v.unloading) {
    if(rig.visible)nozzle.getWorldPosition(point);else rig.localToWorld(point.set(0,2.46,4.6));
    for (let k = 0; k < 4; k++) spawn(point, 2);
  }
  smoke.count = splashes.count = dust.count = bits.count = 0;
  for (let a of pool) {
    if (a.life <= 0) continue;
    a.life -= dt;
    if (a.kind && a.kind !== 4) a.vel.y -= 9.8 * dt;
    a.pos.addScaledVector(a.vel, dt);
    const { x, y, z } = a.pos;
    if (y < 0) {
      a.life = 0;
      continue;
    }
    let scale = 1.8 * Math.sin(a.life * 2.2);
    if (a.kind === 0) scale *= 0.72 + 0.3 * Math.sin((a.life + a.pos.x) * 7);
    if (a.kind === 3) place(splashes, splashes.count++, x, y, z, 1, 1, 1);
    else if (a.kind === 4)
      place(smoke, smoke.count++, x, y, z, scale, scale, 1, rig.rotation.y);
    else if (a.kind) place(bits, bits.count++, x, y, z, 1, 1, 1, a.life * 8);
    else place(dust, dust.count++, x, y, z, scale, scale, 1, rig.rotation.y);
  }
  smoke.instanceMatrix.needsUpdate =
    splashes.instanceMatrix.needsUpdate =
    bits.instanceMatrix.needsUpdate =
    dust.instanceMatrix.needsUpdate =
      true;
}

export function saveTracks() {
  return {
    mark,
    matrices: Array.from(
      tracks.instanceMatrix.array.subarray(0, tracks.count * 16),
      (n) => Math.round(n * 1000) / 1000,
    ),
  };
}
export function readTracks(data) {
  if (
    !data ||
    !Array.isArray(data.matrices) ||
    data.matrices.length > 11200 ||
    data.matrices.length % 16
  )
    return;
  tracks.instanceMatrix.array.set(data.matrices);
  tracks.count = data.matrices.length / 16;
  mark = data.mark % 700;
  tracks.instanceMatrix.needsUpdate = true;
}
