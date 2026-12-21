import { pack, T, renderer, scene, camera, resize } from "./core.js";
import { light } from "./sky.js";
import { cells, grow, work } from "./field.js";
import { rig, animate } from "./vehicle.js";
import { effects, saveTracks, readTracks } from "./effects.js";
import { setup, poll, physics } from "./drive.js";
import { seasons, advance, climate } from "./climate.js";
import { price, initFarm, snapshot, modes, crops } from "./farm.js";
let mode = 0;
try {
  mode = Number(localStorage.getItem("fs27-slot")) || 0;
} catch {}
if (!modes[mode]) mode = 0;
const slot = mode ? "fs27-mode-" + mode : "fs27-v1";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  map = $("map").getContext("2d");
const v = {
  pitch: 0,
  rough: 0,
  mud: 0,
  cruise: 0,
  gps: null,
  speed: 0,
  goods: {},
  wear: 0,
  steer: 0,
  accel: 0,
  camera: 0,
  day: 0,
  attached: true,
  power: true,
  park: false,
  dirt: 0,
  seed: 0,
  cargo: 0,
  stock: [0, 0, 0, 0],
  flour: 0,
  mode,
  owned: modes[mode].owned,
  lights: false,
  active: true,
  tool: 0,
  capacity: 600,
  load: 0,
  money: modes[mode].money,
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
  tools = ["Cosechar", "Arar", "Sembrar"];
try {
  const data = JSON.parse(localStorage.getItem(slot));
  if (data && data.field.length === cells.length) {
    Object.assign(v, data.v, {
      gps: null,
      cruise: 0,
      speed: 0,
      selling: false,
      accel: 0,
      steer: 0,
    });
    readTracks(data.tracks);
    p.fromArray(data.pos);
    rig.rotation.y = data.angle;
    data.field.forEach(([state, age, crop = 0], i) =>
      Object.assign(cells[i], { state, age, crop }),
    );
  }
} catch {
  saved = false;
}
function save() {
  try {
    localStorage.setItem(
      slot,
      JSON.stringify({ ...snapshot(v, cells, rig), tracks: saveTracks() }),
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
  v.attached = v.power = true;
  v.tool = i;
  v.active = true;
  notify(
    [
      "Cosechá el cultivo maduro",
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

$("lamp").onclick = () => (v.lights = !v.lights);

$("menu").onclick = () => {
  updateFarm();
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
  advance(v, 3);
  for (let i = 0; i < 3; i++) grow(10, t, 0);
  dialog.close();
};
const updateFarm = initFarm(v, notify, save, () => dialog.close());
setup(v, rig, notify, dialog);
onresize = () => resize(quality);
function drive(dt, wet) {
  physics(v, rig, dt, wet);
  v.fuel = Math.max(0, v.fuel - Math.abs(v.speed) * dt * 0.034);
  if (
    v.owned &&
    v.power &&
    v.attached &&
    v.active &&
    Math.abs(v.speed) > 0.05
  ) {
    let offset = v.tool ? 3 : -3;
    let n = work(
      p.x + Math.sin(rig.rotation.y) * offset,
      p.z + Math.cos(rig.rotation.y) * offset,
      v.tool,
      v.capacity - v.load,
      v,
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
    if (v.store) v.stock[v.cargo] += amount;
    else v.money += amount * price(v);
    v.load -= amount;
    if (!v.load) v.stock[v.cargo] = Math.round(v.stock[v.cargo] * 1000) / 1000;
    if (!v.load)
      notify(
        v.store
          ? "Grano almacenado"
          : "Venta completada · $" + Math.round(v.money),
      );
  }
}
function hud({ wet, hail, season }) {
  $("season").textContent = seasons[season].slice(0, 3);
  $("state").textContent =
    (v.park ? "P · " : "") +
    (v.gps ? "GPS · " : v.cruise ? "CR · " : "") +
    (v.attached
      ? (v.active ? "↓ " : "↑ ") + (v.power ? "ON" : "OFF")
      : "Libre");
  for (let id of ["power", "cruise", "gps", "park"])
    $(id).classList.toggle("on", !!v[id]);
  $("worker").classList.toggle("on", !!v.gps?.row);
  $("crop").textContent = crops[v.load ? v.cargo : v.seed];

  let mins = Math.floor(v.hour * 60);
  $("weather").textContent =
    (hail
      ? "❄ "
      : wet > 0.28
        ? "☂ "
        : v.hour < 6 || v.hour > 18
          ? "☾ "
          : "☀ ") +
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
        ? v.store
          ? "Almacenando"
          : "Venta · $" + price(v) + "/kg"
        : !v.owned
          ? "Comprá el campo en ☰"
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
  if (v.gps) {
    const { x, z, a } = v.gps;
    map.strokeStyle = "#bfff62";
    map.beginPath();
    map.moveTo(
      108 + x * 3 + 250 * Math.sin(a),
      108 + z * 3 + 250 * Math.cos(a),
    );
    map.lineTo(
      108 + x * 3 - 250 * Math.sin(a),
      108 + z * 3 - 250 * Math.cos(a),
    );
    map.stroke();
    map.strokeStyle = "#111";
  }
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
pack(scene);
let accumulator = 0;
function frame(now) {
  const dt = Math.max(0.001, Math.min(0.066, (now - last) / 1000));
  last = now;
  if (!dialog.open && !document.hidden) {
    t += dt;
    advance(v, dt / 15);
    const weather = climate(v);
    poll(v);
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      drive(1 / 60, weather.wet);
      accumulator -= 1 / 60;
    }
    animate(v, dt, t);
    let { wet } = light(v.hour, t, p, weather);
    grow(dt, t, wet, weather);
    effects(v, dt, wet, t < working);
    if (frames % 5 === 0) hud(weather);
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
