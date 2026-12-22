import { mechanics } from "./mechanics.js";
import { specs } from "./vehicleCatalog.js";
import { blocked } from "./countryside.js";
import { compatible } from "./gameState.js";
import { equip } from "./shopSystem.js";
import { guide, startRow } from "./guidance.js";
import { T } from "./core.js";
import { altitude } from "./terrain.js";
import { surface } from "./field.js";
import { inputConfig, radialDeadzone } from "./inputConfig.js";
import { toggleMute } from "./audio.js";
const { clamp, damp } = T.MathUtils;
const actions = {
  KeyC: "cruise",
  KeyH: "worker",
  KeyG: "gps",
  KeyX: "park",
  KeyP: "shop",
  KeyZ: "walk",
  Escape: "menu",
  KeyB: "power",
  Space: "power",
  KeyV: "active",
  KeyF: "active",
  KeyL: "lamp",
  KeyQ: "detach",
  KeyE: "attach",
  Tab: "view",
  KeyR: "tool",
  KeyM: "mute",
};
const alias = {
  KeyW: "ArrowUp",
  KeyA: "ArrowLeft",
  KeyS: "ArrowDown",
  KeyD: "ArrowRight",
};
let sensitivityFactor = 1;
const keys = new Set(),
  $ = (id) => document.getElementById(id);
let buttons = [],
  throttle = 0,
  turn = 0;
