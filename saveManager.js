import { specs, builtin } from "./vehicleCatalog.js";
import { condition } from "./gameState.js";
import {
  newFarm,
  machine,
  resetMotion,
  machines,
  implementsList,
  paints,
  avatars,
  syncMachine,
} from "./gameState.js";
import { fields } from "./fieldsCatalog.js";
const prefix = "fs27-save-";
export const saveVersion = 4;
const legacy = ["fs27-v1", "fs27-mode-1", "fs27-mode-2", "fs27-mode-3"];
const fail = () => {
  throw Error("Respaldo inválido o incompatible");
};
const num = (n, max = 1e10, min = 0) =>
  Number.isFinite(n) && n >= min && n <= max;
const index = (n, max) => Number.isInteger(n) && num(n, max);
const vector = (a, length) =>
  Array.isArray(a) && a.length === length && a.every((n) => num(n, 1e7, -1e7));
export function validName(s) {
  return (
    typeof s === "string" &&
    s.trim().length > 0 &&
    s.length <= 32 &&
    !/[\x00-\x1f]/.test(s)
  );
}
export function validate(data) {
  if (!data || data.version !== 3 || !data.v) fail();
  const { v, field, tracks } = data;
  if (v.stock?.length === 4 && Array.isArray(v.stock))
    v.stock.push(0, 0, 0, 0, 0);
  if (Array.isArray(v.land) && v.land.length < fields.length)
    v.land.push(...Array(fields.length - v.land.length).fill(false));
  v.contracts ??= [];
  if (
    !num(data.date, 8640000000000000) ||
    !["owned", "debt", "store"].every((k) => typeof v[k] === "boolean") ||
    !validName(v.profile?.farm) ||
    !validName(v.profile.player) ||
    !index(v.profile.avatar, avatars.length - 1) ||
    !index(v.mode, 3) ||
    !num(v.money, 1e10, -1e10) ||
    !num(v.hour, 24) ||
    !index(v.day, 1e7) ||
    !num(v.moisture, 1) ||
    !index(v.camera, 2) ||
    !index(v.seed, 8) ||
    !vector(v.stock, 9) ||
    !v.stock.every((n) => n >= 0) ||
    ![v.flour, v.seeds, v.fertilizer].every((n) => num(n)) ||
    !Array.isArray(v.land) ||
    v.land.length !== fields.length ||
    !v.land.every((n) => typeof n === "boolean") ||
    v.owned !== v.land.some(Boolean)
  )
    fail();
  if (
    ![v.fleet, v.assets, v.goods].every(
      (o) => o && Object.getPrototypeOf(o) === Object.prototype,
    ) ||
    !Object.values(v.goods).every((n) => num(n))
  )
    fail();
  if (
    v.current !== "" &&
    (!machines.includes(v.current) || !v.fleet[v.current])
  )
    fail();
  for (const [id, a] of Object.entries(v.assets))
    if (
      ![...machines, ...implementsList].includes(id) ||
      !num(a?.rent) ||
      (machines.includes(id) && !v.fleet[id])
    )
      fail();
  for (const [id, m] of Object.entries(v.fleet)) {
    if (
      !machines.includes(id) ||
      !v.assets[id] ||
      !vector(m.position, 3) ||
      m.position.some((n) => Math.abs(n) > 64) ||
      !num(m.angle, 1e7, -1e7) ||
      (!paints.includes(m.paint) && m.paint !== specs[id].paint) ||
      !num(m.fuel, 100) ||
      !num(m.wear, 1) ||
      !num(m.dirt, 1) ||
      !num(m.capacity) ||
      !m.capacity ||
      !num(m.load, m.capacity) ||
      !index(m.cargo, 8) ||
      !index(m.tool, implementsList.length - 1) ||
      (m.attached &&
        builtin(id) !== m.tool &&
        !v.assets[implementsList[m.tool]]) ||
      !["active", "attached", "power", "lights"].every(
        (k) => typeof m[k] === "boolean",
      )
    )
      fail();
  }
  if (
    !Array.isArray(field) ||
    field.length !== 320 ||
    !field.every(
      (c) =>
        Array.isArray(c) &&
        index(c[0], 5) &&
        num(c[1], 10) &&
        index(c[2], 8) &&
        typeof c[3] === "boolean",
    )
  )
    fail();
  if (
    !tracks ||
    !index(tracks.mark, 699) ||
    !Array.isArray(tracks.matrices) ||
    tracks.matrices.length > 11200 ||
    tracks.matrices.length % 16 ||
    !vector(tracks.matrices, tracks.matrices.length)
  )
    fail();
  for (const m of Object.values(v.fleet)) {
    for (const [k, d] of Object.entries(condition)) {
      if (m[k] === undefined) m[k] = d;
      if (typeof d === "boolean" ? typeof m[k] !== "boolean" : !num(m[k]))
        fail();
    }
  }
  if (
    v.bales !== undefined &&
    (!Array.isArray(v.bales) ||
      v.bales.length > 80 ||
      !v.bales.every((b) => vector(b, 3)))
  )
    fail();
  if (
    v.bags !== undefined &&
    (!Array.isArray(v.bags) ||
      v.bags.length > 30 ||
      !v.bags.every((b) => vector(b, 4) && index(b[2], 8) && num(b[3])))
  )
    fail();
  if (v.walking && !vector(v.pedestrian, 3)) fail();
  return data;
}
/** @param {import("./gameState.js").Farm} v
 * @param {{state:number,age:number,crop:number,fed:boolean,baled?:boolean,weeds?:boolean,lime?:boolean,packed?:boolean}[]} cells
 * @param {import("./gameState.js").Rig} rig
 * @param {{mark:number,matrices:number[]}} tracks */
