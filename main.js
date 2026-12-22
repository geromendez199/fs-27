import {guidanceLine} from "./guideLine.js"
import {partner} from "./remote.js";import { openRoom, roomLink } from "./rooms.js";
import { session, sync } from "./coop.js";
import { player, walk, toggleWalk } from "./people.js";
import { renderFleet } from "./fleetArt.js";
import { layout, spin } from "./countryside.js";
import { specs, toolsDB, operation } from "./vehicleCatalog.js";
import { workshop } from "./workshop.js";
import { perform, transfer } from "./harvest.js";
import { diagnostic } from "./mechanics.js";
import { compact } from "./field.js";
let room = null,
  net = null;
import { resetCamera } from "./camera.js";
import { pack, T, renderer, scene, camera, resize } from "./core.js";
import { light } from "./sky.js";
import { cells, grow, work } from "./field.js";
import { rig, animate } from "./vehicle.js";
import { effects, saveTracks, readTracks } from "./effects.js";
import { setup, poll, physics } from "./drive.js";
import { seasons, advance, climate } from "./climate.js";
import { price, initFarm, crops } from "./farm.js";
import { menus, dealer, download } from "./ui/menus.js";
import { newFarm, activate, compatible, avatars } from "./gameState.js";
import { capture, create, read, write } from "./saveManager.js";
import { equip, fees } from "./shopSystem.js";
import { refresh } from "./field.js";
import { engine, horn, enableAudio, setAudioLevels } from "./audio.js";
import { loadWorldAssets, loadExtraProp } from "./modelLoader.js";
import { deviceProfile, presetFor, profileLabel } from "./deviceProfile.js";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  map = $("map").getContext("2d");
const initial = cells.map((c) => ({ ...c, crop: 0, fed: false }));
const v = newFarm({ farm: "El Molino", player: "", avatar: 0 }, 0),
  p = rig.position;
const tools = ["Cosechar", "Arar", "Sembrar", "Pulverizar", "Remolque"];
const settings = { quality: "auto", volume: 25, engineVolume: 100, ambientVolume: 100, sensitivity: 100 };
document.documentElement.classList.toggle("touch-device", deviceProfile.touch);
document.documentElement.classList.toggle("desktop-device", !deviceProfile.touch);
try {
  Object.assign(settings, JSON.parse(localStorage.getItem("fs27-settings")));
} catch {}
let slot = "",
  t = 0,
  last = 0,
  hint = 0,
  saved = true,
  working = 0,
  quality = 1.4,
  frames = 0,
  sample = 0,
  pan = 0,
  toast;
