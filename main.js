import { T, renderer, scene, camera, resize } from "./core.js";
import { light } from "./sky.js";
import { cells, grow, work } from "./field.js";
import { rig, animate } from "./vehicle.js";
import { effects } from "./effects.js";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  map = $("map").getContext("2d");
const v = {
  speed: 0,
  steer: 0,
  accel: 0,
  cab: false,
  lights: false,
  active: true,
  tool: 0,
  capacity: 600,
  load: 0,
  money: 250,
  fuel: 100,
  hour: 16.8,
  selling: false,
};
let t = 0,
  last = 0,
  hint = 0,
  saved = true,
  working = 0,
  quality = 1.4,
  frames = 0,
  sample = 0;
const p = rig.position,
  keys = new Set(),
  tools = ["Cosechar", "Arar", "Sembrar"];
try {
  const data = JSON.parse(localStorage.getItem("fs27-v1"));
  if (data && data.field.length === cells.length) {
    Object.assign(v, data.v, { speed: 0, selling: false, accel: 0, steer: 0 });
    p.fromArray(data.pos);
    rig.rotation.y = data.angle;
    data.field.forEach(([state, age], i) =>
      Object.assign(cells[i], { state, age }),
    );
  }
} catch {
  saved = false;
}
function save() {
  try {
    localStorage.setItem(
      "fs27-v1",
      JSON.stringify({
        v,
        pos: p.toArray(),
        angle: rig.rotation.y,
        field: cells.map((c) => [c.state, c.age]),
      }),
    );
    saved = true;
  } catch {
    saved = false;
  }
}
addEventListener("pagehide", save);
setInterval(save, 3000);
function notify(msg) {
  $("note").textContent = msg;
  hint = t + 4;
}
notify("☰  Gestión y controles");
function select(i) {
  v.tool = i;
  v.active = true;
  notify(
    [
      "Cosechá el trigo dorado",
      "Ará el rastrojo con el arado trasero",
      "Sembrá sobre surcos oscuros",
    ][i],
  );
  if (dialog.open) dialog.close();
}
$("tool").onclick = () => select((v.tool + 1) % 3);
Array.from($("tools").children).forEach(
  (b, i) => (b.onclick = () => select(i)),
);
$("view").onclick = () => (v.cab = !v.cab);
$("lamp").onclick = () => (v.lights = !v.lights);
$("active").onclick = () => (v.active = !v.active);
$("menu").onclick = () => {
  keys.clear();
  $("buy").textContent = "Tolva +300 kg · $600";
  dialog.showModal();
};
$("close").onclick = () => dialog.close();
function purchase(cost, fn) {
  dialog.close();
  if (v.money < cost) return notify("Saldo insuficiente");
  v.money -= cost;
  fn();
  save();
}
$("buy").onclick = () =>
  purchase(600, () => {
    v.capacity += 300;
    notify("Capacidad de tolva · " + v.capacity + " kg");
  });
$("gas").onclick = () =>
  purchase(20, () => {
    v.fuel = 100;
    notify("Tanque lleno");
  });
