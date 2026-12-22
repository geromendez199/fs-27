import { T, renderer, camera } from "./core.js";
import { altitude } from "./terrain.js";
const eye = new T.Vector3(),
  target = new T.Vector3(),
  canvas = renderer.domElement;
import {specs} from "./vehicleCatalog.js";
let orbit=-.41,elevation=.34;let previous = -1,
  yaw = -0.41,
  tilt = 0.34,
  dist = 13,
  zoom = 13,
  drag;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = e;
};
canvas.onpointermove = (e) => {
  if (!drag || drag.pointerId !== e.pointerId) return;
  yaw -= (e.clientX - drag.clientX) * 0.007;
  tilt = T.MathUtils.clamp(
    tilt + (e.clientY - drag.clientY) * 0.006,
    0.07,
    1.36,
  );
  drag = e;
};
canvas.onlostpointercapture = () => (drag = null);
canvas.onwheel = (e) => {
  e.preventDefault();
  const delta = Math.max(-80, Math.min(80, e.deltaY * (e.deltaMode === 1 ? 16 : 1)));
  zoom = T.MathUtils.clamp(zoom + delta * 0.014, 6, 24);
};
canvas.ondblclick = () => {
  orbit=yaw = -0.41;
  elevation=tilt = 0.34;
  zoom = 13;
};
export function follow(v, rig, dt, t) {
  const cab = v.camera === 2,
    work = v.camera === 1;
  dist = T.MathUtils.damp(dist, zoom, 7, dt);
  orbit=T.MathUtils.damp(orbit,yaw,12,dt); elevation=T.MathUtils.damp(elevation,tilt,12,dt);let a = work ? 0 : orbit,
    b = work ? 1.32 : elevation + (camera.aspect < 1 ? 0.13 : 0);
  eye.set(
    Math.sin(a) * dist * Math.cos(b),
    1.6 + dist * Math.sin(b),
    Math.cos(a) * dist * Math.cos(b),
  );
  if(cab){
 const m=specs[v.current]
 if(m?.kind==="tractor"){const scale=Math.max(.74,Math.min(1.36,.75+m.hp/800));eye.set(0,2.72*scale,.35*scale)}
 else if(["car","pickup","truck"].includes(m?.kind))eye.set(0,1.69,-.43)
 else if(m?.kind==="combine")eye.set(0,2.77,-1.98)
 else eye.set(0,m?.kind==="spray"?3.95:2.99,-1.55)
 }
  rig.localToWorld(eye);
  camera.position.lerp(
    eye,
    previous !== v.camera || cab ? 1 : 1 - Math.exp(-7 * dt),
  );
  const p = camera.position;
  // Keep the camera above slopes and avoid clipping the terrain on Retina/mobile.
  p.y = Math.max(p.y, altitude(p.x, p.z) + (cab ? 0.18 : 0.55));
  previous = v.camera;
  target.set(
    0,
    cab ? 0.74 : work ? 0 : 2.05,
    cab ? -11 : work ? (v.tool ? 1 : -1) : -2.3,
  );
  rig.localToWorld(target);
  target.y +=
    Math.sin(22 * t) *
    (v.shake || 1) *
    v.rough *
    Math.min(0.065, Math.abs(v.speed) * 0.012);
  target.y = Math.max(target.y, altitude(target.x, target.z) + 0.32);
  camera.lookAt(target);
}

export function resetCamera() {
  previous = -1;
  orbit=yaw = -0.41;
  elevation=tilt = 0.34;
  zoom = dist = 13;
  drag = null;
}