export function capture(v, cells, rig, tracks) {
  syncMachine(v, rig);
  return {
    version: 3,
    saveVersion,
    date: Date.now(),
    v,
    tracks,
    field: cells.map((c) => [
      c.state,
      c.age,
      c.crop || 0,
      !!c.fed,
      !!c.baled,
      !!c.weeds,
      !!c.lime,
      !!c.packed,
    ]),
  };
}
export function migrate(data, mode) {
  const v = newFarm({ farm: "El Molino", player: "Granjero", avatar: 0 }, mode);
  const m = machine("combine");
  Object.assign(v, data.v, {
    fleet: { combine: m },
    current: "combine",
    land: Array(4).fill(data.v.owned),
    assets: {
      combine: { rent: 0 },
      header: { rent: 0 },
      plow: { rent: 0 },
      seeder: { rent: 0 },
    },
    seeds: 400,
    fertilizer: 100,
  });
  for (const k of Object.keys(m)) if (k in v) m[k] = v[k];
  m.position = data.pos;
  m.angle = data.angle;
  v.debt = !!v.debt;
  v.store = !!v.store;
  resetMotion(v);
  return validate({
    version: 3,
    date: 0,
    v,
    tracks: data.tracks || { mark: 0, matrices: [] },
    field: data.field.map(([s, a, c = 0]) => [s, a, c, false]),
  });
}
export function read(id) {
  const raw = localStorage.getItem(prefix + id) || localStorage.getItem(prefix + id + "-backup");
  return validate(JSON.parse(raw));
}
export function write(id, data) {
  const checked = validate(data);
  const payload = JSON.stringify({ ...checked, saveVersion, timestamp: Date.now() });
  JSON.parse(payload);
  try {
    localStorage.setItem(prefix + id + "-backup", payload);
    localStorage.setItem(prefix + id, payload);
  } catch (error) {
    if (error?.name === "QuotaExceededError") throw Error("Almacenamiento lleno · exportá la partida como JSON");
    throw error;
  }
}
export function list() {
  const slots = [];
  for (let i = 0; i < legacy.length; i++) {
    const raw = localStorage.getItem(legacy[i]);
    if (raw && !localStorage.getItem(prefix + "old" + i))
      try {
        write("old" + i, migrate(JSON.parse(raw), i));
      } catch {}
  }
  for (const key of Object.keys(localStorage))
    if (key.startsWith(prefix) && !key.endsWith("-backup")) {
      const id = key.slice(prefix.length);
      try {
        const { v, date } = read(id);
        slots.push({ id, date, v });
      } catch {}
    }
  return slots.sort((a, b) => b.date - a.date);
}
export function create(data) {
  let i = 1;
  while (localStorage.getItem(prefix + i) !== null) i++;
  write(String(i), { ...data, date: Date.now() });
  return String(i);
}
export function importBackup(raw) {
  const data = JSON.parse(raw, (k, v) => {
    if (["__proto__", "constructor", "prototype"].includes(k)) fail();
    return v;
  });
  return create(validate(data));
}