export function setup(v, rig, notify, dialog) {
  const stop = () => {
    keys.clear();
    v.cruise = 0;
    v.gps = null;
    turn = throttle = 0;
  };
  onblur = stop;
  dialog.addEventListener("pausegame", stop);
  dialog.addEventListener("close", stop);
  for (let b of document.querySelectorAll("[data-key]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys.add(b.dataset.key);
    };
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        () => keys.delete(b.dataset.key);
  }
  onkeydown = (e) => {
    if (dialog.open || !document.getElementById("home").hidden) return;
    if (
      !v.current &&
      !v.walking &&
      !["KeyP", "Escape", "KeyZ"].includes(e.code)
    )
      return;
    if (
      v.walking &&
      e.code !== "KeyZ" &&
      e.code !== "Escape" &&
      e.code !== "KeyP"
    ) {
      keys.add(alias[e.code] || e.code);
      return;
    }
    let id = actions[e.code];
    if (id || /^Digit[123]$/.test(e.code)) {
      e.preventDefault();
      if (!e.repeat) {
        if (id === "mute") toggleMute();
        else if (id) $(id)?.click();
        else v.camera = Number(e.code.slice(-1)) - 1;
      }
      return;
    }
    keys.add(alias[e.code] || e.code);
  };
  onkeyup = (e) => keys.delete(alias[e.code] || e.code);
  $("view").onclick = () => (v.camera = (v.camera + 1) % 3);
  $("park").onclick = () => {
    stop();
    v.park = !v.park;
  };
  $("cruise").onclick = () => {
    v.park = false;
    v.cruise = v.cruise ? 0 : Math.max(3, v.speed);
    notify(
      v.cruise
        ? "Crucero · " + Math.round(v.cruise * 3.6) + " km/h"
        : "Crucero desactivado",
    );
  };
  $("worker").onclick = () => {
    if (v.current === "pauny") return notify("Sin módulo de guiado de fábrica");
    if (v.gps?.row) {
      stop();
      return;
    }
    notify(startRow(v, rig));
  };
  $("gps").onclick = () => {
    if (v.current === "pauny") return notify("Sin módulo de guiado de fábrica");
    if (v.gps) {
      stop();
      return;
    }
    const a = rig.rotation.y;
    v.gps = { x: rig.position.x, z: rig.position.z, a };
    v.park = false;
    v.cruise = 4.5;
    notify("GPS · Rumbo fijado · Girá para cancelar");
  };
  $("power").onclick = () => {
    if (v.attached) v.power = !v.power;
    else notify("Acoplá con E");
  };
  $("detach").onclick = () => {
    if (v.load && [4, 7, 8].includes(v.tool))
      return notify("Vaciá primero la tolva");
    v.attached = v.power = v.active = false;
    notify("Implemento guardado · E para acoplar");
  };
  $("attach").onclick = () => {
    if (!compatible(v, v.tool))
      return notify("Elegí un implemento en la tienda");
    equip(v, v.tool);
    v.active = v.power = false;
    notify("Implemento acoplado · V para bajar · B para encender");
  };
  $("active").onclick = () => {
    if (v.attached && v.current === "f8000" && v.hydraulic < 80) {
      v.delay = 3 * (1 - v.hydraulic / 100);
      return;
    }
    if (v.attached) v.active = !v.active;
    else notify("Acoplá con E");
  };
}
export function poll(v, sensitivity = 100) {
  const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
  let analog = radialDeadzone(pad?.axes[0] || 0);
  turn =
    Number(keys.has("ArrowLeft")) -
    Number(keys.has("ArrowRight")) -
    analog;
  throttle = Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown"));
  if (pad) {
    throttle += (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0);
    if (pad.mapping !== "standard") throttle -= radialDeadzone(pad.axes[1] || 0);
    const ids = ["power", "park", "active", "view", "tool", "gps"];
    if (!v.walking)
      ids.forEach((id, i) => {
        if (pad.buttons[i]?.pressed && !buttons[i]) $(id).click();
      });
    buttons = pad.buttons.map((b) => b.pressed);
  } else buttons = [];
  sensitivityFactor = sensitivity / 100;
  turn *= Math.min(1, sensitivityFactor) * inputConfig.steeringSensitivity;
  if (throttle < 0 || (Math.abs(turn) > 0.1 && v.gps)) {
    v.cruise = 0;
    v.gps = null;
  }
}
export function physics(v, rig, dt, wet) {
  const p = rig.position,
    a = rig.rotation.y,
    s = Math.sin(a),
    c = Math.cos(a);
  const mass = 1 + v.wear * 0.28 + v.load / 2100 + (v.attached ? 0.09 : 0);
  const soil = surface(p.x, p.z),
    mud = Math.max(wet, soil === 1 ? 1 : 0);
  const slope = (altitude(p.x - s, p.z - c) - altitude(p.x + s, p.z + c)) / 2;
  const speed = Math.abs(v.speed);
  const { force, top, slide } = mechanics(
    v,
    dt,
    throttle || v.cruise,
    mud,
    soil,
  );
  const max = Math.max(0.1, top * (v.fuel ? 1 : 0.15));
  let input = clamp(throttle, -1, 1),
    steering = turn;
  if (v.gps) steering = guide(v, p, a);
  if (v.cruise && !input)
    input = clamp((Math.min(max, v.cruise) - v.speed) * 1.6, 0, 1);
  const steeringRate = Math.abs(steering) > 0.01 ? inputConfig.steeringSpeed : inputConfig.returnSpeed;
  v.steer = damp(
    v.steer,
    (clamp(steering, -1, 1) * (v.current === "tractor" ? 0.73 : 0.65)) /
      (1 + 0.012 * speed * speed),
    (steeringRate/(1+speed*.033)) * sensitivityFactor,
    dt,
  );
  const ratio = speed / (input < 0 ? Math.min(max, 4) : max);
  const torque = force * (1 - 0.52 * (ratio - 0.42) ** 2) * (1 - 0.46 * slide);
  const drag =
    0.47 + soil * 0.79 + mud * 0.41 + (v.active ? 0.58 : 0) + speed * 0.04;
  let acceleration = (input * torque) / mass - 9.81 * slope;
  v.braking = v.off || v.park || input * v.speed < 0;
  if (v.braking || !input)
    acceleration =
      -Math.sign(v.speed) *
      (v.park
        ? 9
        : v.braking
          ? 6 / mass
          : drag + 1.05 + Math.sign(v.speed) * slope * 6);
  else if (ratio >= 1)
    acceleration = -Math.sign(v.speed) * Math.max(0, (ratio - 1) * 8);
  else acceleration -= Math.sign(v.speed) * drag * 0.55;
  const old = v.speed;
  if (v.current === "fendt" && !v.braking && input)
    acceleration = damp(v.accel, acceleration, 5, dt);
  v.effort=damp(v.effort||0,Math.min(1,Math.abs(input)*.58+(v.attached&&v.active?.25:0)+slide*.35+v.load/18000),6,dt)
  v.rpm=v.off||!v.fuel?0:Math.round(damp(v.rpm||780,780+Math.min(1,ratio)*(["yaris","raptor","hilux"].includes(v.current)?3500:930)+v.effort*(v.current==="fendt"?300:640),5,dt))
  if(v.current==="raptor"&&!v.braking)acceleration+=input*1.2*(1-slide)
  if(v.current==="mf1805"&&input&&!v.braking)acceleration*=1+.12*Math.sin(v.hours*41000)
  v.speed += acceleration * dt;
  if ((!input || v.braking) && old * v.speed <= 0) v.speed = 0;
  v.accel = damp(v.accel, (v.speed - old) / dt, 8, dt);
  rig.rotation.y +=
    (Math.tan(v.steer) * v.speed * dt * (1 - 0.3 * slide)) / 2.8;
  const x = p.x,
    z = p.z;
  rig.translateZ(-v.speed * dt);
  if(v.current==="yaris")rig.translateX(v.steer*slide*v.speed*dt*.8);
  if (blocked(p.x, p.z)) {
    p.x = x;
    p.z = z;
    v.speed = 0;
    v.gps = null;
    v.cruise = 0;
  }
  p.y = altitude(p.x, p.z);
  v.pitch = slope;
  v.rough = soil;
  v.mud = mud;
  v.dirt = Math.min(
    1,
    v.dirt + speed * dt * (0.0007 + 0.007 * mud + 0.001 * soil),
  );
}

export function footInput() {
  return [throttle, turn];
}