let diagnostics = null;
addEventListener("keydown", (event) => {
  if (event.code !== "F3" || /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName)) return;
  event.preventDefault();
  if (!diagnostics) {
    diagnostics = document.createElement("output");
    diagnostics.id = "diagnostics";
    diagnostics.style.cssText = "position:fixed;top:12px;left:12px;z-index:20;padding:8px 10px;border-radius:10px;background:#101820cc;color:#d8f4e4;font:12px ui-monospace,monospace;pointer-events:none";
    document.body.append(diagnostics);
  }
  diagnostics.hidden = !diagnostics.hidden;
});
function apply() {
  const preset = presetFor(settings.quality);
  quality = preset.pixelRatio;
  renderer.shadowMap.enabled = settings.quality !== "save";
  renderer.shadowMap.mapSize?.set(preset.shadow, preset.shadow);
  resize(quality);
  setAudioLevels({ master: settings.volume / 100, engine: settings.engineVolume / 100, ambient: settings.ambientVolume / 100 });
  try {
    localStorage.setItem("fs27-settings", JSON.stringify(settings));
  } catch {}
}
apply();
loadWorldAssets();
loadExtraProp("farmer", { target: 1.9 }).then((model) => player.useExternal(model)).catch(() => {});
function notify(msg) {
  $("note").textContent = msg;
  hint = t + 4;
}
function save() {
  if (!slot || room) return false;
  try {
    write(slot, capture(v, cells, rig, saveTracks()));
    saved = true;
    $("saved").textContent = "Guardado";
    clearTimeout(toast);
    toast = setTimeout(() => ($("saved").textContent = ""), 1300);
  } catch {
    saved = false;
    $("saved").textContent = "No se pudo guardar";
  }
  return saved;
}
addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    save();
    engine(0, 0);
  }
});
setInterval(() => {
  if (slot && !dialog.open && !document.hidden) save();
}, 20000);
function launch(id, data = read(id)) {
  enableAudio();
  for (const k of Object.keys(v)) delete v[k];
  Object.assign(v, data.v);
  const walking = v.walking;
  v.bales ??= [];
  v.bags ??= [];
  layout(room?.map.id || 0);
  const current = v.current;
  v.current = "";
  activate(v, rig, current);
  resetCamera();
  if (walking && v.pedestrian) {
    v.walking = true;
    const [x, z, a] = v.pedestrian;
    player.root.position.set(x, 0, z);
    player.root.rotation.y = a;
  }
  readTracks(data.tracks);
  data.field.forEach(
    (
      [
        state,
        age,
        crop,
        fed,
        baled = false,
        weeds = false,
        lime = false,
        packed = false,
      ],
      i,
    ) =>
      Object.assign(cells[i], {
        state,
        age,
        crop,
        fed,
        baled,
        weeds,
        lime,
        packed,
      }),
  );
  refresh();
  slot = id;
  accumulator = 0;
  working = 0;
  hint = 0;
  sample = performance.now();
  frames = 0;
  $("home").hidden = true;
  $("hud").hidden = false;
  for (const elm of [dialog, $("hud")]) elm.classList.toggle("online", !!room);
  $("network").hidden = !room;
  $("walk").textContent = v.walking ? "Subir" : "Pie";
  $("feedback").textContent = "";
  $("farmName").textContent = v.profile.farm;
  $("farmName").title = v.profile.player;
  $("farmName").style.setProperty("--cloth", avatars[v.profile.avatar][1]);
  $("title").textContent =
    v.profile.farm +
    " · " +
    v.profile.player +
    " · " +
    avatars[v.profile.avatar][0];
  save();
  if (!v.current && !v.walking) openPanel(true);
  else if (v.mode === 0)
    notify("Cosechá el trigo dorado y descargá en el silo amarillo");
}
const home = menus({
  settings,
  apply,
  load: launch,
  join(map, error,profile) {
    return openRoom(map, {
      ready(connection) {
        room = connection;
        const game=session(room)
        game.v.profile.avatar=profile.avatar
        if(profile.player)game.v.profile.player=profile.player
        launch("online",game);
        net = sync(room, v);
      },
      receive(data) {
        net?.receive(data);
      },
      count(n) {
        if (n === 1) net?.clear();
        $("roomInfo").textContent = map.name + " · " + n + "/2";
        $("farmName").textContent = n + "/2 · " + map.name;
      },
      error(message) {
        if (room) {
          leave();
          alert(message);
        } else error(message);
      },
    });
  },
  start(profile, mode) {
    try {
      const state = newFarm(profile, mode);
      const id = create({
        version: 3,
        v: state,
        tracks: { mark: 0, matrices: [] },
        field: initial.map((c) => [c.state, 0, 0, false]),
      });
      launch(id);
    } catch (err) {
      alert("No se pudo iniciar la partida. " + err.message);
    }
  },
});
function select(i) {
  if (!equip(v, i)) return notify("Equipo no disponible · Abrí la tienda");
  notify(
    [
      "Cosechá el cultivo maduro",
      "Ará el rastrojo",
      "Sembrá sobre surcos oscuros",
      "Aplicá fertilizante durante el crecimiento",
      "Cargá el remolque desde Gestión junto al silo",
    ][i] || toolsDB[i].trait,
  );
  if (dialog.open) dialog.close();
}
$("tool").onclick = () => {
  for (let step = 1; step <= toolsDB.length; step++) {
    const i = (v.tool + step) % toolsDB.length;
    if (compatible(v, i)) return select(i);
  }
  openPanel(true);
};
Array.from($("tools").children).forEach(
  (b, i) => (b.onclick = () => select(i)),
);
$("lamp").onclick = () => (v.lights = !v.lights);
const updateFarm = initFarm(v, notify, save, () => dialog.close());
const drawWorkshop = workshop(v, p, save);
function update() {
  drawWorkshop();
  updateFarm();
  $("summary").textContent +=
    " · " + v.seeds + " semillas · " + v.fertilizer + " fertilizante";
  Array.from($("tools").children).forEach(
    (b, i) => (b.disabled = !compatible(v, i)),
  );
  for (const id of ["buy", "wash", "repair", "detach", "attach"])
    $(id).disabled = !v.current;
  $("buy").textContent = "Tolva +300 kg · $600";
  $("transfer").hidden = !v.attached || operation(v) !== 4;
}
const shop = dealer(v, rig, save, () => {
  resetCamera();
  update();
});
function openPanel(store) {
  if (room) store = false;
  if (v.walking && store && v.current)
    return notify("Subí a una máquina para abrir la tienda");
  engine(0, 0);
  dialog.dispatchEvent(new Event("pausegame"));
  $("management").hidden = store;
  $("dealer").hidden = !store;
  $("feedback").textContent = "";
  update();
  if (store) shop();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("manual").onclick = () => {
  $("feedback").textContent = save() ? "Partida guardada" : "Guardado fallido";
};
$("export").onclick = () => {
  if (save()) download(slot);
};
function leave() {
  room?.close();
  partner(null);guidanceLine(null);engine(0);
  net = room = null;
  slot = "";
  player.root.visible = false;
  renderFleet({ fleet: {} }, rig, 0, null);
  dialog.close();
  $("hud").hidden = true;
  rig.visible = true;
  home();
}
$("invite").onclick = async () => {
  const url = roomLink(room.map.id);
  try {
    if (navigator.share) await navigator.share({ url });
    else {
      await navigator.clipboard.writeText(url);
      $("feedback").textContent = "Enlace copiado";
    }
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copiá el enlace", url);
  }
};
$("walk").onclick = () => {
  toggleWalk(v, rig, notify);
  $("walk").textContent = v.walking ? "Subir" : "Pie";
};
$("exit").onclick = () => {
  if (!room && !save() && !confirm("No se pudo guardar. ¿Salir sin guardar?"))
    return;
  leave();
};
window.addEventListener("pagehide", () => room?.close());
$("menu").onclick = $("manage").onclick = () => openPanel(false);
$("shop").onclick = $("storeTab").onclick = () => openPanel(true);
$("close").onclick = () => dialog.close();
$("buy").onclick = () => {
  if (!v.current || v.money < 600)
    return ($("feedback").textContent = "Saldo insuficiente");
  v.money -= 600;
  v.capacity += 300;
  save();
  dialog.close();
  notify("Tolva · " + v.capacity + " kg");
};
$("transfer").onclick = () => {
  if (Math.hypot(p.x - 23, p.z - 14) > 4.5 || v.load || Math.abs(v.speed) > 0.2)
    return ($("feedback").textContent =
      "Detenete en el silo con la tolva vacía.");
  const i = v.stock.findIndex((n) => n > 0);
  if (i === -1) return ($("feedback").textContent = "Silo vacío");
  v.chopped = false;
  v.cargo = i;
  v.load = Math.min(v.capacity, v.stock[i]);
  v.stock[i] -= v.load;
  v.hold = true;
  update();
  save();
  $("feedback").textContent = "Salí del silo y volvé para descargar.";
};
function tick(hours) {
  const before = v.day;
  advance(v, hours);
  if (before !== v.day) v.money -= fees(v);
}
$("time").onclick = () => {
  tick(3);
  for (let i = 0; i < 3; i++) grow(10, t, v.moisture, climate(v));
  save();
  dialog.close();
};
setup(v, rig, notify, dialog);
onresize = () => resize(quality);
addEventListener("orientationchange",()=>setTimeout(onresize,230))
addEventListener("pointerdown",enableAudio,{once:true})
$("horn").onclick=horn
$("beacon").onclick=()=>v.beacon=!v.beacon
addEventListener("keydown",e=>{if(slot&&!dialog.open&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
if(e.code==="KeyJ")horn()
if(e.code==="KeyK")$("beacon").click()
}})
function drive(dt, wet) {
  physics(v, rig, dt, wet);
  if (room && !room.hosting) return;
  if (Math.abs(v.speed) > 0.1) compact(p, v);
  if (!room) transfer(v, p, dt);
  if (
    v.owned &&
    v.power &&
    v.attached &&
    v.active &&
    Math.abs(v.speed) > 0.05 &&
    perform(v, p, rig.rotation.y)
  )
    working = t + 0.45;
  if (Math.hypot(p.x - 23, p.z - 14) > 4.5) v.hold = false;
  v.selling =
    !v.hold &&
    v.load > 0 &&
    Math.hypot(p.x - 23, p.z - 14) < 4.5 &&
    Math.abs(v.speed) < 0.2;
  if (v.selling) {
    let amount = Math.min(v.load, dt * 110);
    if (v.chopped) v.goods.silage = (v.goods.silage || 0) + amount;
    else if (v.store) v.stock[v.cargo] += amount;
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
  $("hud").classList.toggle("idle", !v.current && !v.walking);
  $("hud").classList.toggle("foot", !!v.walking);
  $("walk").textContent = v.walking ? "Subir" : "Pie";
  if(net)$("farmName").textContent=(net.other?"2/2 · "+(net.latency||"…")+" ms":"1/2 · "+room.map.name)
  $("season").textContent = seasons[season].slice(0, 3);
  $("state").textContent =
    (v.park ? "X · " : "") +
    (v.gps ? "GPS · " : v.cruise ? "CR · " : "") +
    (v.attached
      ? (v.active ? "↓ " : "↑ ") + (v.power ? "ON" : "OFF")
      : "Libre");
  for (let id of ["power", "cruise", "gps", "park"])
    $(id).classList.toggle("on", !!v[id]);
  $("beacon").classList.toggle("on",!!v.beacon)
 $("rev").textContent=(v.rpm||0)+" rpm · "+Math.round(100*(v.effort||0))+"% · "+Math.round(v.heat)+" °C"
 $("rev").classList.toggle("hot",v.heat>103)
 $("tip").textContent=!v.attached?"E · Acoplar":!v.active?"V · Bajar":!v.power?"B · Encender":""
 $("worker").classList.toggle("on", !!v.gps?.row);
  $("crop").textContent =
    v.load && v.chopped ? "Silaje" : crops[v.load ? v.cargo : v.seed];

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
  $("fuel").textContent = "F " + Math.ceil(v.fuel) + "%";
  $("load").textContent = Math.ceil(v.load) + " / " + v.capacity + " kg";
  document.querySelector("progress").value = v.load / v.capacity;
  $("tool").textContent = v.attached
    ? (tools[v.tool] || toolsDB[v.tool].model.slice(0, 10)) + " ↻"
    : "Equipo ↻";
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
        : !v.current
          ? "Elegí una máquina en Tienda"
          : v.tool === 2 && !v.seeds
            ? "Comprá semillas en Tienda"
            : v.tool === 3 && !v.fertilizer
              ? "Comprá fertilizante en Tienda"
              : !v.owned
                ? "Comprá una parcela en Tienda"
                : v.load >= v.capacity
                  ? "Tolva llena · Detenete en el silo amarillo"
                  : !v.fuel
                    ? "Reserva · Repostá en Tienda"
                    : "";
  const fault = diagnostic(v);
  if (fault && !v.walking && t > hint) $("note").textContent = fault;
  if (v.walking && t > hint)
    $("note").textContent = "Z · Subir junto a una máquina";
  const actor = v.walking ? player.root : rig;
  map.fillStyle = "#344c38";
  map.fillRect(0, 0, 216, 216);
  map.save();
  map.translate(54, 54);
  map.scale(0.5, 0.5);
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
  for (let i = 0; i < 4; i++) {
    map.fillStyle = v.land[i] ? "#16372244" : "#0e1a19c9";
    map.fillRect(60 + i * 24, 48, 24, 120);
    map.fillStyle = "white";
    map.font = "15px system-ui";
    map.fillText(i + 1, 68 + i * 24, 43);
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
  map.restore();
  for (const [id, m] of Object.entries(v.fleet))
    if (id !== v.current || v.walking) {
      map.fillStyle = "#a1ceff";
      map.fillRect(104 + m.position[0] * 1.5, 104 + m.position[2] * 1.5, 8, 8);
    }
  if (net?.other) {
    map.fillStyle = "#ff7358";
    map.fillRect(103 + net.other.x * 1.5, 103 + net.other.z * 1.5, 10, 10);
  }
  map.save();
  map.translate(108 + actor.position.x * 1.5, 108 + actor.position.z * 1.5);
  map.rotate(-actor.rotation.y);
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
const preview = newFarm({ farm: "", player: "", avatar: 0 }, 0);
let accumulator = 0;
function frame(now) {
  const dt = Math.max(0.001, Math.min(0.066, (now - last) / 1000));
  last = now;
  if (diagnostics && !diagnostics.hidden) diagnostics.textContent = `FPS ${Math.round(1 / dt)} · draw ${renderer.info.render.calls} · tris ${renderer.info.render.triangles} · geo ${renderer.info.memory.geometries} · tex ${renderer.info.memory.textures}`;
  if (!slot && !document.hidden) {
    pan += dt;
    rig.visible = true;

    p.set(1, 0, 24);
    rig.rotation.y = 0;
    animate(preview, dt, pan);
    const a = 0.82 + 0.32 * Math.sin(pan * 0.09);
    camera.position.set(
      1 + Math.sin(a) * (camera.aspect < 1 ? 14 : 10),
      3.6 + 0.55 * Math.sin(pan * 0.15),
      24 + Math.cos(a) * (camera.aspect < 1 ? 14 : 10),
    );
    camera.lookAt(0, camera.aspect < 1 ? -1.2 : 1.65, 22);
    if (camera.aspect > 1)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        -innerWidth * 0.16,
        0,
        innerWidth,
        innerHeight,
      );
    light(17.16, pan, p, {
      wet: 0,
      hail: false,
      wind: 1,
      season: 1,
      blend: 0.3,
    });
    grow(0, pan, 0);
    renderer.render(scene, camera);
    if (camera.view?.enabled) camera.clearViewOffset();
  } else if (!dialog.open && !document.hidden) {
    t += dt;
    if (!room || room.hosting) tick(dt / 15);
    const weather = climate(v);
    v.moisture = T.MathUtils.damp(v.moisture, weather.wet, 0.08, dt);
    rig.visible = specs[v.current]?.kind === "combine";
    engine(settings.volume,v);
    if (v.current || v.walking) poll(v, settings.sensitivity);
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      if (v.current && !v.walking)
        drive(1 / 60, Math.max(weather.wet, v.moisture));
      accumulator -= 1 / 60;
    }
    animate(v, dt, t);
    guidanceLine(v.walking?null:v.gps)
    if (v.walking) walk(v, dt);
    else player.root.visible = false;
    net?.step(dt);partner(net?.other,net?.latency);renderFleet(v, rig, dt, net?.other);
    net?.send(now, v.walking ? player.root : null);
    spin(dt, weather.wind);
    let { wet } = light(v.hour, t, p, weather);
    grow(room && !room.hosting ? 0 : dt, t, Math.max(wet, v.moisture), weather);
    effects(v, dt, wet, t < working,net?.other);
    if (frames % 5 === 0) hud(weather);
    renderer.render(scene, camera);
    if (++frames >= 100) {
      if (settings.quality === "auto" && sample && now - sample > 1870 && quality > 0.76) {
        quality = Math.max(.75,Math.min(devicePixelRatio,quality)-.15);
        resize(quality);
      }
      sample = now;
      frames = 0;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