$("time").onclick = () => {
  v.hour = (v.hour + 3) % 24;
  for (let i = 0; i < 3; i++) grow(10, t, 0);
  dialog.close();
};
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
const alias = {
  KeyW: "ArrowUp",
  KeyA: "ArrowLeft",
  KeyS: "ArrowDown",
  KeyD: "ArrowRight",
};
onkeydown = (e) => {
  if (dialog.open) return;
  const action = { Space: "active", KeyE: "tool", KeyC: "view", KeyL: "lamp" }[
    e.code
  ];
  if (action) {
    e.preventDefault();
    if (!e.repeat) $(action).click();
    return;
  }
  keys.add(alias[e.code] || e.code);
};
onkeyup = (e) => keys.delete(alias[e.code] || e.code);
onblur = () => keys.clear();
onresize = () => resize(quality);
function drive(dt) {
  let throttle = Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown"));
  const turn = Number(keys.has("ArrowLeft")) - Number(keys.has("ArrowRight"));
  v.steer = T.MathUtils.damp(v.steer, turn * 0.59, 5, dt);
  const goal =
    throttle * (throttle < 0 ? 4 : v.active ? 6 : 10) * (v.fuel > 0 ? 1 : 0.15);
  const force = throttle * v.speed < 0 ? 7 : throttle ? 2.7 : 4;
  v.accel = T.MathUtils.clamp((goal - v.speed) / dt, -force, force);
  v.speed += v.accel * dt;
  rig.rotation.y += (Math.tan(v.steer) * v.speed * dt) / 2.8;
  rig.translateZ(-v.speed * dt);
  p.x = T.MathUtils.clamp(p.x, -33, 33);
  p.z = T.MathUtils.clamp(p.z, -33, 33);
  if (p.x > 24.8 && p.z > 9 && p.z < 19) {
    if (p.x < 25.6) p.x = 24.8;
    else p.z = p.z < 14 ? 9 : 19;
  }
  if (p.x < -14 && p.z < -21) {
    if (p.x > -15) p.x = -14;
    else p.z = -21;
  }
  v.fuel = Math.max(0, v.fuel - Math.abs(v.speed) * dt * 0.034);
  if (v.active && Math.abs(v.speed) > 0.05) {
    let offset = v.tool ? 3 : -3;
    let n = work(
      p.x + Math.sin(rig.rotation.y) * offset,
      p.z + Math.cos(rig.rotation.y) * offset,
      v.tool,
      v.capacity - v.load,
    );
    if (n) {
      working = t + 0.45;
      if (!v.tool) v.load += 10 * n;
    }
  }
  v.selling =
    v.load > 0 &&
    Math.hypot(p.x - 23, p.z - 14) < 4.5 &&
    Math.abs(v.speed) < 0.2;
  if (v.selling) {
    let amount = Math.min(v.load, dt * 110);
    v.money += amount * 2;
    v.load -= amount;
    if (!v.load) notify("Venta completada · $" + Math.round(v.money));
  }
}
function hud(wet) {
  let mins = Math.floor(v.hour * 60);
  $("weather").textContent =
    (wet > 0.28 ? "☂ " : v.hour < 6 || v.hour > 18 ? "☾ " : "☀ ") +
    String(Math.floor(mins / 60)).padStart(2, "0") +
    ":" +
    String(mins % 60).padStart(2, "0");
  $("money").textContent = "$ " + Math.round(v.money);
  $("speed").textContent =
    (Math.abs(v.speed) < 0.05 ? "N" : v.speed > 0 ? "D" : "R") +
    "  " +
    Math.round(Math.abs(v.speed) * 3.6) +
    " km/h";
  $("fuel").textContent = "⛽ " + Math.ceil(v.fuel) + "%";
  $("load").textContent = Math.ceil(v.load) + " / " + v.capacity + " kg";
  document.querySelector("progress").value = v.load / v.capacity;
  $("tool").textContent = tools[v.tool] + " ↻";
  $("active").textContent = v.active ? "Subir" : "Bajar";
  $("active").classList.toggle("on", v.active);
  $("lamp").classList.toggle("on", v.lights);
  if (t > hint)
    $("note").textContent = !saved
      ? "Guardado no disponible"
      : v.selling
        ? "Descargando · $2/kg"
        : v.load >= v.capacity
          ? "Tolva llena · Detenete en el silo amarillo"
          : !v.fuel
            ? "Reserva · Repostá en ☰"
            : "";
  map.fillStyle = "#344c38";
  map.fillRect(0, 0, 216, 216);
  for (let c of cells) {
    map.fillStyle = [
      "#ad8358",
      "#482e21",
      "#79513c",
      "#92ba57",
      "#649537",
      "#e2ae43",
    ][c.state];
    map.fillRect(105 + c.x * 3, 105 + c.z * 3, 6, 6);
  }
  map.fillStyle = "#ffdb46";
  map.fillRect(169, 142, 16, 16);
  map.save();
  map.translate(108 + p.x * 3, 108 + p.z * 3);
  map.rotate(-rig.rotation.y);
  map.fillStyle = "white";
  map.beginPath();
  map.moveTo(0, -12);
  map.lineTo(8, 9);
  map.lineTo(-8, 9);
  map.closePath();
  map.fill();
  map.stroke();
  map.restore();
  $("route").textContent =
    "Silo · " + Math.round(Math.hypot(p.x - 23, p.z - 14)) + " m";
}
function frame(now) {
  const dt = Math.max(0.001, Math.min(0.066, (now - last) / 1000));
  last = now;
  if (!dialog.open && !document.hidden) {
    t += dt;
    v.hour = (v.hour + dt / 15) % 24;
    drive(dt);
    animate(v, dt, t);
    let { wet } = light(v.hour, t, p);
    grow(dt, t, wet);
    effects(v, dt, wet, t < working);
    if (frames % 5 === 0) hud(wet);
    renderer.render(scene, camera);
    if (++frames >= 100) {
      if (now - sample > 2200 && quality > 0.8) {
        quality -= 0.2;
        resize(quality);
      }
      sample = now;
      frames = 0;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
